import { useEffect, useRef } from 'react';
import Icon from './Icon.jsx';
import styles from '../pages/HomePage.module.css';

export default function Modal({ title, onClose, children, className = '' }) {
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const close = () => closeRef.current();
    dialog.addEventListener('cancel', close);
    return () => {
      dialog.removeEventListener('cancel', close);
      document.body.style.overflow = oldOverflow;
      dialog.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={`${styles.modal} ${className}`}
      aria-label={title}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <button
        type="button"
        className={styles.closeButton}
        onClick={onClose}
        aria-label="Đóng cửa sổ"
      >
        <Icon name="close" />
      </button>
      {children}
    </dialog>
  );
}
