import { useEffect, type ReactNode } from 'react';
import { useI18n } from '../i18n/I18nProvider';

interface Props {
  label: string;
  size?: 'small' | 'medium' | 'large' | 'switcher';
  onClose: () => void;
  children: ReactNode;
}

export default function Dialog({ label, size = 'medium', onClose, children }: Props) {
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <div className="dialog-overlay" data-size={size} onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className="dialog-surface"
        onClick={(event) => event.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

export function DialogActions({ onClose, children }: Pick<Props, 'onClose' | 'children'>) {
  const { t } = useI18n();
  return (
    <footer className="dialog-actions">
      <button className="action" onClick={onClose}>{t('deckModals.cancel')}</button>
      {children}
    </footer>
  );
}
