import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { audio } from '@/audio/AudioEngine';
import { useExperience } from '@/store/useExperience';
import { holdScroll } from './SmoothScroll';

/** A button that plays a YouTube film over the page. The music of the site waits. */
export default function Film({ id, title, label }: { id: string; title: string; label: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!open) return;
    box.current?.showModal();
    holdScroll(true);
    const { volume, muted } = useExperience.getState();
    audio.setVolume(volume, true);
    return () => {
      holdScroll(false);
      const now = useExperience.getState();
      if (!muted) audio.setVolume(now.volume, now.muted);
    };
  }, [open]);

  return (
    <>
      <button type="button" className="app-link is-film" onClick={() => setOpen(true)}>
        {label}
      </button>
      {open &&
        createPortal(
          <dialog ref={box} className="film" aria-label={title} onClose={() => setOpen(false)} onClick={(e) => e.target === e.currentTarget && box.current?.close()}>
            <div className="film-in">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`}
                title={title}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
              <div className="film-foot">
                <a className="link-pill" href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noreferrer">
                  Open in YouTube
                </a>
                <button type="button" className="link-pill is-full" onClick={() => box.current?.close()}>
                  Close
                </button>
              </div>
            </div>
          </dialog>,
          document.body,
        )}
    </>
  );
}
