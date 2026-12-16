import { useState, useEffect, useCallback, useRef } from 'react';
import type { CardFilters, CollectionCard, CollectionStats } from '../../shared/types';

export function useCollection(collectionVersion = 0) {
  const [filters, setFilters] = useState<CardFilters>({
    page: 1,
    pageSize: 60,
    sortBy: 'name',
  });
  const [result, setResult] = useState<{ cards: CollectionCard[]; total: number }>({ cards: [], total: 0 });
  const [stats, setStats] = useState<CollectionStats>({ uniqueCards: 0, totalCopies: 0, inDeckCopies: 0 });
  const [loading, setLoading] = useState(false);
  const lastVersion = useRef(collectionVersion);
  const request = useRef(0);

  const fetchStats = useCallback(async () => {
    try {
      const s = await window.electronAPI.getCollectionStats();
      setStats(s);
    } catch (err) {
      console.error('Failed to fetch collection stats:', err);
    }
  }, []);

  const search = useCallback(async (f: CardFilters) => {
    const current = ++request.current;
    setLoading(true);
    try {
      const res = await window.electronAPI.getCollection(f);
      if (current === request.current) setResult(res);
    } catch (err) {
      console.error('Collection search failed:', err);
    } finally {
      if (current === request.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Apply edits immediately so the next stepper click sees the new count.
    if (lastVersion.current !== collectionVersion) {
      lastVersion.current = collectionVersion;
      void search(filters);
      return;
    }
    const timer = setTimeout(() => search(filters), 300);
    return () => clearTimeout(timer);
  }, [filters, search, collectionVersion]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats, collectionVersion]);

  const updateFilters = useCallback((updates: Partial<CardFilters>) => {
    setFilters(prev => ({ ...prev, ...updates, page: updates.page ?? 1 }));
  }, []);

  const setPage = useCallback((page: number) => {
    setFilters(prev => ({ ...prev, page }));
  }, []);

  const refresh = useCallback(() => {
    search(filters);
    fetchStats();
  }, [filters, search, fetchStats]);

  return { filters, updateFilters, setPage, result, stats, loading, refresh };
}

export function useCollectionLookup(cardIds: string[], version = 0) {
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const idsKey = cardIds.join(',');

  useEffect(() => {
    if (cardIds.length === 0) {
      setQuantities({});
      return;
    }
    window.electronAPI.getCollectionQuantities(cardIds).then(setQuantities).catch(console.error);
  }, [idsKey, version]);

  return quantities;
}

/** Copies of each card held in owned decks, for showing total ownership. */
export function useInDeckLookup(cardIds: string[], version = 0) {
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const idsKey = cardIds.join(',');

  useEffect(() => {
    if (cardIds.length === 0) {
      setQuantities({});
      return;
    }
    window.electronAPI.getInDeckQuantities(cardIds).then(setQuantities).catch(console.error);
  }, [idsKey, version]);

  return quantities;
}

export function useCollectionActions(onChanged?: () => void) {
  const addToCollection = useCallback(async (cardId: string, quantity?: number) => {
    await window.electronAPI.addToCollection(cardId, quantity);
    onChanged?.();
  }, [onChanged]);

  const updateCollectionQuantity = useCallback(async (cardId: string, quantity: number) => {
    await window.electronAPI.updateCollectionQuantity(cardId, quantity);
    onChanged?.();
  }, [onChanged]);

  const removeFromCollection = useCallback(async (cardId: string) => {
    await window.electronAPI.removeFromCollection(cardId);
    onChanged?.();
  }, [onChanged]);

  return { addToCollection, updateCollectionQuantity, removeFromCollection };
}
