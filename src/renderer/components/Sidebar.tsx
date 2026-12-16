import Icon, { type IconName } from './Icon';
import type { View } from '../lib/types';
import { useI18n } from '../i18n/I18nProvider';

interface Props {
  view: View;
  width: number;
  onNavigate: (view: View) => void;
  onSync: () => void;
  cardCount?: number;
}

export default function Sidebar({
  view,
  width,
  onNavigate,
  onSync,
  cardCount,
}: Props) {
  const { t } = useI18n();

  const activeSection = view === 'deck-editor' ? 'decks' : view;
  const navItems: { key: View; label: string; icon: IconName }[] = [
    { key: 'collection', label: t('nav.cardBrowser'), icon: 'browser' },
    { key: 'my-cards', label: t('nav.myCards'), icon: 'box' },
    { key: 'wants', label: t('nav.wants'), icon: 'bookmark' },
    { key: 'decks', label: t('nav.decks'), icon: 'stack' },
    { key: 'others-decks', label: t('nav.othersDecks'), icon: 'people' },
  ];

  return (
    <aside className="app-sidebar" style={{ width }}>
      <div className="sidebar-brand">
        <Icon icon="stack" size={22} />
        {t('app.brand')}
      </div>
      <nav>
        {navItems.map((item) => (
          <button
            key={item.key}
            className={item.key === 'decks' ? 'sidebar-decks' : undefined}
            type="button"
            aria-current={activeSection === item.key ? 'page' : undefined}
            onClick={() => onNavigate(item.key)}
          >
            <Icon icon={item.icon} />
            {item.label}
          </button>
        ))}
      </nav>
      <button
        className="sidebar-settings"
        onClick={onSync}
        title={
          cardCount != null
            ? t('sidebar.synced', { count: cardCount.toLocaleString() })
            : t('sidebar.settingsTitle')
        }
      >
        <Icon icon="settings" />
        {t('sidebar.settings')}
      </button>
    </aside>
  );
}
