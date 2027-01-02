import type { Locator, Page } from '@playwright/test'

export function fillDate(fields: Locator, isoDay: string): Promise<void>
export function shownDate(fields: Locator): Promise<string>
export function fillBirthDate(page: Page, isoDay: string): Promise<void>
