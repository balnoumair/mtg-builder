import Dialog from './Dialog';
import { useMemo } from 'react';
import type { Deck } from '../../shared/types';
import { countDecksByColorCombo } from '../../shared/colorCombos';
import type { MessageKey } from '../../shared/i18n';
import { useI18n } from '../i18n/I18nProvider';
import { ColorIdentity } from './ManaSymbols';

const COMBO_NAME_KEYS: Record<string, MessageKey> = {
  '': 'deckModals.colorStats.combos.colorless',
  W: 'deckModals.colorStats.combos.monoWhite',
  U: 'deckModals.colorStats.combos.monoBlue',
  B: 'deckModals.colorStats.combos.monoBlack',
  R: 'deckModals.colorStats.combos.monoRed',
  G: 'deckModals.colorStats.combos.monoGreen',
  WUBRG: 'deckModals.colorStats.combos.fiveColor',
};

interface Props {
  decks: Deck[];
  /** True when list filters hide some decks, so the title can say so. */
  filtered: boolean;
  onClose: () => void;
}

export default function DeckColorStatsModal({ decks, filtered, onClose }: Props) {
  const { t } = useI18n();
  const rows = useMemo(() => countDecksByColorCombo(decks), [decks]);
  const max = Math.max(0, ...rows.map((r) => r.total));
  const one = decks.length === 1;
  const deckCountKey: MessageKey = filtered
    ? (one ? 'deckModals.colorStats.shownDeckCountOne' : 'deckModals.colorStats.shownDeckCountOther')
    : (one ? 'deckModals.colorStats.deckCountOne' : 'deckModals.colorStats.deckCountOther');

  return (
    <Dialog label={t('deckModals.colorStats.ariaLabel')} size="small" onClose={onClose}>
      <header className="dialog-heading">
        <h2>{t('deckModals.colorStats.title')}</h2>
        <span className="page-summary">{t(deckCountKey, { count: decks.length })}</span>
        <button className="action" onClick={onClose} aria-label={t('deckModals.colorStats.close')}>×</button>
      </header>

      <div style={{ overflowY: 'auto', padding: '8px 0' }}>
        {rows.length === 0 ? (
          <div style={{ padding: '18px', fontSize: 12, color: 'var(--text-mute)' }}>
            {t('deckModals.colorStats.empty')}
          </div>
        ) : (
          rows.map((row) => (
            <div
              key={row.key || 'colorless'}
              title={t('deckModals.colorStats.rowTitle', { owned: row.owned, wishlist: row.wishlist })}
              style={{
                display: 'grid',
                gridTemplateColumns: '64px 1fr 90px 28px',
                alignItems: 'center',
                gap: 10,
                padding: '5px 18px',
                fontSize: 12.5,
                opacity: row.total === 0 ? 0.4 : 1,
              }}
            >
              <span style={{ display: 'inline-flex' }}>
                {row.colors.length > 0 ? (
                  <ColorIdentity colors={row.colors} size={11} />
                ) : (
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-faint)' }}>—</span>
                )}
              </span>
              <span style={{ overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>
                {row.key in COMBO_NAME_KEYS ? t(COMBO_NAME_KEYS[row.key]) : row.name}
                {row.key && (
                  <span style={{ marginLeft: 6, fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-mute)' }}>
                    {row.key}
                  </span>
                )}
              </span>
              <span style={{ height: 6, background: 'var(--bg-input)', borderRadius: 3, overflow: 'hidden' }}>
                <span
                  style={{
                    display: 'block',
                    height: '100%',
                    width: `${max ? (row.total / max) * 100 : 0}%`,
                    background: 'var(--text-dim)',
                    borderRadius: 3,
                  }}
                />
              </span>
              <span
                style={{
                  textAlign: 'right',
                  fontFamily: 'var(--font-mono)',
                  fontSize: 12,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {row.total}
              </span>
            </div>
          ))
        )}
      </div>
    </Dialog>
  );
}
