import { beforeEach, describe, expect, it } from 'vitest';
import { createTestDb, insertTestCard } from './helpers';
import { getWants } from '../wants';
import { getCard, searchCards } from '../cards';
import {
  addToCollection, getEditionHoldings, getCollection, getCollectionQuantities, getCollectionStats, getInDeckQuantities,
  removeFromCollection, updateCollectionQuantity,
} from '../collection';
import {
  addCardToDeck, claimDeckFromCollection, confirmDeckChanges, createDeck, discardDeckChanges,
  getDeckCards, removeCardFromDeck, updateCardQuantity,
} from '../decks';
import { dedupeCardPrints } from '../../dedupe';

let db: ReturnType<typeof createTestDb>;
const bolt = { name: 'Lightning Bolt', oracle_id: 'bolt', set_code: 'aaa', type_line: 'Instant' };

beforeEach(() => {
  db = createTestDb();
  insertTestCard(db, { ...bolt, id: 'es', lang: 'es', printed_name: 'Rayo', printed_type_line: 'Instantáneo' });
  insertTestCard(db, { ...bolt, id: 'en', lang: 'en' });
  insertTestCard(db, { ...bolt, id: 'reprint', set_code: 'bbb', lang: 'en' });
});

describe('one inventory per card and edition', () => {
  it('chooses a translation or a same-set fallback before counting, filtering and paging', () => {
    const spanish = searchCards(db, { lang: 'es' });
    expect(spanish.total).toBe(2);
    expect(spanish.cards.find(c => c.set_code === 'aaa')).toMatchObject({ lang: 'es', printed_name: 'Rayo' });
    expect(spanish.cards.find(c => c.set_code === 'bbb')).toMatchObject({ lang: 'en', id: 'reprint' });
    expect(searchCards(db, { lang: 'es', query: 'Rayo' }).total).toBe(1);
    expect(searchCards(db, { lang: 'es', query: 'Lightning Bolt' }).total).toBe(2);
    expect(searchCards(db, { lang: 'fr', sets: ['aaa'] }).cards[0].lang).toBe('en');
    const page = (n: number) => searchCards(db, { lang: 'es', pageSize: 1, page: n }).cards[0];
    expect(page(1).set_code).not.toBe(page(2).set_code);
  });

  it('falls back to a single available translation even without English', () => {
    insertTestCard(db, { ...bolt, id: 'fr', set_code: 'ccc', lang: 'fr', printed_name: 'Foudre' });
    insertTestCard(db, { ...bolt, id: 'it', set_code: 'ccc', lang: 'it', printed_name: 'Fulmine' });
    addToCollection(db, 'it', 2);
    const filters = { sets: ['ccc'], lang: 'es' };
    const results = searchCards(db, filters);
    expect(results.total).toBe(1);
    expect(results.cards[0]).toMatchObject({ lang: 'fr', id: 'fr' });
    expect(getCollection(db, filters).cards[0]).toMatchObject({ quantity: 2, card: { lang: 'fr' } });
    expect(getCard(db, 'it')).toMatchObject({ lang: 'it', id: 'fr' });
    expect(getCard(db, 'fr', 'it')).toMatchObject({ lang: 'it', id: 'fr' });
  });

  it('keeps Wants flexible while showing free and committed counts by edition', () => {
    const wish = createDeck(db, { name: 'Wish' });
    addCardToDeck(db, wish.id, 'es', 'main', 4);
    addToCollection(db, 'es', 2);
    addToCollection(db, 'reprint', 2);
    const owned = createDeck(db, { name: 'Owned' });
    addCardToDeck(db, owned.id, 'reprint');
    claimDeckFromCollection(db, owned.id);
    expect(getWants(db, 'es')).toMatchObject([{
      needed: 4, owned: 3, to_buy: 1, card: { printed_name: 'Rayo', id: 'en' },
    }]);
    expect(getEditionHoldings(db, 'es')).toMatchObject([
      { set_code: 'aaa', quantity: 2, in_decks: 0 },
      { set_code: 'bbb', quantity: 1, in_decks: 1 },
    ]);
  });

  it('shares reads and edits across languages without changing another set', () => {
    addToCollection(db, 'en', 2);
    addToCollection(db, 'es');
    addToCollection(db, 'reprint', 4);
    expect(getCollectionQuantities(db, ['en', 'es', 'reprint'])).toEqual({ en: 3, es: 3, reprint: 4 });
    expect(getCollectionStats(db)).toEqual({ uniqueCards: 2, totalCopies: 7, inDeckCopies: 0 });
    const result = getCollection(db, { query: 'Rayo', lang: 'es' });
    expect(result.total).toBe(1);
    expect(result.cards[0]).toMatchObject({ quantity: 3, card: { printed_name: 'Rayo' } });
    expect(result.cards[0].card.id).toBe(result.cards[0].card_id);
    expect(getCollection(db, { lang: 'es' }).total).toBe(2);
    updateCollectionQuantity(db, 'es', 1);
    expect(getCollectionQuantities(db, ['en'])).toEqual({ en: 1 });
    removeFromCollection(db, 'es');
    expect(getCollectionQuantities(db, ['en', 'es', 'reprint'])).toEqual({ reprint: 4 });
  });

  it('shares deck rows and ownership through claiming, pending edits, discard and confirmation', () => {
    const deck = createDeck(db, { name: 'Test' });
    addToCollection(db, 'es', 3);
    addToCollection(db, 'reprint', 2);
    addCardToDeck(db, deck.id, 'en');
    addCardToDeck(db, deck.id, 'es');
    expect(getDeckCards(db, deck.id)).toHaveLength(1);
    claimDeckFromCollection(db, deck.id);
    expect(getCollectionQuantities(db, ['es', 'reprint'])).toEqual({ es: 1, reprint: 2 });
    expect(getInDeckQuantities(db, ['en', 'es', 'reprint'])).toEqual({ en: 2, es: 2 });
    const row = getDeckCards(db, deck.id, 'es')[0];
    expect(row.card).toMatchObject({ printed_name: 'Rayo', printed_type_line: 'Instantáneo', lang: 'es' });
    expect(row.card_id).toBe(searchCards(db, { lang: 'es', query: 'Rayo' }).cards[0].id);
    expect(getCollection(db, { lang: 'es', sets: ['aaa'] }).cards[0]).toMatchObject({ quantity: 1, in_decks: 2 });
    updateCardQuantity(db, deck.id, 'es', 'main', 3);
    confirmDeckChanges(db, deck.id);
    expect(getCollectionQuantities(db, ['es', 'en'])).toEqual({});
    removeCardFromDeck(db, deck.id, 'es', 'main');
    discardDeckChanges(db, deck.id);
    expect(getDeckCards(db, deck.id)[0].quantity).toBe(3);
    removeCardFromDeck(db, deck.id, 'es', 'main');
    confirmDeckChanges(db, deck.id);
    expect(getCollectionQuantities(db, ['en', 'reprint'])).toEqual({ en: 3, reprint: 2 });
  });

  it('keeps the deck limit shared across sets and languages', () => {
    const deck = createDeck(db, { name: 'Playset' });
    addCardToDeck(db, deck.id, 'en', 'main', 1);
    addCardToDeck(db, deck.id, 'es', 'main', 2);
    addCardToDeck(db, deck.id, 'reprint', 'sideboard', 3);
    const cards = getDeckCards(db, deck.id, 'es');
    expect(cards.find(row => row.board === 'main')).toMatchObject({ quantity: 3, card: { lang: 'es' } });
    expect(cards.find(row => row.board === 'sideboard')).toMatchObject({ quantity: 1, card: { lang: 'en' } });
  });

  it('combines old multilingual saves once, preserving boards, pending copies, flags and all translations', () => {
    const deck = createDeck(db, { name: 'Old save' });
    db.exec(`
      UPDATE decks SET cover_card_id = 'es' WHERE id = ${deck.id};
      INSERT INTO collection (card_id, quantity) VALUES ('en', 2), ('es', 1), ('reprint', 2);
      INSERT INTO deck_cards (deck_id, card_id, board, quantity, owned_quantity, ignore_copy_limit)
      VALUES (${deck.id}, 'en', 'main', 1, 1, 0), (${deck.id}, 'es', 'main', 2, 1, 1),
             (${deck.id}, 'es', 'sideboard', 1, NULL, 0);
    `);
    dedupeCardPrints(db);
    dedupeCardPrints(db);
    expect(getCollectionStats(db)).toMatchObject({ uniqueCards: 2, totalCopies: 5 });
    const cards = getDeckCards(db, deck.id);
    expect(cards).toHaveLength(2);
    expect(cards.find(c => c.board === 'main')).toMatchObject({ quantity: 3, owned_quantity: 2, ignore_copy_limit: true });
    expect(cards.find(c => c.board === 'sideboard')).toMatchObject({ quantity: 1, owned_quantity: null });
    expect(db.prepare('SELECT cover_card_id FROM decks').pluck().get()).toBe('en');
    expect(db.prepare('SELECT COUNT(*) FROM cards').pluck().get()).toBe(3);
  });
});
