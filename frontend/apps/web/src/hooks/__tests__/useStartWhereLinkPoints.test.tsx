/**
 * A link opens its page at the top, or at the part it names after the `#`.
 *
 * The app swaps pages without loading a new document, so the browser keeps the
 * old scroll position. "Privacy" at the foot of /welcome opened 5,826 px down.
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useStartWhereLinkPoints } from '../useStartWhereLinkPoints';

const FAR_DOWN = 500;

function LongPage({ name }: { name: string }) {
  useStartWhereLinkPoints();
  const navigate = useNavigate();
  return (
    <>
      <h1>{name}</h1>
      <h2 id="part" tabIndex={-1}>{`A part of ${name}`}</h2>
      <Link to="/second">second page</Link>
      <Link to="/second#part">part of the second page</Link>
      <Link to="/second#gone">part that is gone</Link>
      <Link to="?tab=2">second tab</Link>
      <button onClick={() => navigate(-1)}>Back</button>
    </>
  );
}

function renderPages() {
  render(
    <MemoryRouter initialEntries={['/first']}>
      <Routes>
        <Route path="/first" element={<LongPage key="first" name="First" />} />
        <Route path="/second" element={<LongPage key="second" name="Second" />} />
      </Routes>
    </MemoryRouter>,
  );
}

const openPage = () => screen.getByRole('heading', { level: 1 }).textContent;

/** The test DOM has no layout, so this notes which elements were scrolled into view. */
function watchScrolledIntoView(): Element[] {
  const shown: Element[] = [];
  vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function (this: Element) {
    shown.push(this);
  });
  return shown;
}

describe('useStartWhereLinkPoints', () => {
  beforeEach(() => window.scrollTo(0, FAR_DOWN));

  it('opens a page at the top when a link leads to it', () => {
    renderPages();
    fireEvent.click(screen.getByText('second page'));
    expect(openPage()).toBe('Second');
    expect(window.scrollY).toBe(0);
  });

  it('opens a page at the part that the link names, and the keyboard goes on from there', () => {
    const shown = watchScrolledIntoView();
    renderPages();
    fireEvent.click(screen.getByText('part of the second page'));
    const part = screen.getByRole('heading', { name: 'A part of Second' });
    expect(shown).toEqual([part]);
    expect(document.activeElement).toBe(part);
  });

  it('opens a page at the top when the part is not on it', () => {
    renderPages();
    fireEvent.click(screen.getByText('part that is gone'));
    expect(openPage()).toBe('Second');
    expect(window.scrollY).toBe(0);
  });

  it('looks for no part when the link names none, because Firefox warns about an empty name', () => {
    const lookFor = vi.spyOn(document, 'getElementById');
    renderPages();
    fireEvent.click(screen.getByText('second page'));
    expect(openPage()).toBe('Second');
    expect(lookFor).not.toHaveBeenCalledWith('');
  });

  it('leaves Back to the browser, which remembers the place', () => {
    renderPages();
    fireEvent.click(screen.getByText('second page'));
    window.scrollTo(0, FAR_DOWN);
    fireEvent.click(screen.getByText('Back'));
    expect(openPage()).toBe('First');
    expect(window.scrollY).toBe(FAR_DOWN);
  });

  it('leaves a reloaded page where the browser puts it', () => {
    renderPages();
    expect(openPage()).toBe('First');
    expect(window.scrollY).toBe(FAR_DOWN);
  });

  it('does not move a page that stays open while its address changes', () => {
    renderPages();
    fireEvent.click(screen.getByText('second tab'));
    expect(openPage()).toBe('First');
    expect(window.scrollY).toBe(FAR_DOWN);
  });
});
