import { describe, it, expect, vi } from 'vitest';
import { renderWithCardLanguage as render } from '../../test/renderWithCardLanguage';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import WantsView from '../WantsView';
import { copyText } from '../../lib/clipboard';
import type { Card, WantItem } from '../../../shared/types';

vi.mock('../../lib/clipboard', () => ({ copyText: vi.fn().mockResolvedValue(undefined) }));

const source = (deck_id: number, deck_name: string, need: number) => ({
  deck_id, deck_name, need, pending: false,
});
const want = (name: string, owned: number, sources: WantItem['sources']): WantItem => {
  const needed = sources.reduce((sum, s) => sum + s.need, 0);
  return { name, owned, needed, to_buy: needed - owned, sources,
    card: { id: name, name, mana_cost: '', set_code: 'test', oracle_text: '', power: null, toughness: null } as Card };
};

const setup = async () => {
  window.electronAPI.getWants = vi.fn().mockResolvedValue([
    want('Shared card', 2, [source(1, 'Deck A', 3), source(2, 'Deck B', 4)]),
    want('Covered card', 2, [source(1, 'Deck A', 2), source(2, 'Deck B', 1)]),
    want('Only B', 0, [source(2, 'Deck B', 1)]),
    want('Plains', 0, [source(1, 'Deck A', 5)]),
  ]);
  render(<WantsView active collectionVersion={0} />);
  await screen.findByText('Shared card');
  return userEvent.setup();
};

describe('Wants deck selection', () => {
  it('separates other editions from the selected edition when opening a shopping item', async () => {
    const user = await setup();
    vi.mocked(window.electronAPI.getEditionHoldings).mockResolvedValue([
      { set_code: 'test', set_name: 'Selected', quantity: 1, in_decks: 0 },
      { set_code: 'oth', set_name: 'Another set', quantity: 1, in_decks: 2 },
    ]);
    await user.click(screen.getByText('Shared card'));
    const others = within(await screen.findByRole('region', { name: 'Other editions' }));
    expect(others.getByText('Another set')).toBeInTheDocument();
    expect(others.getByText('1 free')).toBeInTheDocument();
    expect(others.getByText('2 in decks')).toBeInTheDocument();
    expect(others.queryByText('Selected')).toBeNull();
    expect(screen.getByTitle('1 owned in total')).toHaveTextContent('1 free');
    expect(others.queryByRole('button')).toBeNull();
  });

  it('recalculates shared needs before subtracting owned copies and copying', async () => {
    const user = await setup();
    await user.click(screen.getByRole('button', { name: 'Copy list' }));
    expect(copyText).toHaveBeenLastCalledWith('5 Shared card\n1 Covered card\n1 Only B');
    await user.click(screen.getByRole('button', { name: 'Decks' }));
    await user.click(screen.getByRole('checkbox', { name: 'Deck B' }));
    expect(screen.queryByText('Only B')).not.toBeInTheDocument();
    expect(screen.queryByText('Covered card')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Copy list' }));
    expect(copyText).toHaveBeenLastCalledWith('1 Shared card');
    await user.click(screen.getByRole('checkbox', { name: /Exclude basic lands/ }));
    await user.click(screen.getByRole('button', { name: 'Copy list' }));
    expect(copyText).toHaveBeenLastCalledWith('1 Shared card\n5 Plains');
  });

  it('supports deselecting all decks and restoring them', async () => {
    const user = await setup();
    await user.click(screen.getByRole('button', { name: 'Decks' }));
    await user.click(screen.getByRole('button', { name: 'Hide all' }));
    expect(screen.getByRole('button', { name: 'Copy list' })).toBeDisabled();
    expect(screen.getByText('Nothing to buy for the selected decks')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Show all' }));
    expect(screen.getByRole('button', { name: 'Copy list' })).toBeEnabled();
    expect(screen.getByText('Only B')).toBeInTheDocument();
  });
});
