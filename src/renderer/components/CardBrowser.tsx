import { useMemo, useState, useCallback, useRef } from 'react';
import type { Card } from '../../shared/types';
import { useCards, useCardDetail } from '../hooks/useCards';
import { useCollectionLookup, useInDeckLookup, useCollectionActions } from '../hooks/useCollection';
import { useInfiniteScrollSentinel } from '../hooks/useInfiniteScrollSentinel';
import { useScrollTopOnChange } from '../hooks/useScrollTopOnChange';
import { useCardDisplay } from '../hooks/useCardDisplay';
import { useI18n } from '../i18n/I18nProvider';
import CardToolbar from './CardToolbar';
import CardGrid from './CardGrid';
import CardDetail from './CardDetail';
import InfiniteScrollFooter from './InfiniteScrollFooter';
import { PLAYSET_SIZE } from '../../shared/deckLimits';

interface Props {
  active: boolean;
  onCollectionChanged?: () => void;
  /** Bumped when the collection or owned decks change elsewhere in the app. */
  collectionVersion?: number;
}

export default function CardBrowser({ active, onCollectionChanged, collectionVersion = 0 }: Props) {
  const { t } = useI18n();
  const { filters, updateFilters, cards, total, loading, loadingMore, hasMore, loadMore } = useCards();
  const { card, open, showCard, close } = useCardDetail();
  const [colVersion, setColVersion] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  const display = useCardDisplay(filters.lang, updateFilters);

  const cardIds = useMemo(() => cards.map((c) => c.id), [cards]);
  const ownedQuantities = useCollectionLookup(cardIds, colVersion + collectionVersion);
  const inDecksQuantities = useInDeckLookup(cardIds, colVersion + collectionVersion);

  const refreshCol = useCallback(() => {
    setColVersion((v) => v + 1);
    onCollectionChanged?.();
  }, [onCollectionChanged]);
  const { addToCollection, updateCollectionQuantity, removeFromCollection } = useCollectionActions(refreshCol);

  const handleAddToCollection = useCallback((c: Card) => addToCollection(c.id), [addToCollection]);
  const handleAddPlayset = useCallback((c: Card) => addToCollection(c.id, PLAYSET_SIZE), [addToCollection]);

  const sentinelRef = useInfiniteScrollSentinel(scrollRef, {
    hasMore,
    loading,
    loadingMore,
    onLoadMore: loadMore,
  });
  useScrollTopOnChange(scrollRef, filters);

  return (
    <div className="page">
      <CardToolbar
        source="cardBrowser"
        active={active && !open}
        filters={filters}
        onUpdate={updateFilters}
        display={display}
        summary={<span>{t(total === 1 ? 'cardBrowser.countOne' : 'cardBrowser.countOther', { count: total.toLocaleString() })}</span>}
      />
      <div ref={scrollRef} className="browser-results">
        <CardGrid
          cardSize={display.cardSize}
          cards={cards}
          loading={loading}
          onCardClick={showCard}
          ownedQuantities={ownedQuantities}
          inDecksQuantities={inDecksQuantities}
          onAddPlayset={handleAddPlayset}
          playsetTarget="collection"
          view={display.view}
        />
        <div ref={sentinelRef} style={{ height: 1 }} />
        <InfiniteScrollFooter
          loadingMore={loadingMore}
          hasMore={hasMore}
          loadedCount={cards.length}
          total={total}
        />
      </div>

      {open && card && (
        <CardDetail
          card={card}
          onClose={close}
          collectionQuantity={ownedQuantities[card.id] ?? 0}
          inDecksQuantity={inDecksQuantities[card.id] ?? 0}
          onAddToCollection={handleAddToCollection}
          onUpdateCollectionQuantity={updateCollectionQuantity}
          onRemoveFromCollection={removeFromCollection}
        />
      )}
    </div>
  );
}
