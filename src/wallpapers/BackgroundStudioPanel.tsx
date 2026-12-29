import React, { useEffect, useState } from 'react';
import {
  Upload,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Trash2,
  Image as ImageIcon,
  Film,
  Sparkles,
  Check,
  ChevronDown,
  ChevronRight,
  SlidersHorizontal,
} from 'lucide-react';
import type { BackgroundType, WallpaperCategory } from '@/types';
import { useActiveSpace, useTabscapeStore } from '@/stores/useTabscapeStore';
import {
  ANIMATED_PRESETS,
  WALLPAPER_CATEGORIES,
  WALLPAPER_LIBRARY,
} from '@/wallpapers/library';
import {
  deleteMediaRecord,
  extractVideoPoster,
  getMediaStorageUsage,
  optimizeImageFile,
  saveMediaBlob,
} from '@/storage/indexedDb';
import { formatBytes } from '@/utils/helpers';

interface Props {
  initialMode?: 'all' | 'video';
}

export const BackgroundStudioPanel: React.FC<Props> = ({ initialMode = 'all' }) => {
  const activeSpace = useActiveSpace();
  const maxUploadMb = useTabscapeStore((s) => s.maxUploadMb);
  const setMaxUploadMb = useTabscapeStore((s) => s.setMaxUploadMb);
  const updateBackground = useTabscapeStore((s) => s.updateBackground);
  const pushToast = useTabscapeStore((s) => s.pushToast);

  const bg = activeSpace.background;
  const [cat, setCat] = useState<WallpaperCategory | 'all'>('all');
  const [uploading, setUploading] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [previewVideoUrl, setPreviewVideoUrl] = useState<string | null>(null);
  const [pendingVideoFile, setPendingVideoFile] = useState<File | null>(null);
  const [storageInfo, setStorageInfo] = useState<{ totalBytes: number; count: number }>({
    totalBytes: 0,
    count: 0,
  });

  const refreshStorage = () => {
    getMediaStorageUsage().then((u) => setStorageInfo({ totalBytes: u.totalBytes, count: u.count }));
  };

  useEffect(() => {
    refreshStorage();
    return () => {
      if (previewVideoUrl) URL.revokeObjectURL(previewVideoUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleImageFile = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const optimized = await optimizeImageFile(file);
      const rec = await saveMediaBlob({
        kind: 'image',
        name: file.name,
        blob: optimized,
        maxSizeMb: maxUploadMb,
      });
      if (bg.customImageId) {
        deleteMediaRecord(bg.customImageId).catch(() => {});
      }
      updateBackground({
        type: 'custom-image',
        customImageId: rec.id,
        customImageCrop: { zoom: 1, offsetX: 0, offsetY: 0 },
      });
      refreshStorage();
      pushToast(`Applied "${file.name}" (${formatBytes(rec.size)}) locally.`, 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Image upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleVideoPick = (file: File | undefined) => {
    if (!file) return;
    const valid =
      file.type === 'video/mp4' ||
      file.type === 'video/webm' ||
      /\.(mp4|webm)$/i.test(file.name);
    if (!valid) {
      pushToast('Unsupported video format. Please upload MP4 or WebM.', 'error');
      return;
    }
    if (file.size > maxUploadMb * 1024 * 1024) {
      pushToast(`Video exceeds your ${maxUploadMb} MB upload limit.`, 'error');
      return;
    }
    if (previewVideoUrl) URL.revokeObjectURL(previewVideoUrl);
    setPendingVideoFile(file);
    setPreviewVideoUrl(URL.createObjectURL(file));
  };

  const applyPendingVideo = async () => {
    if (!pendingVideoFile) return;
    setUploading(true);
    try {
      let posterId: string | null = null;
      try {
        const posterBlob = await extractVideoPoster(pendingVideoFile);
        if (posterBlob) {
          const posterRec = await saveMediaBlob({
            kind: 'poster',
            name: `${pendingVideoFile.name}.poster.webp`,
            blob: posterBlob,
            maxSizeMb: 10,
          });
          posterId = posterRec.id;
        }
      } catch (err) {
        pushToast(
          err instanceof Error
            ? err.message
            : 'Video codec may not be supported; applying with fallback.',
          'error'
        );
      }

      const rec = await saveMediaBlob({
        kind: 'video',
        name: pendingVideoFile.name,
        blob: pendingVideoFile,
        maxSizeMb: maxUploadMb,
      });

      if (bg.customVideoId) deleteMediaRecord(bg.customVideoId).catch(() => {});
      if (bg.customVideoPosterId) deleteMediaRecord(bg.customVideoPosterId).catch(() => {});

      updateBackground({
        type: 'custom-video',
        customVideoId: rec.id,
        customVideoPosterId: posterId,
        videoPlaying: true,
        videoMuted: true,
      });
      if (previewVideoUrl) URL.revokeObjectURL(previewVideoUrl);
      setPreviewVideoUrl(null);
      setPendingVideoFile(null);
      refreshStorage();
      pushToast(`Video background applied (${formatBytes(rec.size)} stored locally).`, 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Failed to save video.', 'error');
    } finally {
      setUploading(false);
    }
  };

  // Primary simple choices up front; specialized modes inside Advanced disclosure
  const primaryTypes: Array<{ id: BackgroundType; label: string }> = [
    { id: 'animated', label: 'Animated' },
    { id: 'wallpaper', label: 'Wallpapers' },
    { id: 'custom-image', label: 'Upload Image' },
    { id: 'custom-video', label: 'Upload Video' },
    { id: 'linear', label: 'Gradient' },
    { id: 'solid', label: 'Solid Color' },
  ];

  const extraTypes: Array<{ id: BackgroundType; label: string }> = [
    { id: 'radial', label: 'Radial' },
    { id: 'mesh', label: 'Mesh' },
    { id: 'slideshow', label: 'Slideshow' },
    { id: 'time-based', label: 'Time-Based' },
  ];

  const activeType: BackgroundType = initialMode === 'video' ? 'custom-video' : bg.type;
  const filteredLibrary =
    cat === 'all' ? WALLPAPER_LIBRARY : WALLPAPER_LIBRARY.filter((w) => w.category === cat);

  return (
    <div className="space-y-5 text-xs">
      {/* Clean Primary Background Style Selector */}
      {initialMode !== 'video' && (
        <div className="flex flex-wrap gap-1.5">
          {primaryTypes.map((t) => {
            const selected = bg.type === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => updateBackground({ type: t.id })}
                className="px-3.5 py-1.5 rounded-full font-semibold border transition-colors cursor-pointer"
                style={{
                  backgroundColor: selected ? 'var(--ts-primary)' : 'transparent',
                  color: selected ? 'var(--ts-primary-fg)' : 'var(--ts-fg-primary)',
                  borderColor: selected ? 'transparent' : 'var(--ts-border)',
                }}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Animated Presets */}
      {activeType === 'animated' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={bg.animationEnabled}
                onChange={(e) => updateBackground({ animationEnabled: e.target.checked })}
              />
              Subtle motion (auto-pauses when tab is hidden)
            </label>
            <label className="inline-flex items-center gap-2 font-medium">
              Speed ({bg.animationSpeed}x)
              <input
                type="range"
                min="0.25"
                max="2.5"
                step="0.25"
                value={bg.animationSpeed}
                onChange={(e) => updateBackground({ animationSpeed: Number(e.target.value) })}
                className="w-24"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {ANIMATED_PRESETS.map((p) => {
              const selected = bg.animatedPreset === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => updateBackground({ type: 'animated', animatedPreset: p.id })}
                  className="rounded-2xl overflow-hidden border text-left transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer"
                  style={{
                    borderColor: selected ? 'var(--ts-primary)' : 'var(--ts-border)',
                    boxShadow: selected ? '0 0 0 2px var(--ts-focus-ring-soft)' : undefined,
                  }}
                >
                  <div className="h-16 w-full" style={{ background: p.previewCss }} />
                  <div className="p-2.5">
                    <div className="font-semibold flex items-center gap-1">
                      <Sparkles className="w-3 h-3 opacity-65" /> {p.name}
                    </div>
                    <div
                      className="text-[10.5px] line-clamp-2 mt-0.5"
                      style={{ color: 'var(--ts-fg-muted)' }}
                    >
                      {p.description}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Built-in Wallpaper Library */}
      {activeType === 'wallpaper' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => setCat('all')}
              className="px-2.5 py-1 rounded-full text-[11px] font-medium border cursor-pointer"
              style={{
                backgroundColor: cat === 'all' ? 'var(--ts-primary)' : 'transparent',
                color: cat === 'all' ? 'var(--ts-primary-fg)' : 'var(--ts-fg-primary)',
                borderColor: cat === 'all' ? 'transparent' : 'var(--ts-border)',
              }}
            >
              All ({WALLPAPER_LIBRARY.length})
            </button>
            {WALLPAPER_CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCat(c.id)}
                className="px-2.5 py-1 rounded-full text-[11px] font-medium border cursor-pointer"
                style={{
                  backgroundColor: cat === c.id ? 'var(--ts-primary)' : 'transparent',
                  color: cat === c.id ? 'var(--ts-primary-fg)' : 'var(--ts-fg-primary)',
                  borderColor: cat === c.id ? 'transparent' : 'var(--ts-border)',
                }}
              >
                {c.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {filteredLibrary.map((w) => {
              const selected = bg.wallpaperId === w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => updateBackground({ type: 'wallpaper', wallpaperId: w.id })}
                  className="rounded-2xl overflow-hidden border text-left transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer"
                  style={{
                    borderColor: selected ? 'var(--ts-primary)' : 'var(--ts-border)',
                    boxShadow: selected ? '0 0 0 2px var(--ts-focus-ring-soft)' : undefined,
                  }}
                >
                  <div
                    className="h-20 w-full bg-cover bg-center"
                    style={{ backgroundImage: w.svgArt ?? w.previewCss }}
                  />
                  <div className="px-2.5 py-2 flex items-center justify-between">
                    <span className="font-semibold truncate">{w.name}</span>
                    {w.isLive && (
                      <span
                        className="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded-full"
                        style={{
                          backgroundColor: 'var(--ts-accent-soft)',
                          color: 'var(--ts-accent)',
                        }}
                      >
                        Live
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Solid / Gradient Colors */}
      {(activeType === 'solid' ||
        activeType === 'linear' ||
        activeType === 'radial' ||
        activeType === 'mesh') && (
        <div
          className="space-y-3 p-4 rounded-2xl border"
          style={{ borderColor: 'var(--ts-border)' }}
        >
          {activeType === 'solid' ? (
            <div className="space-y-3">
              <label className="flex items-center gap-3 font-medium">
                Background Color
                <input
                  type="color"
                  value={bg.solidColor}
                  onChange={(e) => updateBackground({ solidColor: e.target.value })}
                  className="w-10 h-10 rounded-xl cursor-pointer border-0"
                />
                <span className="font-mono" style={{ color: 'var(--ts-fg-muted)' }}>
                  {bg.solidColor}
                </span>
              </label>
              <div className="flex flex-wrap gap-1.5">
                {['#FFFFFF', '#F5F5F4', '#18181B', '#09090B', '#FEF08A', '#1E3A8A', '#DC2626', '#10B981'].map(
                  (hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => updateBackground({ type: 'solid', solidColor: hex })}
                      aria-label={`Solid color ${hex}`}
                      className="w-7 h-7 rounded-full border border-black/20 cursor-pointer transition-transform hover:scale-110"
                      style={{ backgroundColor: hex }}
                    />
                  )
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-3">
                {[0, 1, 2].map((idx) => (
                  <label key={idx} className="flex items-center gap-1.5 font-medium">
                    Stop {idx + 1}
                    <input
                      type="color"
                      value={bg.gradientColors[idx] ?? '#FF6B6B'}
                      onChange={(e) => {
                        const next = [
                          bg.gradientColors[0] ?? '#FF6B6B',
                          bg.gradientColors[1] ?? '#FFB347',
                          bg.gradientColors[2] ?? '#38BDF8',
                        ];
                        next[idx] = e.target.value;
                        updateBackground({ gradientColors: next });
                      }}
                      className="w-9 h-9 rounded-xl cursor-pointer border-0"
                    />
                  </label>
                ))}
              </div>
              {activeType === 'linear' && (
                <label className="block font-medium">
                  Gradient Angle ({bg.gradientAngle}°)
                  <input
                    type="range"
                    min="0"
                    max="360"
                    value={bg.gradientAngle}
                    onChange={(e) => updateBackground({ gradientAngle: Number(e.target.value) })}
                    className="w-full mt-1"
                  />
                </label>
              )}
            </>
          )}
        </div>
      )}

      {/* Custom Image Upload */}
      {activeType === 'custom-image' && (
        <div className="space-y-4">
          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleImageFile(e.dataTransfer.files?.[0]);
            }}
            className="flex flex-col items-center justify-center gap-2 py-8 px-4 rounded-2xl border-2 border-dashed text-center ts-interactive cursor-pointer"
            style={{ borderColor: 'var(--ts-border)' }}
          >
            <ImageIcon className="w-7 h-7 opacity-65" />
            <div className="font-semibold text-sm">
              {uploading ? 'Optimizing & saving locally…' : 'Drop an image or click to browse'}
            </div>
            <p className="max-w-md" style={{ color: 'var(--ts-fg-muted)' }}>
              JPG, PNG, WebP, AVIF, or GIF. Saved privately in IndexedDB — colors and text adapt
              automatically.
            </p>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
              className="hidden"
              onChange={(e) => handleImageFile(e.target.files?.[0])}
            />
          </label>

          {bg.customImageId && (
            <div
              className="p-4 rounded-2xl border space-y-3"
              style={{ borderColor: 'var(--ts-border)' }}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold">Image Scaling</span>
                <button
                  type="button"
                  onClick={() => {
                    if (bg.customImageId) deleteMediaRecord(bg.customImageId).catch(() => {});
                    updateBackground({ type: 'animated', customImageId: null });
                    refreshStorage();
                  }}
                  className="inline-flex items-center gap-1 text-rose-500 font-semibold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove Image
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(['cover', 'contain', 'fill'] as const).map((fit) => (
                  <button
                    key={fit}
                    type="button"
                    onClick={() => updateBackground({ customImageFit: fit })}
                    className="py-1.5 rounded-xl border capitalize font-medium cursor-pointer"
                    style={{
                      backgroundColor:
                        bg.customImageFit === fit ? 'var(--ts-primary)' : 'transparent',
                      color: bg.customImageFit === fit ? 'var(--ts-primary-fg)' : 'var(--ts-fg-primary)',
                      borderColor: bg.customImageFit === fit ? 'transparent' : 'var(--ts-border)',
                    }}
                  >
                    {fit === 'fill' ? 'Stretch' : fit}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Custom Video Background Upload */}
      {activeType === 'custom-video' && (
        <div className="space-y-4">
          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleVideoPick(e.dataTransfer.files?.[0]);
            }}
            className="flex flex-col items-center justify-center gap-2 py-8 px-4 rounded-2xl border-2 border-dashed text-center ts-interactive cursor-pointer"
            style={{ borderColor: 'var(--ts-border)' }}
          >
            <Film className="w-7 h-7 opacity-65" />
            <div className="font-semibold text-sm">
              Drop an MP4 or WebM video, or click to select
            </div>
            <p className="max-w-md" style={{ color: 'var(--ts-fg-muted)' }}>
              Optimized 720p/1080p loops up to {maxUploadMb} MB. Stored locally in IndexedDB with
              poster extraction, hidden-tab pause, and smooth adaptive text contrast.
            </p>
            <span
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full font-medium"
              style={{ backgroundColor: 'var(--ts-surface-secondary)' }}
            >
              <Upload className="w-3.5 h-3.5" /> Local media: {formatBytes(storageInfo.totalBytes)} ({storageInfo.count} files)
            </span>
            <input
              type="file"
              accept="video/mp4,video/webm,.mp4,.webm"
              className="hidden"
              onChange={(e) => handleVideoPick(e.target.files?.[0])}
            />
          </label>

          {previewVideoUrl && pendingVideoFile && (
            <div
              className="p-4 rounded-2xl border space-y-3"
              style={{ borderColor: 'var(--ts-accent)' }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold truncate">
                  Preview: {pendingVideoFile.name} ({formatBytes(pendingVideoFile.size)})
                </span>
                <button
                  type="button"
                  disabled={uploading}
                  onClick={applyPendingVideo}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-white font-semibold shrink-0 cursor-pointer"
                  style={{ backgroundColor: 'var(--ts-success)' }}
                >
                  <Check className="w-3.5 h-3.5" /> {uploading ? 'Saving…' : 'Apply Video Background'}
                </button>
              </div>
              <video
                src={previewVideoUrl}
                controls
                muted
                loop
                className="w-full max-h-52 rounded-xl bg-black object-cover"
              />
            </div>
          )}

          {bg.customVideoId && (
            <div
              className="p-4 rounded-2xl border space-y-3"
              style={{ borderColor: 'var(--ts-border)' }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold">Playback Controls</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateBackground({ videoPlaying: !bg.videoPlaying })}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border font-medium ts-interactive cursor-pointer"
                    style={{ borderColor: 'var(--ts-border)' }}
                  >
                    {bg.videoPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    {bg.videoPlaying ? 'Pause' : 'Play'}
                  </button>
                  <button
                    type="button"
                    onClick={() => updateBackground({ videoMuted: !bg.videoMuted })}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border font-medium ts-interactive cursor-pointer"
                    style={{ borderColor: 'var(--ts-border)' }}
                  >
                    {bg.videoMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                    {bg.videoMuted ? 'Muted' : 'Audio On'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (bg.customVideoId) deleteMediaRecord(bg.customVideoId).catch(() => {});
                      if (bg.customVideoPosterId) deleteMediaRecord(bg.customVideoPosterId).catch(() => {});
                      updateBackground({
                        type: 'animated',
                        customVideoId: null,
                        customVideoPosterId: null,
                      });
                      refreshStorage();
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-rose-500 border border-rose-500/30 font-medium cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="font-medium">
                  Speed ({bg.videoSpeed}x)
                  <input
                    type="range"
                    min="0.25"
                    max="2"
                    step="0.25"
                    value={bg.videoSpeed}
                    onChange={(e) => updateBackground({ videoSpeed: Number(e.target.value) })}
                    className="w-full"
                  />
                </label>
                <label className="font-medium">
                  Opacity ({Math.round(bg.videoOpacity * 100)}%)
                  <input
                    type="range"
                    min="0.2"
                    max="1"
                    step="0.05"
                    value={bg.videoOpacity}
                    onChange={(e) => updateBackground({ videoOpacity: Number(e.target.value) })}
                    className="w-full"
                  />
                </label>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Progressive Disclosure: Advanced Media, Filters, Crop, Slideshow, Time-Based */}
      <div className="rounded-2xl border overflow-hidden" style={{ borderColor: 'var(--ts-border)' }}>
        <button
          type="button"
          onClick={() => setAdvancedOpen((v) => !v)}
          className="w-full flex items-center justify-between px-4 py-3 font-semibold ts-interactive cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <SlidersHorizontal className="w-3.5 h-3.5 opacity-70" />
            Advanced Media & Filter Controls
          </span>
          {advancedOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>

        {advancedOpen && (
          <div className="p-4 border-t space-y-4" style={{ borderColor: 'var(--ts-divider)' }}>
            {/* Extra Background Modes */}
            <div className="space-y-1.5">
              <div className="font-medium" style={{ color: 'var(--ts-fg-muted)' }}>
                Additional Modes
              </div>
              <div className="flex flex-wrap gap-1.5">
                {extraTypes.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => updateBackground({ type: t.id })}
                    className="px-3 py-1 rounded-full border font-medium cursor-pointer"
                    style={{
                      backgroundColor: bg.type === t.id ? 'var(--ts-accent)' : 'transparent',
                      color: bg.type === t.id ? 'var(--ts-accent-fg)' : 'var(--ts-fg-primary)',
                      borderColor: bg.type === t.id ? 'transparent' : 'var(--ts-border)',
                    }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {bg.type === 'slideshow' && (
              <div className="space-y-2">
                <label className="block font-medium">
                  Slide Interval ({bg.slideshowIntervalSec}s)
                  <input
                    type="range"
                    min="10"
                    max="300"
                    step="10"
                    value={bg.slideshowIntervalSec}
                    onChange={(e) =>
                      updateBackground({ slideshowIntervalSec: Number(e.target.value) })
                    }
                    className="w-full mt-1"
                  />
                </label>
              </div>
            )}

            {bg.type === 'time-based' && (
              <div className="grid grid-cols-2 gap-2.5">
                {(['morning', 'afternoon', 'evening', 'night'] as const).map((slot) => (
                  <label key={slot} className="font-medium capitalize">
                    {slot}
                    <select
                      value={bg.timeBasedMap[slot]}
                      onChange={(e) =>
                        updateBackground({
                          timeBasedMap: { ...bg.timeBasedMap, [slot]: e.target.value },
                        })
                      }
                      className="mt-1 w-full px-2.5 py-1.5 ts-select"
                    >
                      {WALLPAPER_LIBRARY.filter((w) => !w.isLive).map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            )}

            {/* Filters */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <label className="font-medium">
                Brightness ({bg.brightness}%)
                <input
                  type="range"
                  min="40"
                  max="150"
                  value={bg.brightness}
                  onChange={(e) => updateBackground({ brightness: Number(e.target.value) })}
                  className="w-full"
                />
              </label>
              <label className="font-medium">
                Contrast ({bg.contrast}%)
                <input
                  type="range"
                  min="60"
                  max="150"
                  value={bg.contrast}
                  onChange={(e) => updateBackground({ contrast: Number(e.target.value) })}
                  className="w-full"
                />
              </label>
              <label className="font-medium">
                Saturation ({bg.saturation}%)
                <input
                  type="range"
                  min="0"
                  max="180"
                  value={bg.saturation}
                  onChange={(e) => updateBackground({ saturation: Number(e.target.value) })}
                  className="w-full"
                />
              </label>
              <label className="font-medium">
                Blur ({bg.blur}px)
                <input
                  type="range"
                  min="0"
                  max="24"
                  value={bg.blur}
                  onChange={(e) => updateBackground({ blur: Number(e.target.value) })}
                  className="w-full"
                />
              </label>
            </div>

            {/* Crop & Focal Position */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="font-medium">
                Crop Zoom ({bg.customImageCrop.zoom.toFixed(2)}x)
                <input
                  type="range"
                  min="1"
                  max="2"
                  step="0.05"
                  value={bg.customImageCrop.zoom}
                  onChange={(e) =>
                    updateBackground({
                      customImageCrop: { ...bg.customImageCrop, zoom: Number(e.target.value) },
                    })
                  }
                  className="w-full"
                />
              </label>
              <label className="font-medium">
                Focal X ({bg.customImagePosition.x}%)
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={bg.customImagePosition.x}
                  onChange={(e) =>
                    updateBackground({
                      customImagePosition: {
                        ...bg.customImagePosition,
                        x: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full"
                />
              </label>
              <label className="font-medium">
                Upload Limit ({maxUploadMb} MB)
                <input
                  type="range"
                  min="20"
                  max="250"
                  step="10"
                  value={maxUploadMb}
                  onChange={(e) => setMaxUploadMb(Number(e.target.value))}
                  className="w-full"
                />
              </label>
            </div>

            {/* Tint Overlay */}
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2 font-medium">
                Tint Overlay
                <input
                  type="color"
                  value={bg.overlayColor}
                  onChange={(e) => updateBackground({ overlayColor: e.target.value })}
                  className="w-7 h-7 rounded-lg cursor-pointer border-0"
                />
              </label>
              <label className="flex-1 font-medium">
                Overlay Opacity ({Math.round(bg.overlayOpacity * 100)}%)
                <input
                  type="range"
                  min="0"
                  max="0.8"
                  step="0.05"
                  value={bg.overlayOpacity}
                  onChange={(e) => updateBackground({ overlayOpacity: Number(e.target.value) })}
                  className="w-full"
                />
              </label>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
