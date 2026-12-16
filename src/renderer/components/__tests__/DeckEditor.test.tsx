import { describe, expect, it, vi } from 'vitest';
import { renderWithCardLanguage as render } from '../../test/renderWithCardLanguage';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Deck } from '../../../shared/types';
import DeckEditor from '../DeckEditor';

function setup() {
  vi.mocked(window.electronAPI.getDeckCards).mockResolvedValue([]);
  vi.mocked(window.electronAPI.searchCards).mockResolvedValue({ cards: [], total: 0 });
  const props = {
    decks: [{ id: 1, name: 'First deck', owned: true }, { id: 2, name: 'Second deck' }] as Deck[],
    tags: [],
    onUpdateDeck: vi.fn(),
    onRenameDeck: vi.fn(),
    onDeleteDeck: vi.fn(),
    onDeckCardsChanged: vi.fn(),
    onCollectionChanged: vi.fn(),
    collectionVersion: 0,
    onSetDeckTags: vi.fn(),
    onCreateTag: vi.fn(),
  };
  const { rerender } = render(<DeckEditor deckId={1} {...props} />);
  const layouts = within(screen.getByRole('group', { name: 'Deck layout' }));
  const button = (name: string) => layouts.getByRole('button', { name });
  return { user: userEvent.setup(), button, switchDeck: () => rerender(<DeckEditor deckId={2} {...props} />) };
}

describe('deck editor layout', () => {
  it('updates the deck language when switching the card finder language', async () => {
    vi.mocked(window.electronAPI.getAvailableCardLanguages).mockResolvedValue(['en', 'es']);
    const { user, button } = setup();
    await user.click(button('Split view'));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Card language' }), 'es');
    expect(window.electronAPI.getDeckCards).toHaveBeenLastCalledWith(1, 'es');
  });

  it('switches between all three layouts and preserves the query and board', async () => {
    const { user, button } = setup();
    const sideboard = () => screen.queryByRole('button', { name: /Sideboard/ });
    expect(button('Deck only')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('searchbox')).toBeNull();
    expect(screen.queryByRole('separator')).toBeNull();
    await user.click(screen.getByRole('button', { name: /Sideboard/ }));

    await user.click(button('Split view'));
    expect(button('Split view')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('separator')).toBeInTheDocument();
    expect(sideboard()).toHaveAttribute('aria-pressed', 'true');
    await user.type(screen.getByRole('searchbox'), 'island');

    await user.click(button('Card finder'));
    expect(button('Card finder')).toHaveAttribute('aria-pressed', 'true');
    expect(sideboard()).toBeNull();
    expect(screen.queryByRole('separator')).toBeNull();
    expect(screen.getByRole('searchbox')).toHaveValue('island');

    await user.click(button('Deck only'));
    expect(screen.queryByRole('searchbox')).toBeNull();
    expect(sideboard()).toHaveAttribute('aria-pressed', 'true');
    await user.click(button('Split view'));
    expect(screen.getByRole('searchbox')).toHaveValue('island');
  });

  it('opens the next deck in deck-only mode', async () => {
    const { user, button, switchDeck } = setup();
    await user.click(button('Card finder'));
    switchDeck();
    expect(button('Deck only')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('searchbox')).toBeNull();
  });
});
