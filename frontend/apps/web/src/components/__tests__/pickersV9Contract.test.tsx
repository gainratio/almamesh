/**
 * MUI X Date Pickers v9 contract for the birth-time box.
 *
 * v9 renders a sectioned (contenteditable) field, not an <input>. Two v8-era
 * props are therefore dead: `textField.placeholder` leaked onto the root div as
 * an invalid attribute, and `InputProps` is dropped with a console warning.
 * These tests pin the migrated behavior: no MUI warning, no stray attribute,
 * and the empty field still shows its section placeholders.
 */
import '../../i18n/config';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';

import { TimePicker } from '../TimePicker';

let errorSpy: ReturnType<typeof vi.spyOn>;
let warnSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

function sectionTexts(container: HTMLElement): string[] {
  return Array.from(container.querySelectorAll('[role="spinbutton"]')).map(
    (s) => s.textContent ?? '',
  );
}

const emptyTimePicker = () => render(<TimePicker value="" onChange={() => {}} />);

describe('TimePicker on MUI X v9', () => {
  it('logs no MUI X prop warnings or React unknown-attribute errors', () => {
    emptyTimePicker();
    const logged = [...errorSpy.mock.calls, ...warnSpy.mock.calls].flat().join('\n');
    expect(logged).not.toMatch(/MUI X|no longer supported|unknown|React does not recognize/i);
  });

  it('does not leak a placeholder attribute onto the field root', () => {
    const { container } = emptyTimePicker();
    expect(container.querySelector('[placeholder]')).toBeNull();
  });

  it('shows the empty-section placeholders', () => {
    const { container } = emptyTimePicker();
    expect(sectionTexts(container)).toEqual(['hh', 'mm', 'aa']);
  });
});
