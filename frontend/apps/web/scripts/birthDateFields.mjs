/**
 * Dates, as the browser gates fill them in: day, month and year. The fields are found by
 * their names, so this works in every language and in either order.
 */

/**
 * @param {import('playwright').Locator} fields what holds the three fields, such as one life event
 * @param {string} isoDay YYYY-MM-DD
 * @returns {Promise<void>}
 */
export async function fillDate(fields, isoDay) {
  const [year, month, day] = isoDay.split('-').map((digits) => String(Number(digits)))
  await fields.locator('[name="day"]').fill(day)
  await fields.locator('[name="month"]').selectOption(month)
  await fields.locator('[name="year"]').fill(year)
}

/**
 * The day the fields show, as YYYY-MM-DD.
 *
 * @param {import('playwright').Locator} fields
 * @returns {Promise<string>}
 */
export async function shownDate(fields) {
  const held = (part) => fields.locator(`[name="${part}"]`).inputValue()
  const [year, month, day] = [await held('year'), await held('month'), await held('day')]
  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
}

/**
 * The birth date, in setup and in Settings.
 *
 * @param {import('playwright').Page} page
 * @param {string} isoDay YYYY-MM-DD
 * @returns {Promise<void>}
 */
export async function fillBirthDate(page, isoDay) {
  await fillDate(page.getByTestId('birth-date-input'), isoDay)
}
