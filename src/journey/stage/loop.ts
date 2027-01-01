// The clock of a pinned full-screen stage: where the scroll is in its story (0..1),
// called every frame while the stage is near the screen.

export interface Beat {
  p: number; // place in the story
  top: number; // of the whole scene, in px from the top of the screen
  bottom: number;
  W: number;
  H: number;
  dt: number; // seconds
  now: number; // ms
}

export function stageLoop(root: HTMLElement, stage: HTMLElement, frame: (b: Beat) => void, onResize?: (W: number, H: number) => void): () => void {
  let W = 0;
  let H = 0;
  let raf = 0;
  let near = false;
  let then = 0;
  const measure = () => {
    W = stage.clientWidth;
    H = stage.clientHeight;
    onResize?.(W, H);
  };
  const tick = (now: number) => {
    raf = near ? requestAnimationFrame(tick) : 0;
    const dt = Math.min(0.05, (now - then) / 1000);
    then = now;
    const r = root.getBoundingClientRect();
    frame({ p: Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - H))), top: r.top, bottom: r.bottom, W, H, dt, now });
  };
  measure();
  const ro = new ResizeObserver(measure);
  ro.observe(stage);
  const io = new IntersectionObserver(
    ([e]) => {
      near = e.isIntersecting;
      if (near && !raf) raf = requestAnimationFrame(tick);
    },
    { rootMargin: '30% 0px' },
  );
  io.observe(root);
  return () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
  };
}
