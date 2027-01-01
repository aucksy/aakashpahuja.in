import { useEffect, useRef } from 'react';

// The three rings of light you fly through. Each is painted ONCE into a small
// canvas while the burst plays; the compositor then only stretches that picture.
// As CSS gradients the browser re-drew them at their final, giant size, which
// froze the entry for 1.5 s on a laptop GPU.

const COLOURS = ['#5de5e0', '#8b7bf7', '#ff5db1'];
const SIZE = 448;

function Ring({ colour }: { colour: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    const c = SIZE / 2;
    const g = ctx.createRadialGradient(c, c, 0, c, c, c);
    g.addColorStop(0.68, `${colour}00`);
    g.addColorStop(0.8, `${colour}4d`);
    g.addColorStop(0.9, colour);
    g.addColorStop(0.93, '#ffffff');
    g.addColorStop(0.955, colour);
    g.addColorStop(1, `${colour}00`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, SIZE, SIZE);
  }, [colour]);
  return <canvas ref={ref} width={SIZE} height={SIZE} />;
}

export default function PortalRings({ open }: { open: boolean }) {
  return (
    <div className="portal-light" data-open={open} aria-hidden="true">
      {COLOURS.map((c) => (
        <Ring key={c} colour={c} />
      ))}
    </div>
  );
}
