/**
 * The birth date, as the browser gates fill it in: day, month and year, in setup and in
 * Settings. The fields are found by what they ask for, so this works in every language
 * and in either order.
 */

/**
 * @param {import('playwright').Page} page
 * @param {string} isoDay YYYY-MM-DD
 * @returns {Promise<void>}
 */
export async function fillBirthDate(page, isoDay) {
  const [year, month, day] = isoDay.split('-').map((digits) => String(Number(digits)))
  const field = (part) => page.locator(`[data-testid="birth-date-input"] [autocomplete="bday-${part}"]`)
  await field('day').fill(day)
  await field('month').selectOption(month)
  await field('year').fill(year)
}
