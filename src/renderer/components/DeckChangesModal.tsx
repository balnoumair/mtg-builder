import Dialog, { DialogActions } from './Dialog';
import { useState } from 'react';
import { useI18n } from '../i18n/I18nProvider';
import ManaSymbols from './ManaSymbols';

export interface PendingChangeEntry {
  cardId: string;
  name: string;
  manaCost: string;
  count: number;
  /** Copies of this card currently in the singles collection. */
  collectionQty: number;
}

interface Props {
  deckName: string;
  additions: PendingChangeEntry[];
  removals: PendingChangeEntry[];
  onConfirm: () => void | Promise<void>;
  onClose: () => void;
}

export default function DeckChangesModal({ deckName, additions, removals, onConfirm, onClose }: Props) {
  const { t } = useI18n();
  const [confirming, setConfirming] = useState(false);

  const addedCount = additions.reduce((s, e) => s + e.count, 0);
  const removedCount = removals.reduce((s, e) => s + e.count, 0);
  const deducted = additions.reduce((s, e) => s + Math.min(e.count, e.collectionQty), 0);
  const [subtitleBefore, subtitleAfter] = t('deckModals.changes.subtitle').split('{name}');
  const [removedBefore, removedAfter] = t(
    removedCount === 1 ? 'deckModals.changes.removedOne' : 'deckModals.changes.removedOther',
  ).split('{count}');
  const [addedBefore, addedAfter] = t(
    addedCount === 1 ? 'deckModals.changes.addedOne' : 'deckModals.changes.addedOther',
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
    <Dialog label={t('deckModals.changes.title')} onClose={onClose}>
      <header className="dialog-heading">
        <div>
          <h2>{t('deckModals.changes.title')}</h2>
          <p>
            {subtitleBefore}
            <span style={{ color: 'var(--text-dim)' }}>{deckName}</span>
            {subtitleAfter}
          </p>
        </div>
      </header>

      <div
        style={{
          padding: '14px 18px',
          borderBottom: '1px solid var(--border)',
          fontSize: 12,
          color: 'var(--text-dim)',
          lineHeight: 1.5,
        }}
      >
        {removedCount > 0 && (
          <>
            {removedBefore}
            <span style={{ color: 'var(--accent)', fontWeight: 500 }}>{removedCount}</span>
            {removedAfter}{' '}
          </>
        )}
        {addedCount > 0 && (
          <>
            {addedBefore}
            <span style={{ color: 'var(--accent)', fontWeight: 500 }}>{addedCount}</span>
            {addedAfter}
            {deducted > 0 ? (
              <span style={{ color: 'var(--text-mute)' }}>
                {' '}
                {t('deckModals.changes.deducted', { count: deducted })}
              </span>
            ) : null}
            .
          </>
        )}
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '12px 18px' }}>
        {removals.length > 0 && (
          <ChangeList
            title={t('deckModals.changes.movingToCollection')}
            entries={removals}
            sign="−"
            signColor="var(--danger)"
          />
        )}
        {additions.length > 0 && (
          <ChangeList
            title={t('deckModals.changes.joiningDeck')}
            entries={additions}
            sign="+"
            signColor="var(--good)"
            noteFor={(e) =>
              e.collectionQty > 0
                ? t('deckModals.changes.fromCollection', { count: Math.min(e.count, e.collectionQty) })
                : t('deckModals.changes.notInCollection')
            }
          />
        )}
      </div>

      <DialogActions onClose={onClose}>
        <button className="action primary" onClick={handleConfirm} disabled={confirming}>
          {confirming ? t('deckModals.changes.confirming') : t('deckModals.changes.confirm')}
        </button>
      </DialogActions>
    </Dialog>
  );
}

function ChangeList({
  title,
  entries,
  sign,
  signColor,
  noteFor,
}: {
  title: string;
  entries: PendingChangeEntry[];
  sign: string;
  signColor: string;
  noteFor?: (e: PendingChangeEntry) => string;
}) {
  return (
    <div style={{ marginBottom: 12 }}>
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
        {title}
      </div>
      {entries.map((e) => (
        <div
          key={e.cardId}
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
              color: signColor,
              width: 28,
              textAlign: 'right',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {sign}
            {e.count}
          </span>
          <span style={{ flex: 1, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>
            {e.name}
          </span>
          <ManaSymbols cost={e.manaCost} size={11} />
          {noteFor && (
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-mute)' }}>
              {noteFor(e)}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
