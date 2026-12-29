import { useEffect, useState } from 'react';
import { acquireMediaObjectUrl, releaseMediaObjectUrl } from '@/storage/indexedDb';

export function useDocumentVisible(): boolean {
  const [visible, setVisible] = useState(() =>
    typeof document === 'undefined' ? true : document.visibilityState === 'visible'
  );

  useEffect(() => {
    const onChange = () => setVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);

  return visible;
}

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

export function useMediaUrl(mediaId: string | null | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!mediaId) {
      setUrl(null);
      return;
    }
    let cancelled = false;
    let acquired = false;

    acquireMediaObjectUrl(mediaId).then((resolved) => {
      if (cancelled) {
        if (resolved) releaseMediaObjectUrl(mediaId);
        return;
      }
      if (resolved) acquired = true;
      setUrl(resolved);
    });

    return () => {
      cancelled = true;
      if (acquired) {
        releaseMediaObjectUrl(mediaId);
      }
    };
  }, [mediaId]);

  return url;
}
