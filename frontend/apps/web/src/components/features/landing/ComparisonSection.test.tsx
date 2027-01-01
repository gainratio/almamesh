import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { useLanguageStore } from '@almamesh/store';

import '../../../i18n/config';
import { ComparisonSection } from './ComparisonSection';

describe('ComparisonSection', () => {
  beforeEach(() => {
    useLanguageStore.setState({ language: 'en' });
  });

  it('renders the "gift, not a scheme" anchor line', () => {
    render(<ComparisonSection />);
    expect(screen.getByTestId('why-anchor').textContent).toContain(
      'handed down for the benefit of all — a gift, not a scheme',
    );
  });

  it('compares six points, starting with the price', () => {
    render(<ComparisonSection />);
    const rows = screen.getByRole('list').querySelectorAll('li');
    expect(rows).toHaveLength(6);
    expect(rows[0]?.textContent).toMatch(/Free/);
    expect(rows[0]?.textContent).toMatch(/subscription/i);
  });
});
