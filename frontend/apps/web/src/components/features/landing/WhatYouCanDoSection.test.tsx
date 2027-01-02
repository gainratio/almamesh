import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { useLanguageStore } from '@almamesh/store';

import '../../../i18n/config';
import { WhatYouCanDoSection } from './WhatYouCanDoSection';

describe('WhatYouCanDoSection', () => {
  beforeEach(() => {
    useLanguageStore.setState({ language: 'en' });
  });

  it('gives an unsure birth time its own card, and says it can be checked', () => {
    render(<WhatYouCanDoSection />);
    const card = screen.getByTestId('features-rectify').textContent;
    expect(card).toMatch(/not sure of your birth time/i);
    expect(card).toMatch(/birth times fit/i);
    expect(card).toMatch(/rectification/i);
  });

  it('lists four things you can do', () => {
    render(<WhatYouCanDoSection />);
    expect(screen.getByRole('list').querySelectorAll('li')).toHaveLength(4);
  });

  it('says the AI explains the chart and does not calculate it', () => {
    render(<WhatYouCanDoSection />);
    expect(screen.getByText(/The AI explains the chart .* does not calculate/i)).toBeTruthy();
  });

  it('says AI is off at first, and that the AI service may charge', () => {
    render(<WhatYouCanDoSection />);
    const body = screen.getByText(/AI is off until you turn it on/i).textContent;
    expect(body).toMatch(/AI service may charge/i);
  });
});
