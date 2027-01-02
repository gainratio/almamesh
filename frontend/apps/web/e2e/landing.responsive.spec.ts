import { test, expect, type Locator, type Page } from '@playwright/test';

/**
 * The landing page on a phone: it fits with no sideways scroll, and a link
 * opens the next page where it says, with Back leading to where you were.
 *
 * Bug that prompted this lane: at 390 px the top bar (wordmark, GitHub link,
 * language select, primary button) measured ~433 px, so the nav CTA was
 * clipped off the right edge and the whole page scrolled horizontally.
 *
 * Run in every UI language: es/pt labels are longer than en, so an English-only
 * check would pass while Spanish and Portuguese visitors still overflow.
 */

const LOCALES = [
  { lang: 'en', locale: 'en-US', cta: 'Make my chart' },
  { lang: 'es', locale: 'es-ES', cta: 'Crear mi carta' },
  { lang: 'pt', locale: 'pt-BR', cta: 'Fazer meu mapa' },
  { lang: 'hi', locale: 'hi-IN', cta: 'मेरी कुंडली बनाएँ' },
] as const;

/** In CSS pixels. The card shrinks the kundli drawing, and at 320 px its letters once came out at 6.9. */
const SMALLEST_KUNDLI_LETTER = 9;

for (const { lang, locale, cta } of LOCALES) {
  test.describe(`landing header fits a phone (${lang})`, () => {
    test.use({ locale });

    test.beforeEach(async ({ page }) => {
      await page.goto('/welcome');
      // Wait for the translated label, not just `<html lang>`: the attribute
      // flips before the locale's strings render, and measuring in between
      // reads the narrower placeholder layout.
      await expect(page.locator('html')).toHaveAttribute('lang', new RegExp(`^${lang}`));
      await expect(page.getByTestId('landing-nav-cta')).toHaveText(cta);
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
    });

    test('never scrolls horizontally', async ({ page }) => {
      // Compare against the DEVICE width, not only innerWidth: under mobile
      // emulation an over-wide page widens the layout viewport (innerWidth grew
      // to 434 at a 320 px device), so `scrollWidth <= innerWidth` alone passes
      // while the phone shows a zoomed-out or sideways-scrolling page.
      const width = page.viewportSize()?.width ?? 0;
      const { scrollWidth, innerWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(innerWidth).toBe(width);
      expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
    });

    test('keeps the nav CTA fully inside the viewport', async ({ page }) => {
      const box = await page.getByTestId('landing-nav-cta').boundingBox();
      const width = page.viewportSize()?.width ?? 0;
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(width);
    });

    test('keeps every header control inside the viewport', async ({ page }) => {
      const width = page.viewportSize()?.width ?? 0;
      const outside = await page.evaluate((viewportWidth) => {
        const controls = Array.from(document.querySelectorAll('header a, header select'));
        return controls
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return r.width > 0 && (r.left < 0 || r.right > viewportWidth);
          })
          .map((el) => el.getAttribute('aria-label') ?? el.textContent?.trim() ?? '');
      }, width);
      expect(outside).toEqual([]);
    });

    test('prints the planets on the example kundli large enough to read', async ({ page }) => {
      const sizes = await page
        .locator('[data-testid="hero-sample-chart"] text[data-planet]')
        .evaluateAll((letters) =>
          letters.map((letter) => Number(letter.getAttribute('font-size')) * (letter as SVGTextElement).getScreenCTM()!.a),
        );
      expect(sizes).toHaveLength(9);
      expect(Math.min(...sizes)).toBeGreaterThanOrEqual(SMALLEST_KUNDLI_LETTER);
    });
  });
}

/** False when the element is off the screen, or under the bar that stays at the top. */
function isUncovered(element: Locator): Promise<boolean> {
  return element.evaluate((node) => {
    const { left, top } = node.getBoundingClientRect();
    return document.elementFromPoint(left + 1, top + 1) === node;
  });
}

const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

test.describe('going from page to page', () => {
  test.use({ locale: 'en-US' });

  test('"More about AlmaMesh" opens "What you get" in full view, and Back returns to the link', async ({ page }) => {
    await page.goto('/');
    const more = page.getByRole('link', { name: /^More about AlmaMesh/ });
    const title = page.getByRole('heading', { name: 'What you get' });

    // Twice: on the first visit a loading screen can hide a wrong position.
    for (const visit of ['first visit', 'second visit']) {
      await test.step(visit, async () => {
        await page.getByTestId('hero-github-badge').focus();
        await page.keyboard.press('Tab');
        await expect(more).toBeFocused();
        const left = await scrollY(page);
        expect(left).toBeGreaterThan(0);

        await page.keyboard.press('Enter');
        await expect(title).toBeFocused();
        expect(await isUncovered(title)).toBe(true);

        await page.goBack();
        await expect(more).toBeVisible();
        await expect.poll(() => scrollY(page)).toBe(left);
      });
    }
  });

  test('a link in the footer opens its page at the top, and Back returns to the footer', async ({ page }) => {
    await page.goto('/welcome');
    const privacy = page.getByRole('contentinfo').getByRole('link', { name: 'Privacy Policy' });
    await privacy.scrollIntoViewIfNeeded();
    const left = await scrollY(page);

    await privacy.click();
    await expect(page.getByRole('heading', { level: 1, name: 'Privacy Policy' })).toBeVisible();
    await expect.poll(() => scrollY(page)).toBe(0);

    await page.goBack();
    await expect(privacy).toBeVisible();
    await expect.poll(() => scrollY(page)).toBe(left);
  });
});

/**
 * A slow phone: the public pages arrive as finished HTML, always in English, and
 * the app starts later. Here it starts when the returned function is called.
 */
async function holdBackTheApp(page: Page): Promise<() => Promise<void>> {
  let codeArrives = (): void => undefined;
  const code = new Promise<void>((resolve) => {
    codeArrives = resolve;
  });
  await page.route('**/assets/*.js', async (route) => {
    await code;
    await route.fallback();
  });
  return async () => {
    await page.locator('main').evaluate((main) => main.setAttribute('data-ready-made', ''));
    codeArrives();
    await expect(page.locator('main:not([data-ready-made]) h1')).toBeVisible();
  };
}

for (const { lang, locale } of LOCALES.filter(({ lang }) => lang === 'en' || lang === 'hi')) {
  test.describe(`a tap before the app has started (${lang})`, () => {
    test.use({ locale });

    test('leads to "What you get", and Back to the link', async ({ page }) => {
      const more = page.locator('main a[href="/welcome#what-title"]');

      let startApp = await holdBackTheApp(page);
      await page.goto('/', { waitUntil: 'commit' });
      await more.click();
      await page.waitForURL('/welcome#what-title', { waitUntil: 'commit' });
      await startApp();
      expect(await isUncovered(page.locator('#what-title'))).toBe(true);

      startApp = await holdBackTheApp(page);
      await page.goBack({ waitUntil: 'commit' });
      await startApp();
      await expect(more).toBeInViewport();
    });
  });
}
