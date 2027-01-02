/**
 * TimePicker: what the page is told while a time is typed, changed and emptied.
 *
 * The box buffers what is being typed in a draft of its own. The page hears
 * "HH:mm" once there is a whole time and '' once there is none any more, and
 * its own value coming back never disturbs what is on the screen. That echo
 * used to make MUI rebuild its sections mid-edit, and the first press on
 * Continue after typing a time was lost.
 *
 * HONESTY NOTE: that race does not show here (userEvent typing is effectively
 * synchronous). It takes a real browser against a preview build.
 */
// i18n must be initialized before any component that calls useTranslation
import '../../i18n/config';
import { describe, it, expect } from 'vitest';
import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { TimePicker } from '../TimePicker';

const HH_MM = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Mirrors Onboarding's wiring: every emission is committed to state. */
function Harness({
  initial = '',
  onCommit,
}: {
  initial?: string;
  onCommit: (t: string) => void;
}): React.ReactElement {
  const [value, setValue] = useState(initial);
  return (
    <TimePicker
      value={value}
      onChange={(t) => {
        // Onboarding's handleBirthTimeChange commits every emission as-is.
        setValue(t);
        onCommit(t);
      }}
    />
  );
}

function hiddenValue(): string {
  const hidden = document.querySelector<HTMLInputElement>('input[type="hidden"], input');
  return hidden?.value ?? '';
}

describe('TimePicker — typed time commits exactly as typed', () => {
  it('typing 10:30 AM commits "10:30" through the Onboarding wiring (characterization)', async () => {
    const user = userEvent.setup();
    let last = '';
    render(<Harness onCommit={(t) => (last = t)} />);

    const field = screen.getByRole('group');
    await user.click(field);
    await user.keyboard('1030a');

    expect(hiddenValue()).toBe('10:30 AM');
    expect(last).toBe('10:30');
  });
});

describe('TimePicker — draft buffer contract', () => {
  it('never propagates incomplete states (only complete valid HH:mm times reach the parent)', async () => {
    const user = userEvent.setup();
    const emissions: string[] = [];
    render(<Harness onCommit={(t) => emissions.push(t)} />);

    const field = screen.getByRole('group');
    await user.click(field);
    await user.keyboard('1030a');

    // Every emission that reached the parent is a complete, valid HH:mm —
    // the '' the old fully-controlled wiring leaked for each incomplete
    // keystroke is held in the internal draft instead.
    expect(emissions.length).toBeGreaterThan(0);
    for (const t of emissions) {
      expect(t).toMatch(HH_MM);
    }
    expect(emissions[emissions.length - 1]).toBe('10:30');
  });

  it('an emptied minute leaves the page without a time, and what is left stays on the screen', async () => {
    const user = userEvent.setup();
    const emissions: string[] = [];
    render(<Harness initial="10:30" onCommit={(t) => emissions.push(t)} />);
    expect(hiddenValue()).toBe('10:30 AM');

    const field = screen.getByRole('group');
    await user.click(field);
    await user.keyboard('{ArrowRight}{Backspace}');

    // Told once: 10:30 is no longer in the box, so nobody may go on with it.
    expect(emissions).toEqual(['']);
    // The page's empty value did not wipe the hour and AM that are still there.
    expect(hiddenValue()).toBe('10:mm AM');
  });

  it('syncs a genuine external reset from the parent into the field', () => {
    const { rerender } = render(<TimePicker value="10:30" onChange={() => undefined} />);
    expect(hiddenValue()).toBe('10:30 AM');

    // Parent-driven change (e.g. profile reset, store rehydration) — not an
    // echo of our own emission — must flow down into the draft.
    rerender(<TimePicker value="14:45" onChange={() => undefined} />);
    expect(hiddenValue()).toBe('02:45 PM');

    rerender(<TimePicker value="" onChange={() => undefined} />);
    expect(hiddenValue()).toBe('');
  });

  it('an emptied box leaves the page without a time until a whole one is typed', async () => {
    const user = userEvent.setup();
    const emissions: string[] = [];
    render(<Harness initial="10:30" onCommit={(t) => emissions.push(t)} />);

    // Clear all three sections (hours, minutes, meridiem).
    const field = screen.getByRole('group');
    await user.click(field);
    await user.keyboard('{Backspace}{ArrowRight}{Backspace}{ArrowRight}{Backspace}');
    expect(emissions).toEqual(['']);

    await user.keyboard('{ArrowLeft}{ArrowLeft}0245p');
    expect(hiddenValue()).toBe('02:45 PM');
    expect(emissions).toEqual(['', '14:45']);
  });
});
