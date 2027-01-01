import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import '../../i18n/config';
import legal from '../../locales/en/legal.json';
import PrivacyPolicy from './PrivacyPolicy';

describe('PrivacyPolicy', () => {
  it('shows every paragraph of the policy, so none can be written and then left off the page', () => {
    const { container } = render(<PrivacyPolicy />, { wrapper: MemoryRouter });
    const missing = Object.entries(legal.privacy).filter(([, text]) => !container.textContent?.includes(text));
    expect(missing).toEqual([]);
  });
});
