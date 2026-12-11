import { test, expect } from '@playwright/test'

async function resetApp(page) {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
}

async function dismissPrimer(page) {
  await expect(page.getByText('Find a colour scheme that feels like home')).toBeVisible()
  await page.getByRole('button', { name: 'Start', exact: true }).click()
}

test.beforeEach(async ({ page }) => {
  await resetApp(page)
})

test('primer, search, room, scheme and Explore more colours happy path', async ({ page }) => {
  await dismissPrimer(page)
  await expect(page.getByRole('heading', { name: 'A colour you like' })).toBeVisible()

  await page.getByLabel('What colour are you thinking of?').fill('Hague')
  await expect(page.getByText('Hague Blue', { exact: true }).first()).toBeVisible()
  await page.getByRole('button', { name: 'Details for Hague Blue, Farrow & Ball' }).click()
  await page.getByRole('button', { name: 'Use in scheme' }).click()

  await expect(page.getByRole('heading', { name: 'Your room' })).toBeVisible()
  await page.getByRole('group', { name: 'Room type' }).getByRole('button', { name: 'Living room' }).click()
  await page.getByRole('button', { name: /North/ }).first().click()
  await page.getByRole('group', { name: /Are you keeping anything/ }).getByRole('button', { name: 'Yes' }).click()
  await expect(page.getByRole('heading', { name: "Things you're keeping" })).toBeVisible()
  await page.getByRole('button', { name: 'Add floor' }).click()
  const picker = page.getByRole('dialog', { name: 'Closest colour for your floor' })
  await picker.getByLabel('Filter colours').fill('Natural Hessian')
  await picker.getByRole('button', { name: /Natural Hessian/ }).click()
  await expect(page.getByText('Natural Hessian (Dulux)', { exact: false })).toBeVisible()

  await page.getByRole('button', { name: 'See my scheme' }).click()

  await expect(page.getByRole('heading', { name: 'Your scheme' })).toBeVisible()
  await expect(page.getByLabel('60-30-10 scheme')).toBeVisible()
  await page.getByRole('button', { name: 'Explore more colours', exact: true }).first().click()

  await expect(page.getByRole('heading', { name: 'Explore more colours' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Monochromatic' })).toBeVisible()
})

test('example scheme and browser Back and Forward', async ({ page }) => {
  await dismissPrimer(page)
  await page.getByRole('button', { name: 'See an example' }).first().click()
  await expect(page.getByRole('heading', { name: 'Example room scheme' })).toBeVisible()
  await expect(page.getByText('Example scheme', { exact: false }).first()).toBeVisible()

  const mainWall = page.getByLabel('60-30-10 scheme').getByRole('button').first()
  const before = await mainWall.textContent()
  await page.getByRole('button', { name: 'Get another example' }).click()
  await expect(page.getByRole('heading', { name: 'Example room scheme' })).toBeVisible()
  await expect(mainWall).not.toHaveText(before)

  await page.getByRole('navigation', { name: 'Progress' }).getByRole('button', { name: /Colour/ }).click()
  await expect(page).toHaveURL(/#colour$/)
  await page.goBack()
  await expect(page).toHaveURL(/#scheme$/)
  await page.goForward()
  await expect(page).toHaveURL(/#colour$/)
})

test('colour wall, removed house page, about and settings pages', async ({ page }) => {
  await dismissPrimer(page)

  await page.getByRole('button', { name: 'More options' }).click()
  await page.getByRole('button', { name: /^Filters/ }).click()
  await page.getByRole('button', { name: 'Paint-shop colour wall' }).click()
  await expect(page.getByRole('heading', { name: 'Paint-shop colour wall' })).toBeVisible()
  await page.getByRole('button', { name: 'Back to search' }).click()

  await page.getByRole('navigation', { name: 'Progress' }).getByRole('button', { name: /Scheme/ }).click()
  await expect(page.getByRole('button', { name: 'Choose a paint first' }).or(page.getByText('Choose a paint first.', { exact: false }))).toBeVisible()

  await page.goto('/#house')
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()

  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'About' }).click()
  await expect(page.getByRole('heading', { name: 'About' })).toBeVisible()

  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'Settings' }).click()
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
  await page.getByLabel('Expert mode').check()
  await expect(page.getByLabel('Expert mode')).toBeChecked()
})

test('inspector, compare tray, full screen and find similar', async ({ page }) => {
  await dismissPrimer(page)
  await page.getByLabel('What colour are you thinking of?').fill('Hague')

  await page.getByRole('button', { name: 'Details for Hague Blue, Farrow & Ball' }).click()
  await expect(page.getByRole('dialog', { name: 'Colour inspector' })).toBeVisible()

  await page.getByRole('button', { name: 'Find similar' }).click()
  await expect(page.getByRole('heading', { name: 'Find similar' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'From Farrow & Ball' }).getByRole('button')).toHaveCount(4)
  await expect(page.getByRole('region', { name: 'From other brands' }).getByRole('button')).toHaveCount(4)

  await page.getByRole('button', { name: 'Full screen' }).click()
  await expect(page.getByTestId('fullscreen')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('fullscreen')).toBeHidden()

  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Colour inspector' })).toBeHidden()

  await page.getByRole('button', { name: /^Details for / }).first().click()
  await page.getByRole('button', { name: 'Compare', exact: true }).click()
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(page.getByRole('complementary', { name: 'Compare tray' })).toBeVisible()
  await page.getByRole('button', { name: 'Clear' }).click()
  await expect(page.getByRole('complementary', { name: 'Compare tray' })).toBeHidden()
})

test('mobile: room questions lead to the scheme, thumb bar offers Explore', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Mobile-only thumb bar')
  await dismissPrimer(page)
  await page.getByLabel('What colour are you thinking of?').fill('Red 03')
  await page.getByText('Red 03', { exact: true }).first().click()

  await expect(page.getByRole('heading', { name: 'Your room' })).toBeVisible()
  await expect(page.getByTestId('thumb-bar')).toBeHidden()
  await page.getByRole('group', { name: 'Room type' }).getByRole('button', { name: 'Living room' }).click()
  await page.getByRole('button', { name: /South\s*S/ }).click()
  await page.getByRole('button', { name: 'See my scheme' }).click()
  await expect(page.getByRole('heading', { name: 'Your scheme' })).toBeVisible()
  await page.getByTestId('thumb-bar').getByRole('button', { name: 'Explore more colours' }).click()
  await expect(page.getByRole('heading', { name: 'Explore more colours' })).toBeVisible()
})

test('unknown hash never leaves a blank page', async ({ page }) => {
  await page.goto('/#does-not-exist')
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
  await page.getByRole('main').getByRole('button', { name: 'Find a colour' }).click()
  await expect(page).toHaveURL(/#colour$/)
})

test('scheme compass, lock, rework and method tooltips', async ({ page }) => {
  await page.evaluate(() => { localStorage.setItem('pc-main', 'farrow-ball-hague-blue'); localStorage.setItem('pc-primer', '1') })
  await page.goto('/#scheme')
  await page.reload()
  const tiles = page.locator('[data-role]')
  await expect(tiles).toHaveCount(7)

  await page.getByRole('radio', { name: 'North-facing' }).click()
  await expect(page.getByRole('radio', { name: 'North-facing' })).toHaveAttribute('aria-checked', 'true')
  await expect(page.getByText('North-facing.')).toBeVisible()

  const secondary = page.getByRole('button', { name: /^Other walls 30%: / })
  const before = await secondary.getAttribute('aria-label')
  await page.getByRole('button', { name: 'Lock other walls 30%' }).click()
  await page.getByRole('button', { name: 'Rework unlocked colours' }).click()
  await expect(page.getByText('Method 1 of 6', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: /Try the next method/ }).click()
  await expect(secondary).toHaveAttribute('aria-label', before)

  const tip = page.getByRole('button', { name: 'About how accent 10% was chosen' })
  await tip.hover()
  await expect(page.locator('#why-accent')).toBeVisible()
  await expect(page.locator('#why-accent')).toContainText('Analogous')
})
