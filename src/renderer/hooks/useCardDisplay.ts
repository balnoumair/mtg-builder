import { useEffect, useState } from 'react';
import type { CardFilters } from '../../shared/types';
import { useCardSize } from '../lib/cardSize';
import { useCardLanguage } from './useCardLanguage';

// Keep these preferences in the parent when the layout hides the card finder.
export function useCardDisplay(lang: CardFilters['lang'], update: (changes: Partial<CardFilters>) => void) {
  const preferences = useCardLanguage();
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [cardSize, setCardSize] = useCardSize();

  useEffect(() => {
    if (lang !== preferences.language) update({ lang: preferences.language });
  }, [preferences.language, lang, update]);

  return { ...preferences, view, setView, cardSize, setCardSize };
}
