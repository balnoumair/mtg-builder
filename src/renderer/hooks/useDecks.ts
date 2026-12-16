import { useState, useEffect, useCallback, useRef } from 'react';
import type { Deck, DeckCard } from '../../shared/types';

export function useDecks() {
  const [decks, setDecks] = useState<Deck[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const list = await window.electronAPI.getDecks();
    setDecks(list);
    setLoading(false);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const createDeck = useCallback(async (name: string, format?: string) => {
    const deck = await window.electronAPI.createDeck({ name, format });
    await refresh();
    return deck;
  }, [refresh]);

  const deleteDeck = useCallback(async (id: number) => {
    await window.electronAPI.deleteDeck(id);
    await refresh();
  }, [refresh]);

  const updateDeck = useCallback(async (id: number, updates: Partial<Deck>) => {
    await window.electronAPI.updateDeck(id, updates);
    await refresh();
  }, [refresh]);

  return { decks, loading, createDeck, deleteDeck, updateDeck, refresh };
}

export function useDeckCards(deckId: number | null, lang: string) {
  const [cards, setCards] = useState<DeckCard[]>([]);
  const [loading, setLoading] = useState(() => deckId !== null);
  const request = useRef(0);
  const initialLoadRef = useRef(true);

  const refresh = useCallback(async () => {
    const current = ++request.current;
    if (!deckId) {
      setCards([]);
      setLoading(false);
      initialLoadRef.current = true;
      return;
    }
    if (initialLoadRef.current) setLoading(true);
    const list = await window.electronAPI.getDeckCards(deckId, lang);
    if (current !== request.current) return;
    setCards(list);
    setLoading(false);
    initialLoadRef.current = false;
  }, [deckId, lang]);

  useEffect(() => {
    initialLoadRef.current = true;
    setLoading(deckId !== null);
    refresh();
  }, [refresh, deckId]);

  const addCard = useCallback(async (cardId: string, board = 'main', count = 1) => {
    if (!deckId) return;
    await window.electronAPI.addCardToDeck(deckId, cardId, board, count);
    await refresh();
  }, [deckId, refresh]);

  const updateQuantity = useCallback(async (cardId: string, board: string, quantity: number) => {
    if (!deckId) return;
    await window.electronAPI.updateCardQuantity(deckId, cardId, board, quantity);
    await refresh();
  }, [deckId, refresh]);

  const removeCard = useCallback(async (cardId: string, board: string) => {
    if (!deckId) return;
    await window.electronAPI.removeCardFromDeck(deckId, cardId, board);
    await refresh();
  }, [deckId, refresh]);

  const setIgnoreLimit = useCallback(async (cardId: string, ignore: boolean) => {
    if (!deckId) return;
    await window.electronAPI.setDeckCardIgnoreLimit(deckId, cardId, ignore);
    await refresh();
  }, [deckId, refresh]);

  const setIgnoreColors = useCallback(async (cardId: string, ignore: boolean) => {
    if (!deckId) return;
    await window.electronAPI.setDeckCardIgnoreColors(deckId, cardId, ignore);
    await refresh();
  }, [deckId, refresh]);

  const confirmChanges = useCallback(async () => {
    if (!deckId) return;
    await window.electronAPI.confirmDeckChanges(deckId);
    await refresh();
  }, [deckId, refresh]);

  const discardChanges = useCallback(async () => {
    if (!deckId) return;
    await window.electronAPI.discardDeckChanges(deckId);
    await refresh();
  }, [deckId, refresh]);

  return { cards, loading, addCard, updateQuantity, removeCard, setIgnoreLimit, setIgnoreColors, confirmChanges, discardChanges, refresh };
}
