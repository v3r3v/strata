import { chromium } from 'playwright-core'
import fs from 'node:fs'
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  fs.mkdirSync('.qa', { recursive: true })
  const page = await browser.newPage()
  page.setDefaultTimeout(9000)
  page.on('pageerror', (err) => console.error(err))
  page.on('console', (msg) => {
    if (['error', 'warning'].includes(msg.type())) console.log(msg.text())
  })
  await page.goto('http://127.0.0.1:5174/', { waitUntil: 'domcontentloaded' })
  await page.locator('tbody').first().waitFor()
  await page.evaluate(() => document.fonts.ready)
  async function snap(name) {
    await page.screenshot({ path: '.qa/' + name + '.png', fullPage: true, animations: 'disabled' })
  }
  for (const width of [1440, 1280, 1024, 961, 960, 768, 681, 640, 390, 320]) {
    await page.setViewportSize({ width, height: width >= 1280 ? 950 : 844 })
    console.log(
      width,
      await page.evaluate(() => ({
        doc: document.documentElement.scrollWidth,
        height: document.documentElement.scrollHeight,
        overflow: [...document.querySelectorAll('main *,header *')]
          .filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 2 && !el.closest('thead'))
          .slice(0, 6)
          .map((el) => el.className + ' ' + (el.scrollWidth - el.clientWidth)),
        cols: [...document.querySelectorAll('tbody:first-of-type tr:nth-child(2) td')].map(
          (el) => el.offsetWidth,
        ),
      })),
    )
    if ([1440, 1280, 1024, 768, 390, 320].includes(width)) await snap('w' + width)
    if (width === 320) {
      await page.getByRole('button', { name: 'Focus on phase 2, Safety fundamentals' }).click()
      await page.screenshot({ path: '.qa/narrow-focus.png' })
      await page.getByRole('button', { name: 'Show all phases' }).click()
      await page.getByRole('button', { name: 'Move curriculum New Hire Essentials' }).click()
      await page.screenshot({ path: '.qa/narrow-menu.png' })
      await page.keyboard.press('Escape')
    }
    if (width === 390) {
      await page.getByRole('button', { name: 'Organization', exact: true }).click()
      await snap('mobile-org')
      await page.keyboard.press('Escape')
      await page.getByRole('button', { name: 'Add requirement', exact: true }).click()
      await snap('mobile-add')
      await page.keyboard.press('Escape')
      await page.getByText('New Hire Essentials', { exact: true }).click()
      await snap('mobile-inline')
      await page.getByText('New Hire Essentials', { exact: true }).click()
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.getByRole('button', { name: 'Actions for Warehouse Safety' }).click()
  await page.getByText('Add exception', { exact: true }).click()
  await snap('exception')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Manage phases' }).click()
  await snap('phases')
  await page.keyboard.press('Escape')
  await page.getByText('New Hire Essentials', { exact: true }).click()
  await snap('inline')
  await page.getByRole('button', { name: 'Actions for New Hire Essentials' }).click()
  await page.getByRole('button', { name: 'View details' }).click()
  await snap('curriculum')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Focus on phase 3, Hands-on training' }).click()
  await snap('focus')
  await page.keyboard.press('Control+k')
  await snap('quick-find')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Curriculum library' }).click()
  await snap('library')
  await page.getByRole('button', { name: 'New curriculum' }).click()
  await snap('create')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Activity log' }).click()
  await snap('activity')
  await page.getByRole('button', { name: 'Requirements', exact: true }).click()
  await page.locator('.node').first().click()
  await snap('company')
} finally {
  await browser.close()
}
