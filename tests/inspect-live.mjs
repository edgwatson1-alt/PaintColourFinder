import { chromium } from '@playwright/test'
import { writeFileSync } from 'node:fs'

const browser = await chromium.launch({ headless: false })
const page = await browser.newPage()
await page.goto('http://127.0.0.1:5173')
await page.evaluate(() => localStorage.clear())
await page.reload()
await page.getByRole('button', { name: 'Start', exact: true }).click()
await page.getByLabel('Search by name or number').fill('Hague')
const gridCount = await page.locator('.swatch').count()
const gridText = await page.locator('.paint-grid').innerText().catch(() => 'NO_GRID')
writeFileSync('e2e-search.txt', `count=${gridCount}\n${gridText}`)
await page.screenshot({ path: 'e2e-search.png' })
await browser.close()
