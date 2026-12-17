import { webkit, devices } from 'playwright'
import assert from 'node:assert/strict'
const browser = await webkit.launch()
try {
  const page = await browser.newPage({
    ...devices['iPhone 13'],
    viewport: { width: 390, height: 844 },
  })
  page.setDefaultTimeout(9000)
  page.on('pageerror', console.error)
  await page.goto('http://localhost:4184/Flip04/')
  await page.locator('.daily').waitFor()
  await page.locator('article[aria-hidden=false] .answer').nth(1).tap()
  await page.locator('.good').waitFor()
  await page.getByRole('button', { name: 'Zgłoś błąd' }).tap()
  await page.locator('textarea').waitFor()
  await page.getByRole('button', { name: 'Zamknij' }).tap()
  await page.locator('.hint').tap()
  await page.waitForTimeout(700)
  await page.getByRole('button', { name: 'Powiększ ilustrację' }).tap()
  await page.locator('.tools').waitFor()
  await page.reload()
  await page.locator('.daily').waitFor()
  assert.equal(await page.locator('.xp').textContent(), '10 XP')
  assert.match(
    await page.locator('article[aria-hidden=false] .tag').innerText(),
    /#2$/,
  )
  console.log('WebKit • dotyk, dialog, ilustracja, ponowne otwarcie i XP OK')
} finally {
  await browser.close()
}
