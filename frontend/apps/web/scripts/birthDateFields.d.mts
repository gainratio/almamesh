import type { Page } from '@playwright/test'

export function fillBirthDate(page: Page, isoDay: string): Promise<void>
