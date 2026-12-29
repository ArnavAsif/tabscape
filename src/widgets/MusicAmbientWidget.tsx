import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Repeat,
  Upload,
  Trash2,
  Music2,
  CloudRain,
  Waves,
  Wind,
  Sparkles,
} from 'lucide-react';
import {
  claimCrossTabAudio,
  registerAudioStopListener,
  useActiveSpace,
  useTabscapeStore,
} from '@/stores/useTabscapeStore';
import { deleteMediaRecord, saveMediaBlob } from '@/storage/indexedDb';
import { useMediaUrl } from '@/hooks/useMediaAndVisibility';

type AmbientId = 'rain' | 'ocean' | 'brown' | 'breeze';

const AMBIENT_SOUNDS: Array<{ id: AmbientId; label: string; icon: React.ReactNode }> = [
  { id: 'rain', label: 'Soft Rain', icon: <CloudRain className="w-3.5 h-3.5" /> },
  { id: 'ocean', label: 'Ocean Waves', icon: <Waves className="w-3.5 h-3.5" /> },
  { id: 'brown', label: 'Warm Focus', icon: <Sparkles className="w-3.5 h-3.5" /> },
  { id: 'breeze', label: 'Forest Breeze', icon: <Wind className="w-3.5 h-3.5" /> },
];

/**
 * Procedural zero-network Web Audio ambient generator (starts ONLY on explicit user click).
 */
class AmbientSynth {
  private ctx: AudioContext | null = null;
  private gain: GainNode | null = null;
  private src: AudioBufferSourceNode | null = null;
  private lfo: OscillatorNode | null = null;

  start(kind: AmbientId, volume: number): void {
    this.stop();
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      if (kind === 'brown' || kind === 'ocean') {
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 3.2;
      } else {
        // Pink-ish soft noise for rain & breeze
        lastOut = 0.92 * lastOut + 0.08 * white;
        data[i] = (lastOut * 1.8 + white * 0.22) * 0.55;
      }
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = kind === 'breeze' ? 'bandpass' : 'lowpass';
    filter.frequency.value =
      kind === 'rain' ? 1400 : kind === 'ocean' ? 420 : kind === 'breeze' ? 700 : 320;
    filter.Q.value = kind === 'breeze' ? 1.8 : 0.7;

    const gain = ctx.createGain();
    gain.gain.value = Math.max(0.001, volume * 0.35);

    if (kind === 'ocean' || kind === 'breeze') {
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = kind === 'ocean' ? 0.14 : 0.22;
      lfoGain.gain.value = kind === 'ocean' ? 190 : 260;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      this.lfo = lfo;
    }

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();

    this.ctx = ctx;
    this.src = src;
    this.gain = gain;
  }

  setVolume(volume: number): void {
    if (this.gain) {
      this.gain.gain.value = Math.max(0.001, volume * 0.35);
    }
  }

  stop(): void {
    try {
      this.lfo?.stop();
      this.src?.stop();
      this.ctx?.close();
    } catch {
      // ignore
    }
    this.lfo = null;
    this.src = null;
    this.gain = null;
    this.ctx = null;
  }
}

export const MusicAmbientWidget: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const tracks = useTabscapeStore((s) => s.audioTracks);
  const maxUploadMb = useTabscapeStore((s) => s.maxUploadMb);
  const addAudioTrack = useTabscapeStore((s) => s.addAudioTrack);
  const deleteAudioTrack = useTabscapeStore((s) => s.deleteAudioTrack);
  const pushToast = useTabscapeStore((s) => s.pushToast);
  const activeSpace = useActiveSpace();

  const [activeAmbient, setActiveAmbient] = useState<AmbientId | null>(null);
  const [selectedTrackId, setSelectedTrackId] = useState<string | null>(tracks[0]?.id ?? null);
  const [trackPlaying, setTrackPlaying] = useState(false);
  const [loop, setLoop] = useState(true);
  const [volume, setVolume] = useState(0.6);
  const [muted, setMuted] = useState(false);
  const [playlistOpen, setPlaylistOpen] = useState(tracks.length > 0);

  const synthRef = useRef<AmbientSynth | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const activeTrack = tracks.find((t) => t.id === selectedTrackId) ?? tracks[0] ?? null;
  const trackUrl = useMediaUrl(activeTrack?.mediaId ?? null);

  // Prevent duplicate audio across multiple open tabs
  useEffect(() => {
    const stopAll = () => {
      synthRef.current?.stop();
      setActiveAmbient(null);
      if (audioRef.current) {
        audioRef.current.pause();
      }
      setTrackPlaying(false);
    };
    const unsub = registerAudioStopListener(stopAll);
    return () => {
      unsub();
      stopAll();
    };
  }, []);

  useEffect(() => {
    const eff = muted ? 0 : volume;
    synthRef.current?.setVolume(eff);
    if (audioRef.current) {
      audioRef.current.volume = eff;
      audioRef.current.loop = loop;
    }
  }, [volume, muted, loop]);

  const toggleAmbient = (id: AmbientId) => {
    if (activeAmbient === id) {
      synthRef.current?.stop();
      setActiveAmbient(null);
      return;
    }
    claimCrossTabAudio();
    if (audioRef.current) {
      audioRef.current.pause();
      setTrackPlaying(false);
    }
    if (!synthRef.current) synthRef.current = new AmbientSynth();
    synthRef.current.start(id, muted ? 0 : volume);
    setActiveAmbient(id);
  };

  const toggleTrackPlay = () => {
    if (!audioRef.current || !trackUrl) return;
    if (trackPlaying) {
      audioRef.current.pause();
      setTrackPlaying(false);
    } else {
      claimCrossTabAudio();
      synthRef.current?.stop();
      setActiveAmbient(null);
      audioRef.current
        .play()
        .then(() => setTrackPlaying(true))
        .catch(() => pushToast('Could not play this audio file.', 'error'));
    }
  };

  const handleUploadAudio = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('audio/')) {
      pushToast('Please select a valid audio file (MP3, WAV, OGG, M4A, WebM).', 'error');
      return;
    }
    try {
      const rec = await saveMediaBlob({
        kind: 'audio',
        name: file.name,
        blob: file,
        maxSizeMb: maxUploadMb,
      });
      addAudioTrack({ name: file.name.replace(/\.[^.]+$/, ''), mediaId: rec.id });
      pushToast('Audio track added to local playlist.', 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Audio upload failed.', 'error');
    }
  };

  const isPlayingAny = Boolean(activeAmbient) || trackPlaying;

  return (
    <div className="flex flex-col gap-3">
      {/* Ambient Soundscapes */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider opacity-60">
            Ambient Soundscapes
          </span>
          {/* Minimal visual pulse bars when active */}
          <div className="flex items-end gap-0.5 h-3.5" aria-hidden="true">
            {[0.4, 0.9, 0.6, 1, 0.5].map((h, i) => (
              <span
                key={i}
                className="w-1 rounded-full transition-all duration-300"
                style={{
                  height: isPlayingAny ? `${Math.round(h * 14)}px` : '4px',
                  backgroundColor: isPlayingAny
                    ? activeSpace.appearance.primaryColor
                    : 'currentColor',
                  opacity: isPlayingAny ? 0.9 : 0.25,
                }}
              />
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {AMBIENT_SOUNDS.map((snd) => {
            const active = activeAmbient === snd.id;
            return (
              <button
                key={snd.id}
                type="button"
                onClick={() => toggleAmbient(snd.id)}
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer"
                style={{
                  backgroundColor: active
                    ? 'var(--ts-primary)'
                    : 'var(--ts-surface-secondary)',
                  color: active ? 'var(--ts-primary-fg)' : 'var(--ts-fg-primary)',
                  borderColor: active ? 'transparent' : 'var(--ts-border)',
                }}
              >
                {snd.icon}
                <span className="truncate">{snd.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Volume & Loop Row */}
      <div className="flex items-center gap-2 text-xs">
        <button
          type="button"
          onClick={() => setMuted((m) => !m)}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
        >
          {muted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
        <input
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={muted ? 0 : volume}
          onChange={(e) => {
            setMuted(false);
            setVolume(Number(e.target.value));
          }}
          aria-label="Audio volume"
          className="flex-1 accent-rose-500"
        />
        <button
          type="button"
          onClick={() => setLoop((l) => !l)}
          title={loop ? 'Loop enabled' : 'Loop disabled'}
          aria-label="Toggle loop"
          className={`p-1.5 rounded-full cursor-pointer ${
            loop ? 'opacity-100' : 'opacity-40'
          }`}
        >
          <Repeat className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Local Audio Playlist (progressive disclosure — expands cleanly on demand) */}
      {!compact && (
        <div className="pt-2 border-t space-y-2" style={{ borderColor: 'var(--ts-divider)' }}>
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setPlaylistOpen((v) => !v)}
              className="text-[11px] font-semibold uppercase tracking-wider cursor-pointer hover:underline"
              style={{ color: 'var(--ts-fg-muted)' }}
            >
              Local Playlist ({tracks.length}) {playlistOpen ? '▾' : '▸'}
            </button>
            <label
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border ts-interactive cursor-pointer"
              style={{ borderColor: 'var(--ts-border)' }}
            >
              <Upload className="w-3 h-3" /> Add Audio
              <input
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => {
                  setPlaylistOpen(true);
                  handleUploadAudio(e.target.files?.[0]);
                }}
              />
            </label>
          </div>

          {playlistOpen && activeTrack && trackUrl && (
            <div className="flex items-center gap-2 p-2 rounded-xl bg-black/[0.04] dark:bg-white/[0.06]">
              <audio
                ref={audioRef}
                src={trackUrl}
                onEnded={() => {
                  if (!loop) setTrackPlaying(false);
                }}
              />
              <button
                type="button"
                onClick={toggleTrackPlay}
                aria-label={trackPlaying ? 'Pause track' : 'Play track'}
                className="w-8 h-8 rounded-full flex items-center justify-center text-white shrink-0 cursor-pointer"
                style={{ backgroundColor: activeSpace.appearance.accentColor }}
              >
                {trackPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-bold truncate">{activeTrack.name}</div>
                <div className="text-[10px] opacity-60">Stored locally in IndexedDB</div>
              </div>
            </div>
          )}

          {playlistOpen && tracks.length > 0 && (
            <div className="space-y-1 max-h-24 overflow-y-auto">
              {tracks.map((tr) => (
                <div
                  key={tr.id}
                  className="group flex items-center justify-between gap-2 px-2 py-1 rounded-lg text-xs hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTrackId(tr.id);
                      setTrackPlaying(false);
                    }}
                    className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <Music2 className="w-3 h-3 opacity-60 shrink-0" />
                    <span className="truncate font-medium">{tr.name}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      deleteAudioTrack(tr.id);
                      deleteMediaRecord(tr.mediaId).catch(() => {});
                    }}
                    aria-label={`Remove ${tr.name}`}
                    className="opacity-0 group-hover:opacity-80 hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default MusicAmbientWidget;
