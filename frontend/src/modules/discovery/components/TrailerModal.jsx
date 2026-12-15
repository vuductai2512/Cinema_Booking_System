import { useState } from 'react';
import Modal from './Modal.jsx';
import Icon from './Icon.jsx';
import styles from '../pages/HomePage.module.css';

function youtubeId(url) {
  const host = url.hostname.replace(/^(www|m|music)\./, '');
  const [, path, video] = url.pathname.split('/');
  let id;
  if (host === 'youtu.be') id = path;
  if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (path === 'watch') id = url.searchParams.get('v');
    if (['embed', 'shorts', 'live'].includes(path)) id = video;
  }
  return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
}

export default function TrailerButton({ url, title }) {
  const [open, setOpen] = useState(false);
  if (!url || !URL.canParse(url)) return null;
  const source = new URL(url);
  if (!['https:', 'http:'].includes(source.protocol)) return null;
  const id = youtubeId(source);
  if (!id) {
    return (
      <a href={source.href} target="_blank" rel="noopener noreferrer">
        Xem trailer
      </a>
    );
  }

  return (
    <>
      <button
        type="button"
        className={styles.trailerButton}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <Icon name="play" size={18} />
        Xem trailer
      </button>
      {open && (
        <Modal
          title={'Trailer – ' + title}
          className={styles.trailerModal}
          onClose={() => setOpen(false)}
        >
          <div>
            <h2>Trailer – {title}</h2>
            <iframe
              title={'Trailer – ' + title}
              src={
                'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&playsinline=1&rel=0'
              }
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
            <a
              href={'https://www.youtube.com/watch?v=' + id}
              target="_blank"
              rel="noopener noreferrer"
            >
              Mở trên YouTube ↗
            </a>
          </div>
        </Modal>
      )}
    </>
  );
}
