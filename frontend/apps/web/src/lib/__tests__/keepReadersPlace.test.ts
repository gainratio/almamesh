/**
 * The public pages arrive as finished HTML, so somebody can be half way down one
 * before the app has started. The app then empties the page, shows its loading
 * view and draws the page again. That threw every early reader back to the top.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { keepReadersPlace } from '../keepReadersPlace';

const page = document.createElement('div');

/** The test DOM has no layout, so each heading says how far down the page it is. */
function draw(...depths: number[]): void {
  page.innerHTML = `<main>${depths.map((depth) => `<h2 data-depth="${depth}"></h2>`).join('')}</main>`;
}

/** The loading view is one screen high, so the browser goes to the top. */
function showLoadingView(): void {
  page.innerHTML = '<p>Loading</p>';
  window.scrollTo(0, 0);
}

/** Lets the code under test notice what was drawn. */
const noticed = () => new Promise((resolve) => { setTimeout(resolve, 0); });

async function redraw(...depths: number[]): Promise<void> {
  showLoadingView();
  await noticed();
  draw(...depths);
  await noticed();
}

describe('keepReadersPlace', () => {
  beforeEach(() => {
    window.history.replaceState({}, '', '/welcome');
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      return new DOMRect(0, Number(this.getAttribute('data-depth')) - window.scrollY);
    });
  });

  it('puts the heading at the top of the screen back there, wherever it is on the new page', async () => {
    draw(100, 2049, 2400);
    window.scrollTo(0, 1937);
    keepReadersPlace(page);
    await redraw(100, 2000, 2300);
    expect(window.scrollY).toBe(1888);
  });

  it('goes by the heading above the text when the next one is only coming into view', async () => {
    draw(100, 1000, 2000);
    window.scrollTo(0, 2000 - window.innerHeight / 2);
    keepReadersPlace(page);
    await redraw(100, 1100, 2500);
    expect(window.scrollY).toBe(2100 - window.innerHeight / 2);
  });

  it('leaves a reader at the top of the page alone', async () => {
    draw(100, 2000);
    window.scrollTo(0, 0);
    keepReadersPlace(page);
    await redraw(150, 2000);
    expect(window.scrollY).toBe(0);
  });

  it('opens another page at its top, when the app goes on to one', async () => {
    draw(100, 2000);
    window.scrollTo(0, 1900);
    keepReadersPlace(page);
    window.history.replaceState({}, '', '/dashboard');
    await redraw(100, 2000);
    expect(window.scrollY).toBe(0);
  });

  it('never moves the reader again after that', async () => {
    draw(100, 2000);
    window.scrollTo(0, 1900);
    keepReadersPlace(page);
    await redraw(100, 2000);
    window.scrollTo(0, 500);
    draw(100, 3000);
    await noticed();
    expect(window.scrollY).toBe(500);
  });
});
