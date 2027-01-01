// Streaming video preloader (§ user spec: the loading animation preloads the
// world video; the world begins only after it has FULLY loaded). Downloads with
// progress via fetch streaming and hands back a blob URL so playback starts
// instantly with zero network stall.

import { loadSignal } from '@/scenes/Landing/loadSignal';

// The soft focus + slight saturation the page used to apply live (a full-screen
// `backdrop-filter: blur(5px) saturate(1.12)` over playing video, on every frame)
// is baked into these files. Blurred footage also compresses far smaller.
export const WORLD_VIDEOS = {
  dark: '/assets/world-city-soft.mp4',
  light: '/assets/world-beach-soft.mp4',
} as const;

export function worldVideoUrl(theme: 'dark' | 'light'): string {
  return WORLD_VIDEOS[theme];
}

interface Entry {
  progress: number; // 0..1
  blobUrl: string | null;
  done: boolean;
}

const reg = new Map<string, Entry>();

export function startPreload(url: string): void {
  if (reg.has(url)) return;
  const e: Entry = { progress: 0, blobUrl: null, done: false };
  reg.set(url, e);
  void (async () => {
    // The page's own address is the backup (see vite.nearFiles.ts).
    const own = url.replace(/^https:\/\/[^/]+/, '');
    for (const from of new Set([url, own])) {
      try {
        e.blobUrl = await download(from, (p) => (e.progress = Math.max(e.progress, p)));
        break;
      } catch (err) {
        console.warn('[videoPreload] no video from', from, err);
      }
    }
    // Never dead-lock the entry sequence on a network hiccup — without a blob the
    // <video> element streams the plain URL.
    e.progress = 1;
    e.done = true;
  })();
}

const SILENCE_MS = 6000; // no new bytes for this long → give up on this address

async function download(url: string, onProgress: (p: number) => void): Promise<string> {
  const stop = new AbortController();
  let timer = 0;
  const heard = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => stop.abort(), SILENCE_MS);
  };
  heard();
  try {
    const res = await fetch(url, { signal: stop.signal });
    if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
    const total = Number(res.headers.get('content-length') || 0);
    const reader = res.body.getReader();
    const chunks: Uint8Array<ArrayBuffer>[] = [];
    let got = 0;
    for (;;) {
      heard();
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value as Uint8Array<ArrayBuffer>);
      got += value.length;
      if (total > 0) onProgress(Math.min(0.995, got / total));
    }
    return URL.createObjectURL(new Blob(chunks as BlobPart[], { type: 'video/mp4' }));
  } finally {
    window.clearTimeout(timer);
  }
}

const deferred = new Set<string>();

/** Start the download now — or, when `defer` is set (DESKTOP during the
 *  count-in), wait until the three bounces have landed first. § user: on a
 *  fast desktop connection the 13MB fetch churned the main thread during the
 *  gather, the per-frame gather spring lost wall-clock time, and the icons
 *  re-arranged late — missing beat 1. Deferring to `loadSignal.countInDone`
 *  (flips at beat 4, with its own in-loop fallbacks) clears the sync window;
 *  the 4.5s backstop here makes a deadlock impossible even if the flag never
 *  flips. Phones pass defer=false everywhere — byte-identical behaviour.
 *  (Also the avatar-era desktop loader rhythm: 00 through the bounces, then
 *  the counter tracks the download.) */
export function requestPreload(url: string, defer = false): void {
  if (reg.has(url) || deferred.has(url)) return;
  if (!defer || loadSignal.countInDone) {
    startPreload(url);
    return;
  }
  deferred.add(url);
  const t0 = performance.now();
  const id = window.setInterval(() => {
    if (loadSignal.countInDone || performance.now() - t0 > 4500) {
      window.clearInterval(id);
      deferred.delete(url);
      startPreload(url);
    }
  }, 100);
}

/** 0..1 download progress (1 if unknown/failed so the loader can't hang). */
export function preloadProgress(url: string): number {
  return reg.get(url)?.progress ?? 0;
}

/** Best playable source: blob when fully loaded, else the plain URL. */
export function preloadedSrc(url: string): string {
  return reg.get(url)?.blobUrl ?? url;
}
