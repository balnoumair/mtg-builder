import Dialog, { DialogActions } from './Dialog';
import { useState, useMemo } from 'react';
import type { DeckCard } from '../../shared/types';
import { BASIC_LAND_NAMES } from '../../shared/basicLands';
import { getCardTypeCategory, TYPE_ORDER } from '../lib/mana';
import { copyText } from '../lib/clipboard';
import { useI18n } from '../i18n/I18nProvider';
import ManaSymbols from './ManaSymbols';
import { formatGroupLabel } from './PillLabel';

interface Props {
  deckName: string;
  deckCards: DeckCard[];
  onClose: () => void;
}

export default function ExportDeckModal({ deckName, deckCards, onClose }: Props) {
  const { t } = useI18n();
  const [excludeBasicLands, setExcludeBasicLands] = useState(false);
  const [excludedCardIds, setExcludedCardIds] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState(false);

  const mainCards = useMemo(() => deckCards.filter((dc) => dc.board === 'main'), [deckCards]);
  const sideCards = useMemo(() => deckCards.filter((dc) => dc.board === 'sideboard'), [deckCards]);

  const filterCards = (cards: DeckCard[]) =>
    cards.filter((dc) => {
      if (!dc.card) return false;
      if (excludeBasicLands && BASIC_LAND_NAMES.has(dc.card.name)) return false;
      if (excludedCardIds.has(dc.card_id)) return false;
      return true;
    });

  const filteredMain = useMemo(
    () => filterCards(mainCards),
    [mainCards, excludeBasicLands, excludedCardIds],
  );
  const filteredSide = useMemo(
    () => filterCards(sideCards),
    [sideCards, excludeBasicLands, excludedCardIds],
  );

  const groupedMain = useMemo(() => {
    const groups: Record<string, DeckCard[]> = {};
    for (const dc of filteredMain) {
      if (!dc.card) continue;
      const cat = getCardTypeCategory(dc.card.type_line);
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(dc);
    }
    return TYPE_ORDER.filter((t) => groups[t]?.length).map((t) => ({ type: t, cards: groups[t] }));
  }, [filteredMain]);

  const toggleExclude = (cardId: string) => {
    setExcludedCardIds((prev) => {
      const next = new Set(prev);
      if (next.has(cardId)) next.delete(cardId);
      else next.add(cardId);
      return next;
    });
  };

  const totalMain = filteredMain.reduce((s, c) => s + c.quantity, 0);
  const totalSide = filteredSide.reduce((s, c) => s + c.quantity, 0);

  const exportText = useMemo(() => {
    const lines: string[] = [];
    if (deckName) lines.push(`// ${deckName}`, '');
    for (const group of groupedMain) {
      lines.push(`// ${group.type}`);
      for (const dc of group.cards) lines.push(`${dc.quantity} ${dc.card?.name}`);
      lines.push('');
    }
    if (filteredSide.length > 0) {
      lines.push('// Sideboard');
      for (const dc of filteredSide) lines.push(`${dc.quantity} ${dc.card?.name}`);
    }
    return lines.join('\n').trim();
  }, [deckName, groupedMain, filteredSide]);

  const handleCopy = async () => {
    await copyText(exportText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog label={t('deckModals.export.title')} size="large" onClose={onClose}>
      <header className="dialog-heading">
        <div>
          <h2>{t('deckModals.export.title')}</h2>
          <p>{deckName}</p>
        </div>
        <button className="action" onClick={onClose} aria-label={t('deckModals.colorStats.close')}>×</button>
      </header>

      <div
        style={{
          padding: '12px 18px',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          fontSize: 12,
        }}
      >
        <label
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            cursor: 'pointer',
            color: 'var(--text-dim)',
          }}
        >
          <input
            type="checkbox"
            checked={excludeBasicLands}
            onChange={(e) => setExcludeBasicLands(e.target.checked)}
          />
          {t('deckModals.export.excludeBasicLands')}
        </label>
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 10,
            color: 'var(--text-mute)',
            marginLeft: 'auto',
          }}
        >
          {t('deckModals.export.totalMain', { count: totalMain })}
          {totalSide > 0 ? ` · ${t('deckModals.export.totalSide', { count: totalSide })}` : ''}
        </span>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: 18 }}>
        {groupedMain.length === 0 && filteredSide.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: 32,
              color: 'var(--text-mute)',
              fontSize: 12,
            }}
          >
            {t('deckModals.export.empty')}
          </div>
        ) : (
          <>
            {groupedMain.map((group) => (
              <ExportGroup
                key={group.type}
                title={formatGroupLabel(group.type, t)}
                cards={group.cards}
                onExclude={toggleExclude}
              />
            ))}
            {filteredSide.length > 0 && (
              <ExportGroup
                title={t('deckModals.export.sideboard')}
                cards={filteredSide}
                onExclude={toggleExclude}
              />
            )}
          </>
        )}
      </div>

      <DialogActions onClose={onClose}>
        <button className={copied ? 'action success' : 'action primary'} onClick={handleCopy}>
          {copied ? t('deckModals.export.copied') : t('deckModals.export.copy')}
        </button>
      </DialogActions>
    </Dialog>
  );
}

function ExportGroup({
  title,
  cards,
  onExclude,
}: {
  title: string;
  cards: DeckCard[];
  onExclude: (id: string) => void;
}) {
  const { t } = useI18n();
  return (
    <div style={{ marginBottom: 14 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          marginBottom: 6,
          paddingBottom: 4,
          borderBottom: '1px solid var(--border)',
        }}
      >
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 9,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            color: 'var(--text-mute)',
          }}
        >
          {title}
        </span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-faint)' }}>
          {cards.reduce((s, c) => s + c.quantity, 0)}
        </span>
      </div>
      {cards.map((dc) => (
        <div
          key={dc.id}
          className="group"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '3px 6px',
            fontSize: 12,
          }}
        >
          <span
            style={{
              width: 22,
              textAlign: 'center',
              fontFamily: 'var(--font-mono)',
              fontSize: 11,
              color: 'var(--text-dim)',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {dc.quantity}
          </span>
          <span
            style={{ flex: 1, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}
          >
            {dc.card?.name}
          </span>
          <ManaSymbols cost={dc.card?.mana_cost || ''} size={11} />
          <button
            onClick={() => onExclude(dc.card_id)}
            className="opacity-0 group-hover:opacity-100"
            title={t('deckModals.export.exclude')}
            style={{
              width: 18,
              height: 18,
              borderRadius: 'var(--radius-sm)',
              background: 'transparent',
              border: '1px solid var(--border)',
              color: 'var(--text-mute)',
              cursor: 'pointer',
              transition: 'opacity 120ms',
              padding: 0,
            }}
          >
            <svg width="8" height="8" viewBox="0 0 8 8" fill="none" style={{ margin: 'auto' }}>
              <path
                d="M1 1l6 6M7 1l-6 6"
                stroke="currentColor"
                strokeWidth="1.3"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      ))}
    </div>
  );
}
