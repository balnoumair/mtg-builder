import { render } from '@testing-library/react';
import { CardLanguageProvider } from '../hooks/useCardLanguage';

export function renderWithCardLanguage(view: React.ReactElement) {
  return render(view, { wrapper: CardLanguageProvider });
}
