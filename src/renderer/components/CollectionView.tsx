import { useMemo, useCallback, useRef } from 'react';
import type { Card } from '../../shared/types';
import { useCollection, useCollectionActions } from '../hooks/useCollection';
import { useCardDetail } from '../hooks/useCards';
import { useCardDisplay } from '../hooks/useCardDisplay';
import { useScrollTopOnChange } from '../hooks/useScrollTopOnChange';
import { useI18n } from '../i18n/I18nProvider';
import CardToolbar from './CardToolbar';
import CardGrid from './CardGrid';
import CardDetail from './CardDetail';
import CountTag from './CountTag';
import { PLAYSET_SIZE } from '../../shared/deckLimits';

interface Props {
  active: boolean;
  onNavigateToBrowse: () => void;
  collectionVersion?: number;
  onCollectionChanged?: () => void;
}

export default function CollectionView({ active, onNavigateToBrowse, collectionVersion = 0, onCollectionChanged }: Props) {
  const { t } = useI18n();
  const { filters, updateFilters, setPage, result, stats, loading, refresh } = useCollection(collectionVersion);
  const { card, open, showCard, close } = useCardDetail();
  const { addToCollection, updateCollectionQuantity, removeFromCollection } = useCollectionActions(onCollectionChanged ?? refresh);
  const scrollRef = useRef<HTMLDivElement>(null);
  useScrollTopOnChange(scrollRef, filters);

  const display = useCardDisplay(filters.lang, updateFilters);

  const totalPages = Math.ceil(result.total / (filters.pageSize || 60));
  const currentPage = filters.page || 1;

  const { ownedQuantities, inDecksQuantities } = useMemo(() => {
    const owned: Record<string, number> = {};
    const inDecks: Record<string, number> = {};
    for (const cc of result.cards) {
      owned[cc.card_id] = cc.quantity;
      inDecks[cc.card_id] = cc.in_decks;
    }
    return { ownedQuantities: owned, inDecksQuantities: inDecks };
  }, [result.cards]);

  const cards = useMemo(() => result.cards.map((cc) => cc.card), [result.cards]);

  const handleAddToCollection = useCallback((c: Card) => addToCollection(c.id), [addToCollection]);
  const handleAddPlayset = useCallback((c: Card) => addToCollection(c.id, PLAYSET_SIZE), [addToCollection]);
  const detailQty = card ? ownedQuantities[card.id] ?? 0 : 0;

  const empty = !loading && result.total === 0 && stats.uniqueCards === 0;

  return (
    <div className="page">
      <CardToolbar
        source="myCards"
        active={active && !open}
        filters={filters}
        onUpdate={updateFilters}
        display={display}
        summary={
          <div className="page-summary">
            <span>{stats.uniqueCards.toLocaleString()} {t('myCards.unique')}</span>
            <CountTag
              kind="free"
              count={stats.totalCopies}
              title={t('myCards.freeTitle', { total: (stats.totalCopies + stats.inDeckCopies).toLocaleString() })}
            />
            <CountTag kind="inDecks" count={stats.inDeckCopies} />
          </div>
        }
      />
      <div ref={scrollRef} className="browser-results">
        {empty ? (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 12,
              padding: '48px 16px',
            }}
          >
            <p style={{ color: 'var(--text-dim)', fontSize: 13, margin: 0 }}>{t('myCards.emptyTitle')}</p>
            <p style={{ color: 'var(--text-mute)', fontSize: 11, margin: 0 }}>
              {t('myCards.emptyHint')}
            </p>
            <button className="action primary" onClick={onNavigateToBrowse}>
              {t('myCards.browseCatalog')}
            </button>
          </div>
        ) : (
          <>
            <CardGrid
              cardSize={display.cardSize}
              cards={cards}
              loading={loading}
              onCardClick={showCard}
              ownedQuantities={ownedQuantities}
              inDecksQuantities={inDecksQuantities}
              onAddPlayset={handleAddPlayset}
              playsetTarget="collection"
              onRemoveFromCollection={(c) => removeFromCollection(c.id)}
              view={display.view}
            />
            {totalPages > 1 && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  marginTop: 16,
                  paddingBottom: 8,
                }}
              >
                <button
                  onClick={() => setPage(currentPage - 1)}
                  disabled={currentPage <= 1}
                  className="action"
                >
                  {t('pagination.prev')}
                </button>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-mute)' }}>
                  {currentPage} / {totalPages}
                </span>
                <button
                  onClick={() => setPage(currentPage + 1)}
                  disabled={currentPage >= totalPages}
                  className="action"
                >
                  {t('pagination.next')}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {open && card && (
        <CardDetail
          card={card}
          onClose={close}
          collectionQuantity={detailQty}
          inDecksQuantity={card ? inDecksQuantities[card.id] ?? 0 : 0}
          onAddToCollection={handleAddToCollection}
          onUpdateCollectionQuantity={updateCollectionQuantity}
          onRemoveFromCollection={removeFromCollection}
        />
      )}
    </div>
  );
}
