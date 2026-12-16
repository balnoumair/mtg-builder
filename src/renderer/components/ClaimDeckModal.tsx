import { displayCardName } from '../../shared/cardDisplay';
import Dialog, { DialogActions } from './Dialog';
import { useMemo, useState } from 'react';
import type { DeckCard } from '../../shared/types';
import { useI18n } from '../i18n/I18nProvider';
import ManaSymbols from './ManaSymbols';

interface Props {
  deckName: string;
  deckCards: DeckCard[];
  ownedQuantities: Record<string, number>;
  onConfirm: () => void;
  onClose: () => void;
}

export default function ClaimDeckModal({ deckName, deckCards, ownedQuantities, onConfirm, onClose }: Props) {
  const { t } = useI18n();
  const [confirming, setConfirming] = useState(false);

  const aggregated = useMemo(() => {
    const map: Record<string, { name: string; manaCost: string; deckQty: number; ownedQty: number }> = {};
    for (const dc of deckCards) {
      if (!dc.card) continue;
      if (!map[dc.card_id]) {
        map[dc.card_id] = {
          name: displayCardName(dc.card),
          manaCost: dc.card.mana_cost,
          deckQty: 0,
          ownedQty: ownedQuantities[dc.card_id] ?? 0,
        };
      }
      map[dc.card_id].deckQty += dc.quantity;
    }
    return Object.entries(map).sort(([, a], [, b]) => a.name.localeCompare(b.name));
  }, [deckCards, ownedQuantities]);

  const fromCollection = aggregated.filter(([, c]) => c.ownedQty > 0);
  const cardsMoving = fromCollection.reduce((s, [, c]) => s + Math.min(c.deckQty, c.ownedQty), 0);
  const totalDeckCards = aggregated.reduce((s, [, c]) => s + c.deckQty, 0);
  const remainingCount = totalDeckCards - cardsMoving;
  const [subtitleBefore, subtitleAfter] = t('deckModals.claim.subtitle').split('{name}');
  const [deductedBefore, deductedAfter] = t(
    cardsMoving === 1 ? 'deckModals.claim.deductedOne' : 'deckModals.claim.deductedOther',
  ).split('{count}');

  const handleConfirm = async () => {
    setConfirming(true);
    try {
      await onConfirm();
    } finally {
      setConfirming(false);
    }
  };

  return (
    <Dialog label={t('deckModals.claim.title')} onClose={onClose}>
      <header className="dialog-heading">
        <div>
          <h2>{t('deckModals.claim.title')}</h2>
          <p>
            {subtitleBefore}
            <span style={{ color: 'var(--text-dim)' }}>{deckName}</span>
            {subtitleAfter}
          </p>
        </div>
      </header>

      <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)', fontSize: 12, color: 'var(--text-dim)', lineHeight: 1.5 }}>
        {fromCollection.length > 0 ? (
          <>
            {deductedBefore}
            <span style={{ color: 'var(--accent)', fontWeight: 500 }}>{cardsMoving}</span>
            {deductedAfter}
            {cardsMoving < totalDeckCards && (
              <span style={{ color: 'var(--text-mute)' }}>
                {' '}
                {t(remainingCount === 1 ? 'deckModals.claim.remainingOne' : 'deckModals.claim.remainingOther', {
                  count: remainingCount,
                })}
              </span>
            )}
          </>
        ) : (
          <>{t('deckModals.claim.noneInCollection')}</>
        )}
      </div>

      {fromCollection.length > 0 && (
        <div style={{ flex: 1, overflowY: 'auto', padding: '12px 18px' }}>
          <div
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 9,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: 'var(--text-mute)',
              marginBottom: 8,
            }}
          >
            {t('deckModals.claim.movingFromCollection')}
          </div>
          {fromCollection.map(([cardId, c]) => {
            const moving = Math.min(c.deckQty, c.ownedQty);
            const remaining = c.ownedQty - moving;
            return (
              <div
                key={cardId}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '4px 6px',
                  fontSize: 12,
                }}
              >
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 11,
                    color: 'var(--danger)',
                    width: 28,
                    textAlign: 'right',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  −{moving}
                </span>
                <span style={{ flex: 1, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>
                  {c.name}
                </span>
                <ManaSymbols cost={c.manaCost} size={11} />
                {remaining > 0 && (
                  <span
                    title={t('deckModals.claim.willRemain', { count: remaining })}
                    style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-mute)' }}
                  >
                    {t('deckModals.claim.left', { count: remaining })}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      <DialogActions onClose={onClose}>
        <button className="action primary" onClick={handleConfirm} disabled={confirming}>
          {confirming ? t('deckModals.claim.claiming') : t('deckModals.claim.confirm')}
        </button>
      </DialogActions>
    </Dialog>
  );
}
