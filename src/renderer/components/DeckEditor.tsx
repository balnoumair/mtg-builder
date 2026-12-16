import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import type { Card, Deck, DeckCard, Tag } from '../../shared/types';
import { displayCardName, displayOracleText } from '../../shared/cardDisplay';
import { useCardDetail } from '../hooks/useCards';
import { useDeckEditorCards } from '../hooks/useDeckEditorCards';
import { useInfiniteScrollSentinel } from '../hooks/useInfiniteScrollSentinel';
import { useScrollTopOnChange } from '../hooks/useScrollTopOnChange';
import { useDeckCards } from '../hooks/useDecks';
import { useCollectionLookup, useInDeckLookup, useCollectionActions } from '../hooks/useCollection';
import { useCardDisplay } from '../hooks/useCardDisplay';
import { useI18n } from '../i18n/I18nProvider';
import { getCardTypeCategory, TYPE_ORDER, CMC_GROUP_ORDER, getCmcGroup, getManaMeta } from '../lib/mana';
import { getMaxCopies, PLAYSET_SIZE } from '../../shared/deckLimits';
import PageHeader from './PageHeader';
import CardToolbar from './CardToolbar';
import CardGrid from './CardGrid';
import { previewOnModifiedClick } from '../lib/cardClick';
import { cardHoverBar, cardHoverButton as hoverBtn, cardRowButton as miniBtn } from '../lib/cardControls';
import CardImage from './CardImage';
import CardDetail from './CardDetail';
import DeckStats from './DeckStats';
import CardListRow from './CardListRow';
import ViewToggle from './ViewToggle';
import ExportDeckModal from './ExportDeckModal';
import ClaimDeckModal from './ClaimDeckModal';
import DeckChangesModal, { type PendingChangeEntry } from './DeckChangesModal';
import SplitPane, { type PaneLayout } from './SplitPane';
import DeckTagPicker from './DeckTagPicker';
import InfiniteScrollFooter from './InfiniteScrollFooter';
import CountTag from './CountTag';
import { COST_PILL, TYPE_PILL, GroupPillHeader, formatGroupLabel, type PillStyle } from './PillLabel';

const REMOVED_PILL: PillStyle = {
  color: '#d98a8a',
  border: 'rgba(217, 138, 138, 0.35)',
  background: 'rgba(217, 138, 138, 0.1)',
};

interface Props {
  deckId: number;
  decks: Deck[];
  active?: boolean;
  switcherOpen?: boolean;
  onUpdateDeck: (id: number, updates: Partial<Deck>) => void | Promise<void>;
  onRenameDeck: (id: number, name: string) => void | Promise<void>;
  onDeleteDeck: (id: number) => void | Promise<void>;
  onDeckCardsChanged: () => void;
  onCollectionChanged: () => void;
  collectionVersion: number;
  tags: Tag[];
  onSetDeckTags: (deckId: number, tagIds: number[]) => Promise<void>;
  onCreateTag: (name: string) => Promise<Tag>;
}

export default function DeckEditor({
  deckId,
  decks,
  active = true,
  switcherOpen,
  onUpdateDeck,
  onRenameDeck,
  onDeleteDeck,
  onDeckCardsChanged,
  onCollectionChanged,
  collectionVersion,
  tags,
  onSetDeckTags,
  onCreateTag,
}: Props) {
  const { t } = useI18n();
  const deck = decks.find((d) => d.id === deckId);
  const { filters, updateFilters, cards: searchCards, total: searchTotal, loading, loadingMore, hasMore, loadMore } =
    useDeckEditorCards(deckId, { enabled: active, deck });
  const display = useCardDisplay(filters.lang, updateFilters);
  const {
    cards: deckCards,
    addCard,
    updateQuantity,
    removeCard,
    setIgnoreLimit,
    setIgnoreColors,
    confirmChanges,
    discardChanges,
    refresh: refreshDeckCards,
  } = useDeckCards(deckId, display.language);
  const { card: detailCard, open: detailOpen, showCard, close: closeDetail } = useCardDetail();

  const [layout, setLayout] = useState<PaneLayout>('right');
  const [activeBoard, setActiveBoard] = useState<'main' | 'sideboard'>('main');
  const [deckView, setDeckView] = useState<'list' | 'visual'>('visual');
  const [deckGroupBy, setDeckGroupBy] = useState<'type' | 'cost'>('cost');
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [showExport, setShowExport] = useState(false);
  const [showClaim, setShowClaim] = useState(false);
  const [showChanges, setShowChanges] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState('');
  const [notesOpen, setNotesOpen] = useState(false);
  const [notes, setNotes] = useState('');
  const [notesStatus, setNotesStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const notesSeededForRef = useRef<number | null>(null);
  const notesSaveTimerRef = useRef<ReturnType<typeof setTimeout>>();
  const notesValueRef = useRef('');

  useEffect(() => {
    setLayout('right');
  }, [deckId, active]);

  useEffect(() => {
    setRenaming(false);
    setNotesOpen(false);
    setNotesStatus('idle');
  }, [deckId]);

  // Notes live in deck.description; seed once per deck, including when the
  // deck list finishes loading after mount.
  useEffect(() => {
    if (deck && notesSeededForRef.current !== deckId) {
      setNotes(deck.description ?? '');
      notesValueRef.current = deck.description ?? '';
      notesSeededForRef.current = deckId;
    }
  }, [deck, deckId]);

  const handleNotesChange = useCallback(
    (value: string) => {
      setNotes(value);
      notesValueRef.current = value;
      setNotesStatus('saving');
      if (notesSaveTimerRef.current) clearTimeout(notesSaveTimerRef.current);
      notesSaveTimerRef.current = setTimeout(async () => {
        notesSaveTimerRef.current = undefined;
        await onUpdateDeck(deckId, { description: value });
        setNotesStatus('saved');
      }, 600);
    },
    [deckId, onUpdateDeck],
  );

  // Flush a pending notes save when switching decks or unmounting.
  useEffect(() => {
    return () => {
      if (notesSaveTimerRef.current) {
        clearTimeout(notesSaveTimerRef.current);
        notesSaveTimerRef.current = undefined;
        void onUpdateDeck(deckId, { description: notesValueRef.current });
      }
    };
  }, [deckId, onUpdateDeck]);

  const searchScrollRef = useRef<HTMLDivElement>(null);

  const searchCardIds = useMemo(() => searchCards.map((c) => c.id), [searchCards]);
  const searchOwnedQtys = useCollectionLookup(searchCardIds, collectionVersion);
  const searchInDecksQtys = useInDeckLookup(searchCardIds, collectionVersion);

  const deckCardIds = useMemo(() => deckCards.map((c) => c.card_id), [deckCards]);
  const deckOwnedQtys = useCollectionLookup(deckCardIds, collectionVersion);

  const { addToCollection, updateCollectionQuantity, removeFromCollection } = useCollectionActions(onCollectionChanged);

  // Confirmed copies of this deck, counted in the in-decks lookup when the
  // deck is owned; search results leave them out of "in other decks".
  const confirmedDeckQtys = useMemo(() => {
    const qtys: Record<string, number> = {};
    if (!deck?.owned) return qtys;
    for (const dc of deckCards) {
      qtys[dc.card_id] = (qtys[dc.card_id] ?? 0) + (dc.owned_quantity ?? 0);
    }
    return qtys;
  }, [deckCards, deck?.owned]);

  // Copies added to this owned deck since its last confirm, per card.
  const searchNewQtys = useMemo(() => {
    const qtys: Record<string, number> = {};
    if (!deck?.owned) return qtys;
    for (const dc of deckCards) {
      const added = dc.quantity - (dc.owned_quantity ?? 0);
      if (added > 0) qtys[dc.card_id] = (qtys[dc.card_id] ?? 0) + added;
    }
    return qtys;
  }, [deckCards, deck?.owned]);

  const searchDeckQtys = useMemo(() => {
    const qtys: Record<string, number> = {};
    for (const dc of deckCards) {
      qtys[dc.card_id] = (qtys[dc.card_id] ?? 0) + dc.quantity;
    }
    return qtys;
  }, [deckCards]);

  const handleSearchCardAdd = useCallback(
    async (c: Card) => {
      setSelectedCardId(c.id);
      await addCard(c.id, activeBoard);
      onDeckCardsChanged();
    },
    [addCard, activeBoard, onDeckCardsChanged],
  );

  const handleAddPlayset = useCallback(
    async (c: Card) => {
      setSelectedCardId(c.id);
      await addCard(c.id, activeBoard, PLAYSET_SIZE);
      onDeckCardsChanged();
    },
    [addCard, activeBoard, onDeckCardsChanged],
  );

  const handleSearchCardClick = useCallback(
    (c: Card) => {
      setSelectedCardId(c.id);
      showCard(c);
    },
    [showCard],
  );

  const handleAddToCollection = useCallback((c: Card) => addToCollection(c.id), [addToCollection]);

  const handleAddCard = async (card: Card) => {
    await addCard(card.id, activeBoard);
    onDeckCardsChanged();
  };

  const handleQuantityChange = async (cardId: string, board: string, delta: number) => {
    const dc = deckCards.find((c) => c.card_id === cardId && c.board === board);
    if (!dc) return;
    const newQty = dc.quantity + delta;
    if (newQty <= 0) await removeCard(cardId, board);
    else await updateQuantity(cardId, board, newQty);
    onDeckCardsChanged();
  };

  const handleRestore = async (dc: DeckCard) => {
    await updateQuantity(dc.card_id, dc.board, dc.owned_quantity ?? 0);
    onDeckCardsChanged();
  };

  const handleRemoveAll = async (dc: DeckCard) => {
    await removeCard(dc.card_id, dc.board);
    onDeckCardsChanged();
  };

  const handleClaimDeck = async () => {
    await window.electronAPI.claimDeckFromCollection(deckId);
    await refreshDeckCards();
    await onUpdateDeck(deckId, { owned: true });
    onCollectionChanged();
    setShowClaim(false);
  };

  const startRename = () => {
    setRenameValue(deck?.name ?? '');
    setRenaming(true);
  };

  const commitRename = async () => {
    const trimmed = renameValue.trim();
    if (trimmed && trimmed !== deck?.name) {
      await onRenameDeck(deckId, trimmed);
    }
    setRenaming(false);
  };

  const handleDeleteDeck = async () => {
    if (!deck || !confirm(t('deckEditor.deleteConfirm', { name: deck.name }))) return;
    await onDeleteDeck(deckId);
  };

  const isOwned = !!deck?.owned;

  // Copies per card name across both boards, for enforcing the copy limit in the UI.
  const nameTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    for (const dc of deckCards) {
      if (!dc.card) continue;
      totals[dc.card.name] = (totals[dc.card.name] ?? 0) + dc.quantity;
    }
    return totals;
  }, [deckCards]);

  // Card names the user exempted from the copy limit in this deck.
  const unlimitedNames = useMemo(() => {
    const names = new Set<string>();
    for (const dc of deckCards) {
      if (dc.ignore_copy_limit && dc.card) names.add(dc.card.name);
    }
    return names;
  }, [deckCards]);

  // Card names the user excluded from this deck's color identity.
  const colorIgnoredNames = useMemo(() => {
    const names = new Set<string>();
    for (const dc of deckCards) {
      if (dc.ignore_color_identity && dc.card) names.add(dc.card.name);
    }
    return names;
  }, [deckCards]);

  const canAddMore = useCallback(
    (card: Card | undefined) => {
      if (!card) return false;
      if (unlimitedNames.has(card.name)) return true;
      const max = getMaxCopies(card);
      return max === null || (nameTotals[card.name] ?? 0) < max;
    },
    [nameTotals, unlimitedNames],
  );

  const handleToggleIgnoreLimit = useCallback(
    async (dc: DeckCard) => {
      await setIgnoreLimit(dc.card_id, !dc.ignore_copy_limit);
    },
    [setIgnoreLimit],
  );

  // Only main-board cards with colors feed the deck's color identity.
  const canIgnoreColors = (dc: DeckCard) => dc.board === 'main' && !!dc.card?.color_identity?.length;

  const handleToggleIgnoreColors = useCallback(
    async (dc: DeckCard) => {
      if (!dc.card) return;
      await setIgnoreColors(dc.card_id, !colorIgnoredNames.has(dc.card.name));
      onDeckCardsChanged();
    },
    [setIgnoreColors, colorIgnoredNames, onDeckCardsChanged],
  );

  // Pending edits on an owned deck: quantities that differ from the confirmed baseline.
  const pending = useMemo(() => {
    if (!isOwned) return { additions: [] as PendingChangeEntry[], removals: [] as PendingChangeEntry[] };
    const additions: Record<string, PendingChangeEntry> = {};
    const removals: Record<string, PendingChangeEntry> = {};
    for (const dc of deckCards) {
      if (!dc.card) continue;
      const baseline = dc.owned_quantity ?? 0;
      const delta = dc.quantity - baseline;
      if (delta === 0) continue;
      const bucket = delta > 0 ? additions : removals;
      if (!bucket[dc.card_id]) {
        bucket[dc.card_id] = {
          cardId: dc.card_id,
          name: displayCardName(dc.card),
          manaCost: dc.card.mana_cost,
          count: 0,
          collectionQty: deckOwnedQtys[dc.card_id] ?? 0,
        };
      }
      bucket[dc.card_id].count += Math.abs(delta);
    }
    const byName = (a: PendingChangeEntry, b: PendingChangeEntry) => a.name.localeCompare(b.name);
    return {
      additions: Object.values(additions).sort(byName),
      removals: Object.values(removals).sort(byName),
    };
  }, [deckCards, isOwned, deckOwnedQtys]);

  const addedCount = pending.additions.reduce((s, e) => s + e.count, 0);
  const removedCount = pending.removals.reduce((s, e) => s + e.count, 0);
  const hasPending = addedCount > 0 || removedCount > 0;

  const handleConfirmChanges = async () => {
    await confirmChanges();
    onDeckCardsChanged();
    onCollectionChanged();
    setShowChanges(false);
  };

  const handleDiscardChanges = async () => {
    await discardChanges();
    onDeckCardsChanged();
  };

  const boardCards = useMemo(
    () => deckCards.filter((c) => c.board === activeBoard && c.quantity > 0),
    [deckCards, activeBoard],
  );

  // Pending removals on the active board, shown in a separate "Removed" section.
  const removedRows = useMemo(
    () =>
      isOwned
        ? deckCards.filter((c) => c.board === activeBoard && c.quantity < (c.owned_quantity ?? 0))
        : [],
    [deckCards, activeBoard, isOwned],
  );

  const groupedCards = useMemo(() => {
    const groups: Record<string, DeckCard[]> = {};
    for (const dc of boardCards) {
      if (!dc.card) continue;
      const key =
        deckGroupBy === 'cost'
          ? getCmcGroup(dc.card.cmc, dc.card.type_line)
          : getCardTypeCategory(dc.card.type_line);
      if (!groups[key]) groups[key] = [];
      groups[key].push(dc);
    }
    for (const k of Object.keys(groups)) {
      groups[k].sort(
        (a, b) =>
          (a.card?.cmc ?? 0) - (b.card?.cmc ?? 0) ||
          (a.card?.name || '').localeCompare(b.card?.name || ''),
      );
    }
    const order = deckGroupBy === 'cost' ? CMC_GROUP_ORDER : TYPE_ORDER;
    return order
      .filter((t) => groups[t]?.length)
      .map((t) => ({
        key: t,
        cards: groups[t],
        count: groups[t].reduce((s, c) => s + c.quantity, 0),
      }));
  }, [boardCards, deckGroupBy]);

  const searchSentinelRef = useInfiniteScrollSentinel(searchScrollRef, {
    hasMore,
    loading,
    loadingMore,
    onLoadMore: loadMore,
  });
  useScrollTopOnChange(searchScrollRef, filters);

  const mainCount = deckCards.filter((c) => c.board === 'main').reduce((s, c) => s + c.quantity, 0);
  const sideCount = deckCards.filter((c) => c.board === 'sideboard').reduce((s, c) => s + c.quantity, 0);

  return (
    <div className="page deck-editor">
      <PageHeader
        title={renaming ? (
          <input
            className="deck-name-input"
            autoFocus
            aria-label={t('deckEditor.rename')}
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
              if (e.key === 'Escape') setRenaming(false);
            }}
            onBlur={() => void commitRename()}
          />
        ) : <span title={deck?.name}>{deck?.name || t('views.deck')}</span>}
        summary={deck?.format && <span>{deck.format}</span>}
        actions={
          <>
            <div className="deck-layout">
              <ViewToggle
                label={t('deckEditor.layout')}
                value={layout}
                onChange={setLayout}
                options={[
                  { value: 'left', label: t('deckEditor.cardFinder'), icon: 'search' },
                  { value: 'split', label: t('deckEditor.splitView'), icon: 'split' },
                  { value: 'right', label: t('deckEditor.deckOnly'), icon: 'stack' },
                ]}
              />
            </div>
            <div className="page-actions">
              <button className="action" onClick={() => setShowExport(true)}>{t('deckEditor.export')}</button>
              {!renaming && <button className="action" onClick={startRename}>{t('deckEditor.rename')}</button>}
              <button className="action danger" onClick={() => void handleDeleteDeck()}>{t('deckEditor.delete')}</button>
              {!deck?.owned && (
                <button className="action primary" onClick={() => setShowClaim(true)}>{t('deckEditor.claim')}</button>
              )}
            </div>
          </>
        }
      />
      <SplitPane
        storageKey="deck-editor-split"
        defaultRightWidth={360}
        minLeft={300}
        minRight={260}
        layout={layout}
        left={
          <div className="page deck-finder">
            <CardToolbar
              source="deckEditor"
              active={active && !switcherOpen && !detailOpen && !showExport && !showClaim && !showChanges}
              filters={filters}
              onUpdate={updateFilters}
              display={display}
              summary={<span>{searchTotal.toLocaleString()}</span>}
            />
            <div ref={searchScrollRef} className="browser-results">
              <CardGrid
                cards={searchCards}
                loading={loading}
                view={display.view}
                cardSize={display.cardSize}
                selectedId={selectedCardId}
                deckQuantities={searchDeckQtys}
                ownedQuantities={searchOwnedQtys}
                inDecksQuantities={searchInDecksQtys}
                currentDeckQuantities={confirmedDeckQtys}
                newQuantities={searchNewQtys}
                onCardClick={handleSearchCardAdd}
                onViewCard={handleSearchCardClick}
                onAddPlayset={handleAddPlayset}
                unlimitedNames={unlimitedNames}
              />
              <div ref={searchSentinelRef} style={{ height: 1 }} />
              <InfiniteScrollFooter
                loadingMore={loadingMore}
                hasMore={hasMore}
                loadedCount={searchCards.length}
                total={searchTotal}
              />
            </div>
          </div>
        }
        right={
          <div className="deck-panel">
            <div className="deck-controls">
              <div className="board-tabs">
                {
                  [
                    { k: 'main' as const, l: t('deckEditor.tabMain'), n: mainCount as number | null },
                    { k: 'sideboard' as const, l: t('deckEditor.tabSideboard'), n: sideCount as number | null },
                    ...(deck?.owned ? [{ k: 'notes' as const, l: t('deckEditor.tabNotes'), n: null }] : []),
                  ].map((tab) => {
                    const active = notesOpen ? tab.k === 'notes' : activeBoard === tab.k;
                    return (
                      <button
                        key={tab.k}
                        onClick={() => {
                          if (tab.k === 'notes') {
                            setNotesOpen(true);
                          } else {
                            setActiveBoard(tab.k);
                            setNotesOpen(false);
                          }
                        }}
                        aria-pressed={active}
                      >
                        {tab.l}
                        {tab.n !== null ? (
                          <span
                            style={{
                              fontFamily: 'var(--font-mono)',
                              fontSize: 11,
                              color: active ? 'var(--text-dim)' : 'var(--text-faint)',
                            }}
                          >
                            {tab.n}
                          </span>
                        ) : (
                          notes.trim() !== '' && (
                            <span
                              title={t('deckEditor.hasNotes')}
                              style={{
                                width: 4,
                                height: 4,
                                borderRadius: '50%',
                                alignSelf: 'center',
                                background: active ? 'var(--text-dim)' : 'var(--text-faint)',
                              }}
                            />
                          )
                        )}
                      </button>
                    );
                  })
                }
              </div>

              {!notesOpen && (
                <div className="deck-views">
                  <ViewToggle
                    value={deckView}
                    onChange={setDeckView}
                    options={[
                      { value: 'list', label: t('deckEditor.viewList') },
                      { value: 'visual', label: t('deckEditor.viewVisual') },
                    ]}
                  />
                  <ViewToggle
                    value={deckGroupBy}
                    onChange={setDeckGroupBy}
                    options={[
                      { value: 'type', label: t('deckEditor.groupByType') },
                      { value: 'cost', label: t('deckEditor.groupByCost') },
                    ]}
                  />
                </div>
              )}

              <div style={{ marginBottom: 10 }}>
                <DeckTagPicker
                  tags={tags}
                  deckTags={deck?.tags ?? []}
                  onChange={(tagIds) => void onSetDeckTags(deckId, tagIds)}
                  onCreate={onCreateTag}
                />
              </div>

              {!notesOpen && <DeckStats cards={deckCards} board={activeBoard} />}

              {hasPending && (
                <div className="deck-pending">
                  <span>
                    {[
                      addedCount > 0 ? t('deckEditor.pendingAdded', { count: addedCount }) : null,
                      removedCount > 0 ? t('deckEditor.pendingRemoved', { count: removedCount }) : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}{' '}
                    <span style={{ color: 'var(--text-mute)' }}>{t('deckEditor.unconfirmed')}</span>
                  </span>
                  <div className="page-actions">
                    <button onClick={handleDiscardChanges} className="action" title={t('deckEditor.discardTitle')}>
                      {t('deckEditor.discard')}
                    </button>
                    <button onClick={() => setShowChanges(true)} className="action primary">
                      {t('deckEditor.confirm')}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {notesOpen && (
              <div
                style={{
                  flex: 1,
                  minHeight: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  padding: 'var(--pad-tight) var(--pad) var(--pad)',
                }}
              >
                <textarea
                  value={notes}
                  onChange={(e) => handleNotesChange(e.target.value)}
                  placeholder={t('deckEditor.notesPlaceholder')}
                  spellCheck={false}
                  style={{
                    flex: 1,
                    width: '100%',
                    resize: 'none',
                    background: 'transparent',
                    border: 'none',
                    outline: 'none',
                    padding: 0,
                    color: 'var(--text)',
                    fontFamily: 'var(--font-ui)',
                    fontSize: 13,
                    lineHeight: 1.65,
                  }}
                />
                <div
                  style={{
                    height: 16,
                    display: 'flex',
                    justifyContent: 'flex-end',
                    alignItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <span
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: 9,
                      textTransform: 'uppercase',
                      letterSpacing: '0.08em',
                      color: 'var(--text-faint)',
                    }}
                  >
                    {notesStatus === 'saving'
                      ? t('deckEditor.notesSaving')
                      : notesStatus === 'saved'
                        ? t('deckEditor.notesSaved')
                        : ''}
                  </span>
                </div>
              </div>
            )}
            <div
              style={{
                flex: 1,
                minHeight: 0,
                minWidth: 0,
                width: '100%',
                overflowY: 'auto',
                display: notesOpen ? 'none' : 'block',
                padding: deckView === 'visual' ? 'var(--pad-tight) var(--pad) var(--pad)' : '6px 0 12px',
              }}
            >
              {groupedCards.length === 0 && removedRows.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '32px 16px' }}>
                  <p style={{ color: 'var(--text-dim)', fontSize: 13, margin: 0 }}>{t('deckEditor.emptyTitle')}</p>
                  <p style={{ color: 'var(--text-mute)', fontSize: 11, marginTop: 6 }}>
                    {t('deckEditor.emptyHint')}
                  </p>
                </div>
              ) : (
                <>
                {groupedCards.map(({ key, cards, count }) => (
                  <div key={key} style={{ marginTop: 8 }}>
                    <div style={{ padding: deckView === 'visual' ? '4px 0 8px' : '4px var(--pad)' }}>
                      <GroupPillHeader
                        label={formatGroupLabel(key, t)}
                        style={deckGroupBy === 'cost' ? COST_PILL : TYPE_PILL}
                        count={count}
                      />
                    </div>
                    {deckView === 'visual' ? (
                      <div
                        style={{
                          display: 'grid',
                          width: '100%',
                          gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 230px), 1fr))',
                          gap: 14,
                        }}
                      >
                        {cards.map((dc) => (
                          <DeckCardTile
                            key={dc.id}
                            deckCard={dc}
                            selected={selectedCardId === dc.card_id}
                            newCount={isOwned ? dc.quantity - (dc.owned_quantity ?? 0) : 0}
                            canAdd={canAddMore(dc.card)}
                            onClick={() => {
                              if (!dc.card) return;
                              setSelectedCardId(dc.card_id);
                              showCard(dc.card);
                            }}
                            onAdd={() => handleQuantityChange(dc.card_id, dc.board, 1)}
                            onRemove={() => handleQuantityChange(dc.card_id, dc.board, -1)}
                            onRemoveAll={() => handleRemoveAll(dc)}
                            onToggleLimit={
                              dc.card && getMaxCopies(dc.card) !== null
                                ? () => handleToggleIgnoreLimit(dc)
                                : undefined
                            }
                            colorsIgnored={!!dc.card && colorIgnoredNames.has(dc.card.name)}
                            onToggleColors={canIgnoreColors(dc) ? () => handleToggleIgnoreColors(dc) : undefined}
                          />
                        ))}
                      </div>
                    ) : (
                      cards.map((dc) => {
                        const sel = selectedCardId === dc.card_id;
                        const owned = deckOwnedQtys[dc.card_id] ?? 0;
                        const need = dc.quantity - owned;
                        const newCount = isOwned ? dc.quantity - (dc.owned_quantity ?? 0) : 0;
                        const canAdd = canAddMore(dc.card);
                        return (
                          <CardListRow
                            key={dc.id}
                            card={dc.card}
                            selected={sel}
                            onCardClick={handleSearchCardClick}
                            onViewCard={handleSearchCardClick}
                            nameSuffix={
                              <>
                                {dc.ignore_copy_limit && (
                                  <span className="deck-exception" title={t('deckEditor.copyLimitIgnored')}>∞</span>
                                )}
                                {dc.card && colorIgnoredNames.has(dc.card.name) && (
                                  <span className="deck-exception" title={t('deckEditor.colorsIgnored')}>⊘</span>
                                )}
                              </>
                            }
                            counts={
                              <span className="card-counts">
                                {dc.quantity - Math.max(0, newCount) > 0 && (
                                  <CountTag kind="inDeck" count={dc.quantity - Math.max(0, newCount)} compact />
                                )}
                                {newCount > 0 && (
                                  <CountTag
                                    kind="new"
                                    count={newCount}
                                    compact
                                    title={t('deckEditor.newSinceConfirm', { count: newCount })}
                                  />
                                )}
                                {owned > 0 && need > 0 && (
                                  <CountTag
                                    kind="need"
                                    count={need}
                                    compact
                                    title={t('deckEditor.ownNeedMore', { owned, need })}
                                  />
                                )}
                                {owned > 0 && need <= 0 && (
                                  <span className="deck-owned-dot" title={t('deckEditor.ownedCount', { count: owned })} />
                                )}
                              </span>
                            }
                          >
                            <div className="deck-row-actions">
                              {dc.card && getMaxCopies(dc.card) !== null && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleToggleIgnoreLimit(dc);
                                  }}
                                  style={
                                    dc.ignore_copy_limit
                                      ? {
                                          ...miniBtn,
                                          background: 'var(--accent-soft)',
                                          border: '1px solid var(--accent-line)',
                                          color: 'var(--accent)',
                                        }
                                      : miniBtn
                                  }
                                  title={
                                    dc.ignore_copy_limit
                                      ? t('deckEditor.enforceCopyLimit')
                                      : t('deckEditor.ignoreCopyLimit')
                                  }
                                >
                                  ∞
                                </button>
                              )}
                              {canIgnoreColors(dc) && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleToggleIgnoreColors(dc);
                                  }}
                                  style={
                                    colorIgnoredNames.has(dc.card!.name)
                                      ? {
                                          ...miniBtn,
                                          background: 'var(--accent-soft)',
                                          border: '1px solid var(--accent-line)',
                                          color: 'var(--accent)',
                                        }
                                      : miniBtn
                                  }
                                  title={
                                    colorIgnoredNames.has(dc.card!.name)
                                      ? t('deckEditor.countColors')
                                      : t('deckEditor.ignoreColors')
                                  }
                                >
                                  ⊘
                                </button>
                              )}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleQuantityChange(dc.card_id, dc.board, -1);
                                }}
                                style={miniBtn}
                                title={t('deckEditor.removeOne')}
                              >
                                −
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (canAdd) handleQuantityChange(dc.card_id, dc.board, 1);
                                }}
                                disabled={!canAdd}
                                style={{ ...miniBtn, opacity: canAdd ? 1 : 0.35, cursor: canAdd ? 'pointer' : 'default' }}
                                title={canAdd ? t('deckEditor.addOne') : t('deckEditor.copyLimitReached')}
                              >
                                +
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRemoveAll(dc);
                                }}
                                style={{ ...miniBtn, color: 'var(--danger)' }}
                                title={t(dc.quantity === 1 ? 'deckEditor.removeAllOne' : 'deckEditor.removeAllOther', { count: dc.quantity })}
                              >
                                ✕
                              </button>
                            </div>
                          </CardListRow>
                        );
                      })
                    )}
                  </div>
                ))}
                {removedRows.length > 0 && (
                  <div style={{ marginTop: 14 }}>
                    <div style={{ padding: deckView === 'visual' ? '4px 0 8px' : '4px var(--pad)' }}>
                      <GroupPillHeader
                        label={t('deckEditor.removedGroup')}
                        style={REMOVED_PILL}
                        count={removedRows.reduce((s, dc) => s + ((dc.owned_quantity ?? 0) - dc.quantity), 0)}
                      />
                    </div>
                    {removedRows.map((dc) => {
                      const removedQty = (dc.owned_quantity ?? 0) - dc.quantity;
                      return (
                        <CardListRow
                          key={dc.id}
                          card={dc.card}
                          removed
                          onCardClick={handleSearchCardClick}
                          onViewCard={handleSearchCardClick}
                          counts={<span className="card-counts removed-count">−{removedQty}</span>}
                        >
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRestore(dc);
                            }}
                            className="deck-row-actions"
                            style={{ ...miniBtn, padding: '0 6px', width: 'auto' }}
                            title={t('deckEditor.restoreTitle')}
                          >
                            {t('deckEditor.restore')}
                          </button>
                        </CardListRow>
                      );
                    })}
                  </div>
                )}
                </>
              )}
            </div>
          </div>
        }
      />

      {detailOpen && detailCard && (
        <CardDetail
          card={detailCard}
          onClose={closeDetail}
          onAddToDeck={handleAddCard}
          collectionQuantity={searchOwnedQtys[detailCard.id] ?? deckOwnedQtys[detailCard.id] ?? 0}
          onAddToCollection={handleAddToCollection}
          onUpdateCollectionQuantity={updateCollectionQuantity}
          onRemoveFromCollection={removeFromCollection}
        />
      )}

      {showExport && (
        <ExportDeckModal
          deckName={deck?.name || t('deckEditor.untitledDeck')}
          deckCards={deckCards.filter((c) => c.quantity > 0)}
          onClose={() => setShowExport(false)}
        />
      )}

      {showClaim && (
        <ClaimDeckModal
          deckName={deck?.name || t('deckEditor.untitledDeck')}
          deckCards={deckCards}
          ownedQuantities={deckOwnedQtys}
          onConfirm={handleClaimDeck}
          onClose={() => setShowClaim(false)}
        />
      )}

      {showChanges && (
        <DeckChangesModal
          deckName={deck?.name || t('deckEditor.untitledDeck')}
          additions={pending.additions}
          removals={pending.removals}
          onConfirm={handleConfirmChanges}
          onClose={() => setShowChanges(false)}
        />
      )}
    </div>
  );
}

interface TileProps {
  deckCard: DeckCard;
  selected: boolean;
  newCount: number;
  canAdd: boolean;
  onClick: () => void;
  onAdd: () => void;
  onRemove: () => void;
  onRemoveAll: () => void;
  onToggleLimit?: () => void;
  colorsIgnored: boolean;
  onToggleColors?: () => void;
}

function DeckCardTile({ deckCard, selected, newCount, canAdd, onClick, onAdd, onRemove, onRemoveAll, onToggleLimit, colorsIgnored, onToggleColors }: TileProps) {
  const { t } = useI18n();
  const [hover, setHover] = useState(false);
  const card = deckCard.card;
  if (!card) return null;
  const tint = card.color_identity?.[0] ? getManaMeta(card.color_identity[0]) : null;
  // In deck and new are separate piles: new copies aren't counted again as in deck.
  const confirmed = deckCard.quantity - Math.max(0, newCount);
  const markers = `${deckCard.ignore_copy_limit ? ' ∞' : ''}${colorsIgnored ? ' ⊘' : ''}` || undefined;

  return (
    <div
      onClickCapture={(e) => previewOnModifiedClick(e, onClick)}
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        position: 'relative',
        borderRadius: 'var(--radius-tile)',
        overflow: 'hidden',
        background: 'var(--bg-row)',
        border: `1px solid ${selected ? 'var(--accent-line)' : 'var(--border)'}`,
        cursor: 'pointer',
        aspectRatio: '488 / 680',
      }}
    >
      {card.image_uri_normal ? (
        <CardImage src={card.image_uri_normal} alt={displayCardName(card)} />
      ) : (
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            background: tint
              ? `linear-gradient(160deg, ${tint.hex}22, ${tint.hex}08 60%, transparent)`
              : 'var(--bg-input)',
            backgroundImage: `repeating-linear-gradient(135deg, rgba(255,255,255,0.025) 0 6px, transparent 6px 14px)`,
          }}
        >
          <div
            style={{
              padding: '5px 7px',
              fontSize: 10,
              fontWeight: 600,
              color: 'var(--text)',
              background: 'rgba(0,0,0,0.25)',
              borderBottom: '1px solid var(--border)',
              overflow: 'hidden',
              whiteSpace: 'nowrap',
              textOverflow: 'ellipsis',
            }}
          >
            {displayCardName(card)}
          </div>
          <div style={{ flex: 1 }} />
          <div
            style={{
              padding: '5px 7px',
              borderTop: '1px solid var(--border)',
              background: 'var(--bg-panel)',
              fontSize: 9.5,
              lineHeight: 1.32,
              color: 'var(--text-dim)',
              display: '-webkit-box',
              WebkitBoxOrient: 'vertical',
              WebkitLineClamp: 4,
              overflow: 'hidden',
            }}
          >
            {displayOracleText(card)}
          </div>
        </div>
      )}

      {confirmed > 0 && (
        <CountTag
          kind="inDeck"
          count={confirmed}
          overlay
          compact
          suffix={markers}
          style={{ position: 'absolute', top: 5, left: 6 }}
        />
      )}

      {newCount > 0 && (
        <CountTag
          kind="new"
          count={newCount}
          overlay
          compact
          suffix={confirmed > 0 ? undefined : markers}
          title={t('deckEditor.newSinceConfirm', { count: newCount })}
          style={{ position: 'absolute', top: 5, right: 6 }}
        />
      )}

      {hover && (
        <div style={cardHoverBar}>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRemove();
            }}
            style={hoverBtn}
            title={t('deckEditor.removeOne')}
          >
            −
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              if (canAdd) onAdd();
            }}
            disabled={!canAdd}
            style={{ ...hoverBtn, opacity: canAdd ? 1 : 0.35, cursor: canAdd ? 'pointer' : 'default' }}
            title={canAdd ? t('deckEditor.addOne') : t('deckEditor.copyLimitReached')}
          >
            +
          </button>
          {onToggleLimit && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onToggleLimit();
              }}
              style={
                deckCard.ignore_copy_limit
                  ? { ...hoverBtn, border: '1px solid var(--accent-line)', color: 'var(--accent)' }
                  : hoverBtn
              }
              title={
                deckCard.ignore_copy_limit
                  ? t('deckEditor.enforceCopyLimit')
                  : t('deckEditor.ignoreCopyLimit')
              }
            >
              ∞
            </button>
          )}
          {onToggleColors && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onToggleColors();
              }}
              style={
                colorsIgnored
                  ? { ...hoverBtn, border: '1px solid var(--accent-line)', color: 'var(--accent)' }
                  : hoverBtn
              }
              title={
                colorsIgnored
                  ? t('deckEditor.countColors')
                  : t('deckEditor.ignoreColors')
              }
            >
              ⊘
            </button>
          )}
          <div style={{ flex: 1 }} />
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRemoveAll();
            }}
            style={{ ...hoverBtn, color: 'var(--danger)' }}
            title={t(deckCard.quantity === 1 ? 'deckEditor.removeAllOne' : 'deckEditor.removeAllOther', {
              count: deckCard.quantity,
            })}
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
