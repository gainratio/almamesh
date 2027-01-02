import { execFile } from 'node:child_process';
import { mkdir, readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

import { expect, test, type BrowserContext, type Locator, type Page, type Request } from '@playwright/test';

import {
  a4ContentBoundViolations,
  footerGeometryViolations,
  inspectPdfWithPoppler,
  normalizePdfText,
} from '../src/components/report-pdf/__tests__/pdfPoppler';
import {
  expectCleanBrowser,
  fakeThirdParties,
  onboard,
  spaNavigate,
  watchBrowser,
  type Native,
} from './portableInvariants.helpers';

/**
 * The PDF a person gives to their own AI assistant, made the way a stranger would
 * make it: real onboarding, find the button, read the dialog, save the file. The
 * saved file is read back with Poppler and compared with the chart on screen.
 *
 * Runs in the report-PDF lane, on the build a real visitor gets (no test hooks).
 * Run:  bun run test:e2e:report:pdf   (from apps/web)
 */

const run = promisify(execFile);
const OUT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '../.report-out');
const PHONE = { width: 390, height: 844 };
/** An old phone, with the browser's own bars taken off. */
const SMALL_PHONE = { width: 360, height: 560 };
const DESKTOP = { width: 1280, height: 720 };

/** The chart is calculated as of this moment, so its periods and the file name are the same on every run. */
const NOW = new Date('2026-07-11T12:00:00Z');
const FILE_NAME = 'almamesh-for-ai-cancer-rising-pisces-moon-2026-07-11.pdf';
const FILE_NAME_WITH_BIRTH_DETAILS = 'almamesh-for-ai-cancer-rising-pisces-moon-2026-07-11-with-birth-details.pdf';
const FOOTER = { footerNote: 'AlmaMesh · Birth chart for an AI assistant', footerFromPage: 1 };

/** A made-up person with a made-up birth, and every way the two could show up in a file. */
const PERSON: Native = { name: 'Mira Example', birthDay: '1994-03-14', time: '0320', meridiem: 'p', city: 'Mumbai' };
const BIRTH_DETAILS = [
  'Name: Mira Example',
  'Birth date: 1994-03-14',
  'Birth time: 15:20',
  'Time zone: Asia/Kolkata',
  'Birth place: Mumbai',
];
const IDENTIFIERS = [
  'Mira', '1994', 'March 14', '14 March', '15:20', '3:20', '09:50', '5:30',
  'Mumbai', 'Maharashtra', 'Kolkata', '19.0', '19.1', '72.8', '72.9',
];

/** How long to keep listening after the last file is saved, so that something sent a while later is still seen. */
const LISTEN_AFTER_LAST_FILE_MS = 60_000;

/** What the page asked for, by who answered. */
interface Requests {
  /** Answered by the app's service worker, from files already on this device. */
  readonly kept: readonly string[];
  /** Everything else: it left this device, or tried to. */
  readonly sent: readonly string[];
}

/**
 * The app asks its own site if there is a newer version: every five minutes, and when the
 * network comes back, as it does in this test. That carries the time and nothing else.
 */
const asksForNewerVersion = (request: string, site: string): boolean =>
  request.startsWith(`GET ${site}/version.json?t=`) && /\?t=\d+$/.test(request);

interface SavedFile {
  readonly path: string;
  readonly name: string;
}

/** Listens from now on. The function it returns tells what the page has asked for so far. */
function recordRequests(context: BrowserContext): () => Promise<Requests> {
  const requests: Request[] = [];
  context.on('request', (request) => requests.push(request));
  return async () => {
    const kept: string[] = [];
    const sent: string[] = [];
    for (const request of requests.filter((candidate) => /^https?:/.test(candidate.url()))) {
      const response = await request.response();
      (response?.fromServiceWorker() ? kept : sent).push(`${request.method()} ${request.url()}`);
    }
    return { kept, sent };
  };
}

const exportButton = (page: Page): Locator => page.getByRole('button', { name: 'Download for an AI assistant' });
const downloadButton = (page: Page): Locator => page.getByRole('button', { name: 'Download the PDF' });

/** Open the dialog, do something in it, save the file, read where it went and close the dialog. */
async function saveFile(page: Page, saveAs: string, inDialog: () => Promise<unknown>): Promise<SavedFile> {
  await expect(exportButton(page)).toBeInViewport();
  await exportButton(page).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toHaveCSS('opacity', '1');
  await expect(downloadButton(page)).toBeInViewport();
  await inDialog();
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 180_000 }),
    downloadButton(page).click(),
  ]);
  const name = download.suggestedFilename();
  const path = resolve(OUT_DIR, saveAs);
  await download.saveAs(path);
  await expect(page.getByTestId('assistant-file-status')).toHaveText(`Saved as ${name}. Look in Downloads or Files.`);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  return { path, name };
}

/** The file as a program reads it: its text without the page footers, and the document details outside the text. */
async function readPdf(path: string): Promise<{ readonly text: string; readonly details: string }> {
  const [text, details] = await Promise.all([run('pdftotext', [path, '-']), run('pdfinfo', [path])]);
  const footer = new RegExp(`${FOOTER.footerNote} \\d+ / \\d+ ?`, 'gi');
  return {
    text: normalizePdfText(text.stdout).replace(footer, ''),
    details: details.stdout.replace(/^File size:.*$/m, ''),
  };
}

async function rowsOf(rows: Locator): Promise<readonly (readonly string[])[]> {
  return rows.evaluateAll((elements) =>
    elements.map((row) => [...row.querySelectorAll('td')].map((cell) => (cell.textContent ?? '').trim())),
  );
}

/** "23°06′" -> 23.1 */
function decimalDegrees(onScreen: string): number {
  const [degrees = 0, minutes = 0] = onScreen.split(/[°′]/).map(Number);
  return degrees + minutes / 60;
}

/** "Dec 30, 2029" -> "2029-12", the precision the file uses. */
const month = (onScreen: string): string => new Date(`${onScreen} UTC`).toISOString().slice(0, 'YYYY-MM'.length);

/** The report page's words for how a planet moves and stands, and the file's. */
const STATE_IN_FILE: Readonly<Record<string, string>> = { 'Retro (R)': ', retrograde', Combust: ', combust', '—': '' };

async function expectSamePlanets(page: Page, text: string): Promise<void> {
  const planets = await rowsOf(page.getByTestId('report-planet-table').locator('tbody tr'));
  expect(planets).toHaveLength(9);
  for (const [planet = '', sign, degree = '', house, star = '', , state = ''] of planets) {
    const [nakshatra, pada] = star.split(' · ');
    const inFile = new RegExp(
      `- ${planet.toLowerCase()}: ${sign} ([\\d.]+)° \\(${house}(?:st|nd|rd|th) house\\)((?:, \\w+)*) — nakshatra ${nakshatra} pada ${pada} `,
    ).exec(text);
    expect(inFile, `${planet} is in the file as it is on screen`).not.toBeNull();
    expect(Number(inFile?.[1])).toBeCloseTo(decimalDegrees(degree), 1);
    const states = inFile?.[2]?.match(/, (?:retrograde|combust)/g) ?? [];
    expect(states.join('')).toBe(state.split(', ').map((word) => STATE_IN_FILE[word]).join(''));
  }
}

interface Period {
  readonly lord: string;
  readonly span: string;
  readonly isRunning: boolean;
}

/** The rows of a table of periods. The page marks the running one with " ·". */
async function periodsIn(table: Locator): Promise<readonly Period[]> {
  const rows = await rowsOf(table.locator('tbody tr'));
  return rows.map(([lord = '', start = '', end = '']) => ({
    lord: lord.replace(' ·', '').toLowerCase(),
    span: `${month(start)} -> ${month(end)}`,
    isRunning: lord.endsWith(' ·'),
  }));
}

async function expectSamePeriods(page: Page, text: string): Promise<void> {
  const majors = await periodsIn(page.getByTestId('report-dasha-maha-table'));
  const running = majors.findIndex(({ isRunning }) => isRunning);
  expect(majors).toHaveLength(9);
  majors.forEach(({ lord, span }, index) => {
    const dates = index < running ? 'past' : `${span}, ${index === running ? 'current' : 'future'}`;
    expect(text).toContain(`- ${lord}: ${dates}.`);
  });
  const subPeriods = page.getByTestId('report-dasha-antars').filter({ has: page.locator('tr[aria-current="true"]') });
  for (const table of [subPeriods, page.getByTestId('report-dasha-pratyantars')]) {
    const parts = await periodsIn(table);
    expect(parts).toHaveLength(9);
    const list = parts.map(({ lord, span, isRunning }) => `${lord} ${span}${isRunning ? ' (current)' : ''}`);
    expect(text).toContain(`period: ${list.join('; ')}`);
  }
}

async function expectSameSky(page: Page, text: string): Promise<void> {
  const planets = await rowsOf(page.getByTestId('report-gochara-table').locator('tbody tr'));
  expect(planets).toHaveLength(9);
  for (const [planet, sign, , fromMoon, fromLagna, motion] of planets) {
    const line = `- ${planet}: ${sign} — house ${fromLagna} from Lagna, house ${fromMoon} from Moon`;
    expect(text.toLowerCase()).toContain(`${line}${motion === 'Retrograde' ? ', retrograde' : ''} - `.toLowerCase());
  }
}

/** The report page writes a yoga as "name (reason)", the file as "- name [grade] (planets: …): reason". */
const reasonOf = (onScreen: string): string => normalizePdfText(onScreen).replace(/^[^(]*\(/, '').slice(0, -1);

async function expectSameYogas(page: Page, text: string): Promise<void> {
  const yogas = await page.locator('.report-yoga-item').evaluateAll((items) =>
    items.map((item) => ({
      name: item.querySelector('.report-yoga-name')?.textContent ?? '',
      grade: item.querySelector('.report-yoga-grade')?.textContent ?? '',
    })),
  );
  expect(yogas.length).toBeGreaterThan(0);
  const lines = text.split(' - ');
  for (const { name, grade } of yogas) {
    const line = lines.find((each) => each.includes(`): ${reasonOf(name)}`)) ?? '';
    expect(line, `the file has the yoga "${name}"`).toContain(`[${grade}`);
    expect(name).toContain(line.slice(0, line.indexOf(' [')));
  }
  expect(text.match(/\[(?:strong|moderate|weak)\b/g)).toHaveLength(yogas.length);
}

interface DrawnButton {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  /** From the button's edge to its words. */
  readonly inset: number;
}

/** Where the report page draws its buttons: Download PDF, Download for an AI assistant, Back. */
async function toolbarButtons(page: Page): Promise<readonly [DrawnButton, DrawnButton, DrawnButton]> {
  const [first, second, third, ...more] = await page
    .getByTestId('report-toolbar')
    .getByRole('button')
    .evaluateAll((buttons) =>
      buttons.map((button) => {
        const words = document.createRange();
        words.selectNodeContents(button);
        const { left, right, top } = button.getBoundingClientRect();
        return { left, right, top, inset: words.getBoundingClientRect().left - left };
      }),
    );
  if (!first || !second || !third || more.length > 0) throw new Error('the report toolbar must have three buttons');
  return [first, second, third];
}

/** One straight column on a phone, one straight row of equal buttons on a desktop, and never over the chart a person is reading. */
async function expectToolbarInLine(page: Page): Promise<void> {
  await page.setViewportSize(PHONE);
  const [top, ...below] = await toolbarButtons(page);
  for (const { left, right } of below) expect({ left, right }).toEqual({ left: top.left, right: top.right });
  await page.getByTestId('report-planet-table').scrollIntoViewIfNeeded();
  await expect(page.getByTestId('report-toolbar')).not.toBeInViewport();
  await page.getByTestId('report-toolbar').scrollIntoViewIfNeeded();

  await page.setViewportSize(DESKTOP);
  const [first, second, third] = await toolbarButtons(page);
  for (const { top, inset } of [second, third]) {
    expect(top).toBe(first.top);
    expect(inset, 'a button is as wide as its own words, not as its help line').toBeCloseTo(first.inset, 1);
  }
  expect(third.left - second.right).toBeCloseTo(second.left - first.right);
}

test('a person can give their chart to an AI assistant without sending it from here', async ({ page, context, baseURL }) => {
  test.setTimeout(540_000);
  await mkdir(OUT_DIR, { recursive: true });
  const problems = watchBrowser(context, baseURL ?? '');
  await fakeThirdParties(context);
  await page.clock.setSystemTime(NOW);
  await page.setViewportSize(PHONE);
  await page.goto('/onboarding');
  await onboard(page, PERSON);
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated');

  // On a phone, in the first screen, with no network and no AI set up.
  await context.setOffline(true);
  await page.screenshot({ path: resolve(OUT_DIR, 'assistant-dashboard-phone.png') });
  const requests = recordRequests(context);
  const file = await saveFile(page, 'assistant-default.pdf', async () => {
    await page.screenshot({ path: resolve(OUT_DIR, 'assistant-dialog-phone.png') });
    await page.setViewportSize(SMALL_PHONE);
    await expect(downloadButton(page)).toBeInViewport({ ratio: 1 });
  });
  await context.setOffline(false);

  expect((await requests()).kept, 'the recorder must see the app load its own PDF code').not.toEqual([]);
  expect(file.name).toBe(FILE_NAME);
  const { text, details } = await readPdf(file.path);
  for (const identifier of IDENTIFIERS) {
    expect(text, `the default file must not say "${identifier}"`).not.toContain(identifier);
    expect(details, `the document details must not say "${identifier}"`).not.toContain(identifier);
  }

  // The real browser lays pages out with its own font metrics, so check them here too.
  const pdf = await inspectPdfWithPoppler(new Uint8Array(await readFile(file.path)));
  expect(a4ContentBoundViolations(pdf, FOOTER)).toEqual([]);
  expect(footerGeometryViolations(pdf, FOOTER)).toEqual([]);

  // The same facts as the report page, which shows what the engine returned.
  await page.setViewportSize(DESKTOP);
  await spaNavigate(page, '/report');
  await expect(page.getByTestId('report-document')).toBeVisible();
  await expectSamePlanets(page, text);
  await expectSamePeriods(page, text);
  await expectSameSky(page, text);
  await expectSameYogas(page, text);
  await expectToolbarInLine(page);

  // The report page makes the very same file, with the network on.
  const again = await saveFile(page, 'assistant-from-report.pdf', () =>
    page.screenshot({ path: resolve(OUT_DIR, 'assistant-dialog-desktop.png') }),
  );
  expect((await readFile(again.path)).equals(await readFile(file.path))).toBe(true);

  // Ticking the box is the only way the birth details get in.
  const identified = await saveFile(page, 'assistant-with-birth-details.pdf', () =>
    page.getByRole('checkbox', { name: 'Add my name, birth date, time and place' }).check(),
  );
  const shared = await readPdf(identified.path);
  for (const detail of BIRTH_DETAILS) expect(shared.text).toContain(detail);
  expect(identified.name, 'the file name never names the person').toBe(FILE_NAME_WITH_BIRTH_DETAILS);

  await page.waitForTimeout(LISTEN_AFTER_LAST_FILE_MS);
  const sent = (await requests()).sent.filter((request) => !asksForNewerVersion(request, baseURL ?? ''));
  expect(sent, 'from the first press on, nothing may be sent').toEqual([]);
  expectCleanBrowser(problems, 'assistant PDF');
});
