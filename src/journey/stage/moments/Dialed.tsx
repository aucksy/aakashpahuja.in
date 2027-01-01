import { useCallback, useState, type CSSProperties } from 'react';
import { motion, useTransform } from 'framer-motion';
import DialedWall, { FIRST_FACE, WALL, WALL_COLS, WALL_ROWS, WALL_SRC } from '../DialedWall';
import { seg, type MomentProps } from './kit';

// The app's own wall, on the whole screen. It opens close on one face, draws back
// until the collection is there, and then a watch comes up and wears each choice.

const facePlace = (i: number): CSSProperties => ({
  backgroundImage: `url(${WALL_SRC})`,
  backgroundSize: `${WALL_COLS * 100}% ${WALL_ROWS * 100}%`,
  backgroundPosition: `${((i % WALL_COLS) / (WALL_COLS - 1)) * 100}% ${(Math.floor(i / WALL_COLS) / (WALL_ROWS - 1)) * 100}%`,
});

export default function DialedMoment({ t, live }: MomentProps) {
  const [worn, setWorn] = useState<[number, number]>([FIRST_FACE, FIRST_FACE]); // [before, now]
  const onFace = useCallback((i: number) => setWorn(([, now]) => [now, i]), []);
  const zoom = useTransform(t, (v) => 1.9 - 0.9 * seg(v, 0, 0.36));
  const dim = useTransform(t, (v) => seg(v, 0.42, 0.62) * 0.56);
  const y = useTransform(t, (v) => `${(1 - seg(v, 0.4, 0.7)) * 125}cqh`);
  const rotate = useTransform(t, (v) => (1 - seg(v, 0.4, 0.72)) * 16);
  const scale = useTransform(t, (v) => 0.8 + 0.2 * seg(v, 0.4, 0.74));
  const name = useTransform(t, (v) => seg(v, 0.66, 0.78));
  return (
    <>
      <div className="room-back">
        <DialedWall live={live} onFace={onFace} zoom={zoom} />
        <motion.i className="wall-dim" style={{ opacity: dim }} />
        <i className="wall-scrim" />
      </div>
      <div className="moment is-over">
        <motion.div className="wrist" style={{ y, rotate, scale }}>
          <img src="/assets/watch-body.webp" alt="" draggable={false} />
          <i className="wrist-face" style={facePlace(worn[0])} />
          <i key={worn[1]} className="wrist-face is-new" style={facePlace(worn[1])} />
          <i className="wrist-glass" />
        </motion.div>
        <motion.p className="wrist-name" style={{ opacity: name }} key={worn[1]}>
          {WALL[worn[1]][0]}
        </motion.p>
      </div>
    </>
  );
}
