/**
 * A busy machine must not turn a test red: src/test/setup.ts gives every `findBy…` and `waitFor` longer than
 * Testing Library's one second. The clock here is a fake one, so these tests do not wait themselves.
 */
import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const SECOND = 1_000;

describe('how long a test looks for something on the page', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => {
    vi.useRealTimers();
    document.body.replaceChildren();
  });

  it('finds what appears only after five seconds', async () => {
    const found = screen.findByText('here at last');
    await vi.advanceTimersByTimeAsync(5 * SECOND);
    document.body.append('here at last');
    await vi.advanceTimersByTimeAsync(SECOND);
    await expect(found).resolves.toBe(document.body);
  });

  it('names what never appears before the test itself runs out of time', async ({ task }) => {
    const reported = expect(screen.findByText('never here')).rejects.toThrow('Unable to find an element with the text: never here');
    await vi.advanceTimersByTimeAsync(task.timeout - SECOND);
    await reported;
  });
});
