import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { useLanguageStore } from '@almamesh/store';

import '../../../i18n/config';
import { WhatYouCanDoSection } from './WhatYouCanDoSection';

describe('WhatYouCanDoSection', () => {
  beforeEach(() => {
    useLanguageStore.setState({ language: 'en' });
  });

  it('renders the section title', () => {
    render(<WhatYouCanDoSection />);
    expect(screen.getByRole('heading', { name: 'What you can do' })).toBeTruthy();
  });

  it('renders the rectification as a prominent featured card', () => {
    render(<WhatYouCanDoSection />);
    const card = screen.getByTestId('features-rectify');
    expect(card.textContent).toContain('Not sure of your birth time?');
    expect(card.textContent).toContain('Check your birth time before you trust the chart');
    expect(card.textContent).toContain('birth time rectification');
  });

  it('renders the four capability items from i18n', () => {
    render(<WhatYouCanDoSection />);
    expect(screen.getByText('Make your chart')).toBeTruthy();
    expect(screen.getByText('Add AI if you want it')).toBeTruthy();
    expect(screen.getByText('Ask about your chart')).toBeTruthy();
    expect(screen.getByText('See your dashas and transits')).toBeTruthy();
    // The four capabilities are a list of one <li> per item.
    const items = screen.getByRole('list').querySelectorAll('li');
    expect(items.length).toBe(4);
  });

  it('says the AI explains the chart and does not calculate it', () => {
    render(<WhatYouCanDoSection />);
    expect(screen.getByText(/The AI explains the chart AlmaMesh calculated. It does not calculate the chart itself\./)).toBeTruthy();
  });
});
