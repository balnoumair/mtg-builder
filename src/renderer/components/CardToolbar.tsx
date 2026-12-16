import { useEffect, useRef, type ReactNode } from 'react';
import { useI18n } from '../i18n/I18nProvider';
import type { useCardDisplay } from '../hooks/useCardDisplay';
import type { CardFilters as Filters } from '../../shared/types';
import CardFilters from './CardFilters';
import CardLanguageSelect from './CardLanguageSelect';
import CardSizeControl from './CardSizeControl';
import Icon from './Icon';
import PageHeader from './PageHeader';
import ViewToggle from './ViewToggle';

interface Props {
  source: 'cardBrowser' | 'myCards' | 'deckEditor';
  active: boolean;
  filters: Filters;
  onUpdate: (updates: Partial<Filters>) => void;
  display: ReturnType<typeof useCardDisplay>;
  summary: ReactNode;
}

export default function CardToolbar({ source, active, filters, onUpdate, display, summary }: Props) {
  const { t } = useI18n();
  const searchRef = useRef<HTMLInputElement>(null);
  const placeholder = t(`${source}.searchPlaceholder`);
  const { language, available, setLanguage, view, setView, cardSize, setCardSize } = display;

  useEffect(() => {
    if (!active) return;
    const focusSearch = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return;
      if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable]')) return;
      event.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener('keydown', focusSearch);
    return () => window.removeEventListener('keydown', focusSearch);
  }, [active]);

  const search = (
    <label className="browser-search">
      <Icon icon="search" size={16} />
      <input
        ref={searchRef}
        type="search"
        value={filters.query || ''}
        onChange={(e) => onUpdate({ query: e.target.value || undefined })}
        placeholder={placeholder}
        aria-label={placeholder}
        aria-keyshortcuts="/"
        title={t('cardBrowser.searchTitle')}
      />
      <kbd>/</kbd>
    </label>
  );

  const controls = (
    <CardFilters filters={filters} onUpdate={onUpdate}>
      <div className="browser-display">
        <CardLanguageSelect value={language} available={available} onChange={setLanguage} />
        {view === 'grid' && <CardSizeControl value={cardSize} onChange={setCardSize} />}
        <ViewToggle value={view} onChange={setView} />
      </div>
    </CardFilters>
  );

  if (source === 'deckEditor') {
    return (
      <div className="finder-header">
        <div className="finder-search">{search}{summary}</div>
        {controls}
      </div>
    );
  }

  return (
    <PageHeader title={t(`${source}.title`)} summary={summary} actions={search}>
      {controls}
    </PageHeader>
  );
}
