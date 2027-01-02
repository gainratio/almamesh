#!/usr/bin/env node

/**
 * Production-preview probe: AlmaMesh must not go blank when the browser
 * blocks site storage.
 *
 * Safari with "Block all cookies" (Settings > Advanced) makes the Web Storage
 * getters THROW: reading `window.localStorage` raises
 * `SecurityError: The operation is insecure.`, IndexedDB.open() and OPFS
 * getDirectory() refuse too. On 2026-10-01 a module-init read of
 * `globalThis.localStorage` threw while the entry chunk evaluated, React never
 * mounted, and every app route rendered an empty page in Safari. Playwright's
 * WebKit allows storage by default, so the existing WebKit lane never saw it.
 *
 * This script reproduces that browser state with an init script, then
 * requires: no uncaught page error anywhere, the public pages rendered as
 * usual, a word on / for people who saved a chart here before, and a visible
 * explanation on /onboarding and /dashboard and after starting a chart. "Check
 * again" must load the page again in the chosen language. A control pass with
 * storage allowed requires the normal onboarding form, no notice, and no page
 * errors.
 *
 * `--journey` additionally onboards for real and requires the dashboard chart
 * (persistent profile). Dagger passes it to the Chromium run only: Linux
 * Playwright WebKit has no working OPFS even in a persistent profile
 * (UnknownError, see verify-sqlite-memory.mjs), so the chart can never load
 * there. macOS WebKit passes it. The owner of that chart then comes back twice:
 * while the browser blocks storage, and while SQLite cannot start. Once that is
 * repaired, one press must open their own chart, never the setup form.
 *
 * A second realm refuses ONLY the Origin Private File System while
 * localStorage and IndexedDB keep working: Safari Private Browsing, older iOS,
 * some embedded WebViews, and every throwaway Playwright WebKit context. Rule
 * 2026-10-11: the app runs on SQLite in memory there and says so (no block
 * screen, never IndexedDB). --journey also requires the dashboard chart.
 *
 * STORAGE_BLOCKED_SCREENSHOT_DIR=<dir> saves the landing page and both block
 * screens as PNGs.
 *
 * Usage:
 *   node scripts/verify-storage-blocked.mjs http://127.0.0.1:4200 --browser=webkit
 *   node scripts/verify-storage-blocked.mjs http://127.0.0.1:4199 --browser=chromium --journey
 */

import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { chromium, webkit } from '@playwright/test'
import { fillBirthDate } from './birthDateFields.mjs'
import { passOnboardingAiStep } from './onboardingAiStep.mjs'

const BASE_URL = process.argv.find((argument) => /^https?:\/\//.test(argument))
  ?? 'http://127.0.0.1:4199'
const BROWSER_NAME = process.argv.find((argument) => argument.startsWith('--browser='))
  ?.slice('--browser='.length) ?? 'webkit'
const RUN_JOURNEY = process.argv.includes('--journey')
const BROWSERS = { chromium, webkit }

function invariant(condition, message) {
  if (!condition) throw new Error(message)
}

/**
 * A tab with this name is repaired. The faults below read it only while a page
 * loads, as Chromium does with a changed setting. A name outlives a reload even
 * where every kind of storage is refused.
 */
const REPAIRED = 'repaired'

/**
 * Runs in the page before any app script: Safari's "Block all cookies" realm,
 * and BroadcastChannel, which only Firefox refuses.
 */
function blockSiteStorage(repaired) {
  if (window.name === repaired) return
  const refuse = (message) => new globalThis.DOMException(message, 'SecurityError')
  for (const name of ['localStorage', 'sessionStorage']) {
    Object.defineProperty(window, name, {
      configurable: true,
      get() {
        throw refuse('The operation is insecure.')
      },
    })
  }
  globalThis.IDBFactory.prototype.open = function open() {
    throw refuse('IDBFactory.open() called in an invalid security context')
  }
  if (typeof globalThis.StorageManager !== 'undefined') {
    globalThis.StorageManager.prototype.getDirectory = function getDirectory() {
      return Promise.reject(refuse('Context not access storage'))
    }
  }
  globalThis.BroadcastChannel = function BroadcastChannel() {
    throw refuse('The operation is insecure.')
  }
}

/** Runs before any app script: storage is allowed, but SQLite cannot start. */
function refuseSqlite(repaired) {
  if (window.name !== repaired) delete globalThis.Worker
}

const ONBOARDED_NAME = 'Reference Native'

/** Runs before any app script: OPFS refuses, as in a Safari private window. */
function refuseOpfs() {
  if (typeof globalThis.StorageManager === 'undefined') return
  globalThis.StorageManager.prototype.getDirectory = function getDirectory() {
    return Promise.reject(new globalThis.DOMException(
      'The operation failed for an unknown transient reason (e.g. out of memory).',
      'UnknownError',
    ))
  }
}

/** The block screen must never claim AlmaMesh uses cookies (it doesn't). */
const COOKIE_CLAIM = /\b(we|almamesh)\s+(use|uses|store|stores|set|sets)\s+cookies\b/i
const PERMISSION_COPY = /permission to store data on this device/i

/** How long the block screen (or, OPFS refused, the in-memory notice) may take to appear. */
const BLOCK_SCREEN_BUDGET_MS = 20_000

/** They need no storage, so they must render while it is blocked. */
const PUBLIC_PATHS = ['/', '/welcome', '/free-kundli', '/privacy']

/** React rendered the page. The prerendered HTML it replaces has no React keys. */
async function waitForReact(page) {
  await page.waitForFunction(
    () => Object.keys(document.querySelector('h1') ?? {}).some((key) => key.startsWith('__react')),
    undefined,
    { timeout: BLOCK_SCREEN_BUDGET_MS },
  )
}

/** Assert the block screen is the whole story: clear copy, numbered steps, both buttons. */
async function expectBlockScreen(page, label) {
  const notice = page.getByTestId('storage-blocked-notice')
  await notice.waitFor({ state: 'visible', timeout: BLOCK_SCREEN_BUDGET_MS }).catch(() => undefined)
  const screen = (await page.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 400)
  invariant(await notice.isVisible(), `${label}: no storage-blocked screen within ${BLOCK_SCREEN_BUDGET_MS} ms: ${screen}`)
  const text = await notice.innerText()
  invariant(PERMISSION_COPY.test(text), `${label}: the screen does not say AlmaMesh needs permission to store data: ${text}`)
  invariant(!COOKIE_CLAIM.test(text), `${label}: the screen claims AlmaMesh uses cookies: ${text}`)
  const steps = await notice.locator('ol li').count()
  invariant(steps >= 2, `${label}: expected numbered steps for this browser, found ${steps}`)
  invariant(await page.getByTestId('storage-allow-button').isVisible(), `${label}: no "Allow storage" button`)
  invariant(await page.getByTestId('storage-check-again-button').isVisible(), `${label}: no "Check again" button`)
  invariant(!(await page.getByTestId('name-input').isVisible().catch(() => false)), `${label}: the app ran behind the block screen`)
  const browserBranch = await notice.locator('[data-browser]').first().getAttribute('data-browser').catch(() => null)
  return { reason: await notice.getAttribute('data-reason'), browserBranch, steps }
}

async function typeSections(page, testId, digits, trailing) {
  await page.locator(`[data-testid="${testId}"] [role="spinbutton"]`).first().click()
  await page.keyboard.type(digits, { delay: 50 })
  if (trailing) await page.keyboard.type(trailing, { delay: 50 })
}

/** The real onboarding journey (mirrors e2e/live/liveJourney.ts generateChart). */
async function onboard(page) {
  await page.getByTestId('name-input').fill(ONBOARDED_NAME)
  await page.getByTestId('next-button').click()
  await fillBirthDate(page, '1988-08-08')
  await page.getByTestId('next-button').click()
  await page.getByTestId('location-search-input').fill('Bengaluru')
  await page.locator('[role="option"]').first().click()
  await page.getByTestId('next-button').click()
  await typeSections(page, 'birth-time-input', '0644', 'a')
  await page.getByTestId('confidence-option-exact').click()
  await page.getByTestId('next-button').click()
}

/**
 * STORAGE_BLOCKED_CPU_THROTTLE=6 slows Chromium's CPU 6x (CDP), the budget
 * phone this product targets. The 2026-10-02 release lost birth-date
 * keystrokes only under load; this knob reproduces that on a fast laptop.
 */
const CPU_THROTTLE = Number(process.env.STORAGE_BLOCKED_CPU_THROTTLE ?? '1')

async function visit(context, path, fault) {
  const page = await context.newPage()
  if (fault) await page.addInitScript(fault, REPAIRED)
  if (CPU_THROTTLE > 1 && BROWSER_NAME === 'chromium') {
    const cdp = await context.newCDPSession(page)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU_THROTTLE })
  }
  const pageErrors = []
  page.on('pageerror', (error) => pageErrors.push(`${path}: ${error.message}`))
  const response = await page.goto(new URL(path, BASE_URL).href, { waitUntil: 'load' })
  invariant(response?.ok(), `${path} navigation failed with HTTP ${response?.status() ?? 'none'}`)
  return { page, pageErrors }
}

/** WebKit on macOS keeps site data outside the profile, so the chart of an earlier run is still there. */
async function forgetEarlierRun(context) {
  const page = await context.newPage()
  await page.goto(new URL('/robots.txt', BASE_URL).href)
  await page.evaluate(async () => {
    const root = await navigator.storage.getDirectory()
    const names = await Array.fromAsync(root.keys())
    await Promise.all(names.map((name) => root.removeEntry(name, { recursive: true })))
  })
  await page.close()
}

/** "Check again" loads the page again. Nothing can store the chosen language, so the address must carry it. */
async function checkAgainInHindi(context) {
  const { page, pageErrors } = await visit(context, '/')
  await waitForReact(page)
  await page.getByTestId('landing-language-select').selectOption('hi')
  await page.getByTestId('hero-cta').click()
  await page.getByTestId('storage-check-again-button').click()
  await page.getByTestId('storage-still-blocked').waitFor({ state: 'visible', timeout: BLOCK_SCREEN_BUDGET_MS })
  const language = await page.evaluate(() => document.documentElement.lang)
  invariant(language === 'hi', `"Check again" turned the page from Hindi into "${language}"`)
  return pageErrors
}

/** The fault is repaired. One press must open the visitor's own chart. */
async function expectOwnChart(page, button, label) {
  await page.evaluate((repaired) => { window.name = repaired }, REPAIRED)
  await button.click()
  const chart = page.getByTestId('chart-visualization').first()
  const setupForm = page.getByTestId('name-input')
  await chart.or(setupForm).waitFor({ state: 'visible', timeout: 60_000 }).catch(() => undefined)
  invariant(!(await setupForm.isVisible()), `${label}: the owner of a saved chart got the setup form`)
  invariant(await chart.isVisible(), `${label}: one press did not open the saved chart`)
  const identity = await page.getByTestId('identity-strip').innerText()
  invariant(identity.includes(ONBOARDED_NAME), `${label}: this is not the saved chart: ${identity}`)
}

/** The owner of a saved chart presses "Check again" too early, then allows storage. */
async function returnWhileBlocked(context) {
  const { page, pageErrors } = await visit(context, '/', blockSiteStorage)
  await waitForReact(page)
  await page.getByTestId('hero-cta').click()
  const checkAgain = page.getByTestId('storage-check-again-button')
  await checkAgain.click()
  await page.getByTestId('storage-still-blocked').waitFor({ state: 'visible', timeout: BLOCK_SCREEN_BUDGET_MS })
  await expectOwnChart(page, checkAgain, 'storage blocked, then allowed')
  return pageErrors
}

/** The owner of a saved chart finds the landing page, which says their data cannot be opened. */
async function returnWhileUnavailable(context) {
  const { page, pageErrors } = await visit(context, '/', refuseSqlite)
  await waitForReact(page)
  invariant(await page.getByTestId('hero-cta').isVisible(), 'SQLite cannot start: the landing page is gone')
  const refresh = page.getByTestId('database-unavailable-notice').getByRole('button')
  invariant(await refresh.isVisible(), 'SQLite cannot start: the landing page does not say so')
  await expectOwnChart(page, refresh, 'SQLite could not start, then could')
  return pageErrors
}

const browserType = BROWSERS[BROWSER_NAME]
invariant(browserType, `unsupported browser ${BROWSER_NAME}; use chromium or webkit`)
const browser = await browserType.launch({ headless: true })
try {
  const blocked = await browser.newContext({ serviceWorkers: 'block' })
  await blocked.addInitScript(blockSiteStorage)

  for (const path of PUBLIC_PATHS) {
    const visited = await visit(blocked, path)
    const rendered = await waitForReact(visited.page).then(() => true, () => false)
    invariant(visited.pageErrors.length === 0, `blocked storage threw on ${path}: ${visited.pageErrors.join(' | ')}`)
    invariant(rendered, `${path} never rendered while storage was blocked`)
    invariant(!(await visited.page.getByTestId('storage-blocked-notice').isVisible()), `${path} showed the block screen instead of the page`)
    if (process.env.STORAGE_BLOCKED_SCREENSHOT_DIR && path === '/') {
      await visited.page.screenshot({
        path: join(process.env.STORAGE_BLOCKED_SCREENSHOT_DIR, `block-all-landing-${BROWSER_NAME}.png`),
      })
    }
  }

  const landing = await visit(blocked, '/')
  await waitForReact(landing.page)
  invariant(await landing.page.getByTestId('hero-storage-blocked').isVisible(), '/ does not say why a chart saved here before is missing')
  await landing.page.getByTestId('hero-cta').click()
  await expectBlockScreen(landing.page, 'block-all: starting a chart from /')
  const blockedErrors = [...landing.pageErrors, ...await checkAgainInHindi(blocked)]
  invariant(blockedErrors.length === 0, `blocked storage threw when starting a chart: ${blockedErrors.join(' | ')}`)

  for (const path of ['/onboarding', '/dashboard']) {
    const visited = await visit(blocked, path)
    const notice = visited.page.getByTestId('storage-blocked-notice')
    await notice.waitFor({ state: 'visible', timeout: 15_000 }).catch(() => undefined)
    invariant(visited.pageErrors.length === 0, `blocked storage threw on ${path}: ${visited.pageErrors.join(' | ')}`)
    invariant(await notice.isVisible(), `${path} showed no storage-blocked notice (blank page?)`)
    const shown = await expectBlockScreen(visited.page, `block-all ${path}`)
    if (process.env.STORAGE_BLOCKED_SCREENSHOT_DIR && path === '/onboarding') {
      await visited.page.screenshot({
        path: join(process.env.STORAGE_BLOCKED_SCREENSHOT_DIR, `block-all-${BROWSER_NAME}.png`),
        fullPage: true,
      })
    }
    console.log(`storage-blocked: block-all ${path} -> ${JSON.stringify(shown)}`)
  }
  await blocked.close()

  // CONTRACT REVERSED AGAIN (2026-10-12, AGENTS.md: "If OPFS is refused, fall
  // back to in-memory SQLite with an honest notice"). From 2026-10-05 this realm
  // required the block screen. OPFS refused (Safari Private Browsing) now runs
  // the app on SQLite in memory: no block screen, the "not saving" notice, the
  // onboarding form, no IndexedDB, no page errors. --journey also onboards and
  // requires the dashboard chart (engine cache in memory too).
  const refused = await browser.newContext({ serviceWorkers: 'block' })
  await refused.addInitScript(refuseOpfs)
  try {
    const visited = await visit(refused, '/onboarding')
    const started = Date.now()
    const notice = visited.page.getByTestId('in-memory-storage-notice')
    await notice.waitFor({ state: 'visible', timeout: BLOCK_SCREEN_BUDGET_MS }).catch(() => undefined)
    const seconds = ((Date.now() - started) / 1000).toFixed(1)
    const screen = (await visited.page.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 400)
    invariant(await notice.isVisible(), `OPFS refused: no in-memory notice within ${BLOCK_SCREEN_BUDGET_MS} ms: ${screen}`)
    invariant(/not saving your data/i.test(await notice.innerText()), `OPFS refused: the notice does not say data is not saved: ${await notice.innerText()}`)
    await visited.page.getByTestId('name-input').waitFor({ state: 'visible', timeout: 30_000 })
    invariant(!(await visited.page.getByTestId('storage-blocked-notice').isVisible()), 'OPFS refused: the block screen walled the app')
    if (process.env.STORAGE_BLOCKED_SCREENSHOT_DIR) {
      await visited.page.screenshot({
        path: join(process.env.STORAGE_BLOCKED_SCREENSHOT_DIR, `opfs-refused-${BROWSER_NAME}.png`),
        fullPage: true,
      })
    }
    if (RUN_JOURNEY) {
      await onboard(visited.page)
      await passOnboardingAiStep(visited.page, { timeout: 60_000 })
      await visited.page.getByTestId('chart-visualization').first().waitFor({ state: 'visible', timeout: 60_000 })
      invariant(await notice.isVisible(), 'OPFS refused: the notice disappeared on the dashboard')
    }
    const databases = await visited.page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name))
    invariant(databases.length === 0, `OPFS refused: IndexedDB databases were created: ${JSON.stringify(databases)}`)
    invariant(visited.pageErrors.length === 0, `OPFS refused: page errors: ${visited.pageErrors.join(' | ')}`)
    console.log(`storage-blocked: ${BROWSER_NAME} OPFS refused -> in-memory SQLite + notice in ${seconds}s${RUN_JOURNEY ? ', dashboard chart rendered' : ''}`)
  } finally {
    await refused.close()
  }

  // Playwright's Linux WebKit port exposes document OPFS in a persistent
  // context, but not functional OPFS inside SQLite's nested Worker. It is not
  // a Safari durability oracle. Chromium exercises this control in Linux CI;
  // real macOS WebKit exercises it locally. Both Linux WebKit blocked/fallback
  // realms above still run.
  const canProveDurableStorage = BROWSER_NAME !== 'webkit' || process.platform !== 'linux'
  if (canProveDurableStorage) {
    const profile = mkdtempSync(join(tmpdir(), 'almamesh-storage-allowed-'))
    const allowed = await browserType.launchPersistentContext(profile, { headless: true })
    try {
      await forgetEarlierRun(allowed)
      const control = await visit(allowed, '/onboarding')
      await control.page.getByTestId('name-input').waitFor({ state: 'visible', timeout: 30_000 })
      invariant(
        !(await control.page.getByTestId('storage-blocked-notice').isVisible()),
        'storage-blocked notice shown although storage is allowed',
      )
      invariant(
        !(await control.page.getByTestId('storage-check-again-button').isVisible()),
        'storage block controls shown although storage is allowed',
      )
      if (RUN_JOURNEY) {
        await onboard(control.page)
        await passOnboardingAiStep(control.page, { timeout: 60_000 })
        await control.page.getByTestId('identity-strip').waitFor({ state: 'visible', timeout: 60_000 })
        await control.page.getByTestId('chart-visualization').first().waitFor({ state: 'visible', timeout: 30_000 })
        control.pageErrors.push(...await returnWhileBlocked(allowed), ...await returnWhileUnavailable(allowed))
        console.log(`storage-blocked: ${BROWSER_NAME} opens the saved chart again after a block and after a failed start`)
      }
      invariant(control.pageErrors.length === 0, `control run threw: ${control.pageErrors.join(' | ')}`)
    } finally {
      await allowed.close()
      rmSync(profile, { recursive: true, force: true })
    }
  } else {
    console.log('storage-blocked: skipped Linux WebKit durable-storage control (nested-Worker OPFS unsupported)')
  }

  console.log(`storage-blocked: ${BROWSER_NAME} renders ${PUBLIC_PATHS.join(' ')}, explains /onboarding + /dashboard when blocked, ${canProveDurableStorage ? (RUN_JOURNEY ? 'renders the dashboard chart' : 'renders onboarding') : 'leaves durable-storage proof to a supported engine'}, no page errors`)
} finally {
  await browser.close()
}
