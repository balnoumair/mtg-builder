import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithCardLanguage as render } from '../../test/renderWithCardLanguage';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Card } from '../../../shared/types';
import CardBrowser from '../CardBrowser';
import CollectionView from '../CollectionView';

describe('Card Browser toolbar', () => {
  beforeEach(() => {
    const card = {
      id: 'one', name: 'Example card', type_line: 'Instant', mana_cost: '{U}',
      color_identity: ['U'], rarity: 'common', image_uri_normal: 'card.png',
    } as Card;
    vi.mocked(window.electronAPI.searchCards).mockResolvedValue({ cards: [card], total: 1 });
    vi.mocked(window.electronAPI.getCollectionQuantities).mockResolvedValue({});
    vi.mocked(window.electronAPI.getInDeckQuantities).mockResolvedValue({});
  });

  it('switches card language in both mounted browsers and searches', async () => {
    const user = userEvent.setup();
    const api = window.electronAPI;
    vi.mocked(api.getAvailableCardLanguages).mockResolvedValue(['en', 'es']);
    vi.mocked(api.getCollectionStats).mockResolvedValue({ uniqueCards: 1, totalCopies: 2, inDeckCopies: 0 });
    vi.mocked(api.getCollection).mockResolvedValue({ cards: [], total: 0 });
    render(<><CardBrowser active /><CollectionView active={false} onNavigateToBrowse={vi.fn()} /></>);
    await screen.findAllByRole('option', { name: 'Spanish' });
    const [browser, collection] = screen.getAllByRole('combobox', { name: 'Card language' });
    await user.selectOptions(browser, 'es');
    expect(collection).toHaveValue('es');
    expect(api.updateAppSettings).toHaveBeenCalledWith({ browseLanguage: 'es' });
    await waitFor(() => {
      expect(api.searchCards).toHaveBeenLastCalledWith(expect.objectContaining({ lang: 'es' }));
      expect(api.getCollection).toHaveBeenLastCalledWith(expect.objectContaining({ lang: 'es' }));
    });
    await user.selectOptions(collection, 'en');
    expect(browser).toHaveValue('en');
  });

  it('only focuses search from the active browser and lets users type slashes', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<CardBrowser active={false} />);
    const search = screen.getByRole('searchbox');
    await user.keyboard('/');
    expect(search).not.toHaveFocus();
    rerender(<CardBrowser active />);
    await user.keyboard('/');
    expect(search).toHaveFocus();
    expect(search).toHaveValue('');
    await user.keyboard('1/1');
    expect(search).toHaveValue('1/1');
  });

  it('shares card size across mounted views and routes search to the visible collection', async () => {
    const user = userEvent.setup();
    vi.mocked(window.electronAPI.getCollectionStats).mockResolvedValue({
      uniqueCards: 1, totalCopies: 2, inDeckCopies: 0,
    });
    vi.mocked(window.electronAPI.getCollection).mockResolvedValue({ cards: [], total: 0 });
    render(
      <>
        <CardBrowser active={false} />
        <CollectionView active onNavigateToBrowse={vi.fn()} />
      </>,
    );
    await screen.findByText('1 unique');
    await user.click(screen.getAllByRole('button', { name: 'Decrease card size' })[0]);
    for (const button of screen.getAllByRole('button', { name: 'Decrease card size' })) {
      expect(button).toBeDisabled();
    }
    await user.keyboard('/');
    const search = screen.getByRole('searchbox', { name: 'Filter collection…' });
    expect(search).toHaveFocus();
    await user.keyboard('island');
    expect(search).toHaveValue('island');
    expect(screen.getByRole('searchbox', { name: 'Search cards…' })).toHaveValue('');
    expect(screen.queryByText('Browse catalog')).not.toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: 'Increase card size' })[0]);
  });

  it('keeps one size control in the toolbar and hides it in list view', async () => {
    const user = userEvent.setup();
    render(<CardBrowser active />);
    await screen.findByText('1 card');
    const header = within(screen.getByRole('banner'));
    const size = () => screen.queryByRole('group', { name: 'Card size' });
    expect(header.getByRole('group', { name: 'Card size' })).toBe(size());
    await user.click(header.getByRole('button', { name: 'list' }));
    expect(size()).toBeNull();
    expect(screen.getByText('Example card')).toBeInTheDocument();
    await user.click(header.getByRole('button', { name: 'grid' }));
    expect(size()).toBeInTheDocument();
  });

  it('preserves active filters across panels and clears them together', async () => {
    const user = userEvent.setup();
    render(<CardBrowser active />);
    const button = (name: string | RegExp) => screen.getByRole('button', { name });
    await user.click(button('Color'));
    await user.click(button('Blue'));
    await user.click(button('Mana value'));
    expect(screen.queryByTitle('Blue')).not.toBeInTheDocument();
    await user.click(screen.getByTitle('Mana value 1'));
    await user.click(button('Type'));
    await user.click(button('Instant'));
    expect(button('Type (1)')).toHaveAttribute('aria-expanded', 'true');
    expect(button('Mana value (1)')).toHaveAttribute('aria-expanded', 'false');
    await user.click(button('Color (1)'));
    expect(button('Blue')).toHaveAttribute('aria-pressed', 'true');
    await user.click(button('Edition'));
    expect(screen.getByPlaceholderText('Search sets…')).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(button('Edition')).toHaveFocus();
    await user.click(button('Clear'));
    for (const label of ['Color', 'Mana value', 'Type', 'Edition']) {
      expect(button(label)).toHaveAttribute('aria-expanded', 'false');
    }
    expect(screen.queryByRole('button', { name: 'Clear' })).not.toBeInTheDocument();
  });
});
