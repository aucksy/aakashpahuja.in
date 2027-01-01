import { type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { useExperience } from '@/store/useExperience';
import { sectionStyle } from './ui';

/** A chapter set-piece. Semantic <section> (doubles as the crawlable parallel
 *  DOM, §22); reports itself as the active chapter when it crosses the centre
 *  band so the rail can track travel. */
export default function Chapter({
  id,
  label,
  children,
  pinned = false,
}: {
  id: string;
  label: string;
  children: ReactNode;
  /** Holds a sticky stage taller than the screen: no padding, and it counts as
   *  active as soon as it owns the centre of the screen. */
  pinned?: boolean;
}) {
  const setActiveChapter = useExperience((s) => s.setActiveChapter);
  return (
    <motion.section
      id={id}
      aria-label={label}
      data-chapter={id}
      style={pinned ? { position: 'relative' } : sectionStyle}
      onViewportEnter={() => setActiveChapter(id)}
      viewport={{ margin: '-49% 0px -49% 0px' }}
    >
      {children}
    </motion.section>
  );
}
