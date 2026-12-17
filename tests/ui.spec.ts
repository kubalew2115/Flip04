import { test, expect, type Page } from '@playwright/test'
import { fresh, question, firstId, profile } from '../src/model'
const slide = 'article[aria-hidden=false]'
async function shot(p: Page, name: string) {
  await p.waitForTimeout(550)
  await p.screenshot({ path: 'test-results/' + name + '.png' })
}
test('widoki', async ({ page: p }) => {
  await p.goto('./')
  await p.waitForSelector('.daily')
  for (const [width, height] of [
    [1366, 768],
    [360, 740],
    [390, 844],
    [430, 932],
    [768, 1024],
    [1920, 1080],
  ]) {
    await p.setViewportSize({ width, height })
    await shot(p, String(width))
    const area = await p
      .locator(slide)
      .evaluate((el) => [
        el.clientWidth - el.scrollWidth,
        el.clientHeight - el.scrollHeight,
      ])
    expect(area).toEqual([0, 0])
    expect(
      await p
        .locator('nav')
        .evaluate((el) =>
          Math.abs(el.getBoundingClientRect().bottom - innerHeight),
        ),
    ).toBeLessThan(1)
  }
})
const answer = (i: number) => slide + ' .answer:nth-child(' + i + ')'
const button = (p: Page, name: string) =>
  p.getByRole('button', { name, exact: true })
async function setup(p: Page) {
  await p.setViewportSize({ width: 360, height: 740 })
  await p.goto('./')
  await p.waitForSelector('.daily')
}
async function swipe(p: Page, from: number, to: number, x = 166, settle = 500) {
  const session = await p.context().newCDPSession(p)
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', y: number) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
    })
  await touch('touchStart', from)
  for (let i = 1; i <= 6; i++)
    await touch('touchMove', from + ((to - from) * i) / 6)
  await touch('touchEnd', to)
  await session.detach()
  await p.waitForTimeout(settle)
}
test('gesty, odpowiedź, zapis, ponowne otwarcie i tryb offline', async ({
  page: p,
}) => {
  await setup(p)
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await p.reload()
  await button(p, 'Zapisz pytanie').tap()
  await p.locator(answer(2)).tap()
  await p.locator(answer(2)).tap({ force: true })
  await p.locator(answer(3)).tap({ force: true })
  await expect(p.locator('.xp')).toHaveText('10 XP')
  await shot(p, 'good')
  await swipe(p, 480, 465)
  await expect(p.locator(slide + ' .tag')).toContainText('#' + firstId)
  await swipe(p, 510, 220, 9)
  await expect(p.locator(slide + ' .tag')).toHaveText(
    'Pytanie #' + (profile === 'private' ? 1 : 2),
  )
  await shot(p, 'picture')

  await button(p, 'Powiększ ilustrację').tap()
  await p.waitForTimeout(500)

  await button(p, 'Powiększ').tap()
  await shot(p, 'zoom')
  await button(p, 'Zamknij').tap()
  await p.locator(answer(1)).tap()
  await shot(p, 'bad')
  await p.keyboard.press('ArrowUp')
  await expect(p.locator(slide + ' .good')).toHaveCount(1)
  await p.context().setOffline(true)
  await p.reload()
  await expect(p.locator('.xp')).toHaveText('10 XP')
  await expect(button(p, 'Zapisz pytanie')).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await p.keyboard.press('ArrowDown')
  await expect(p.locator(slide + ' .bad')).toHaveCount(1)
  expect(
    await p
      .locator(slide + ' .picture img')
      .evaluate((img: HTMLImageElement) => img.naturalWidth),
  ).toBeGreaterThan(0)
  const images = await p.evaluate(async () => {
    let n = 0
    for (const k of await caches.keys())
      n += (await (await caches.open(k)).keys()).filter((r) =>
        r.url.includes('/images/'),
      ).length
    return n
  })
  expect(images).toBe(profile === 'private' ? 154 : 1)
  await button(p, 'Statystyki').tap()
  await shot(p, 'stats')
  await button(p, 'Zapisane').tap()
  await expect(p.locator(slide + ' .tag')).toContainText(String(firstId))
})
test('egzamin, pomijanie, zmiana, historia', async ({ page: p }) => {
  await setup(p)
  await button(p, 'Ustawienia').tap()
  await shot(p, 'settings')
  await button(p, 'Egzamin próbny').tap()
  await button(p, 'Rozpocznij egzamin').tap()
  await p.keyboard.press('2')
  await p.keyboard.press('4')
  await shot(p, 'exam')
  expect((await p.locator('main>.bar').boundingBox())!.height).toBeLessThan(12)
  await p.keyboard.press('ArrowDown')
  await p.keyboard.press('ArrowDown')
  await p.reload()
  await p.locator('.time').first().click()
  await shot(p, 'map')
  await button(p, '1').click()
  await expect(p.locator(answer(4))).toHaveClass(/chosen/)
  await expect(p.locator('.good,.bad')).toHaveCount(0)
  await button(p, 'Zakończ').click()
  await expect(p.locator('dialog')).toContainText('39')
  await button(p, 'Zakończ i sprawdź wynik').click()
  await shot(p, 'result')
  await expect(p.locator('dialog')).toContainText('Niezaliczony')
  await button(p, 'Zamknij').click()
  await p.reload()
  await button(p, 'Statystyki').click()
  await expect(p.locator('section .item').first()).toContainText('/40')
})
test('długie pytania, import, eksport, przewijanie', async ({ page: p }) => {
  await setup(p)
  const s = fresh()
  const long = profile === 'private' ? [447, 189] : [34, 43]
  if (profile === 'pages') await p.setViewportSize({ width: 360, height: 580 })
  s.home.cards = [...long, firstId, 2].map((id) => ({ id }))
  await button(p, 'Statystyki').click()
  await p.locator('input').setInputFiles({
    name: 'test.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(s)),
  })
  await button(p, 'Zastąp postępy').click()
  for (const id of long) {
    await expect(p.locator(slide + ' h1')).toHaveText(question(id).text)
    await shot(p, 'long' + id)
    await swipe(p, 430, 130)
    await expect(p.locator(slide + ' .tag')).toContainText('#' + id)
    expect(
      await p.locator(slide).evaluate((el) => el.scrollTop),
    ).toBeGreaterThan(0)
    await p.locator(slide).evaluate((el) => (el.scrollTop = el.scrollHeight))
    await shot(p, 'bottom' + id)
    await expect(p.locator(answer(4))).toBeInViewport()
    await swipe(p, 430, 130)
  }
  await expect(p.locator(slide + ' .tag')).toContainText(String(firstId))
  await swipe(p, 260, 440)
  await expect(p.locator(slide + ' .tag')).toContainText(String(long[1]))
  await button(p, 'Statystyki').click()
  const download = p.waitForEvent('download')
  await button(p, 'Eksport').click()
  expect((await download).suggestedFilename()).toMatch(/Flip04/)
})
test('kółko, szybkie przejścia, podsumowanie', async ({ page: p }) => {
  await setup(p)
  await p.mouse.move(150, 300)
  for (let i = 0; i < 5; i++) await p.mouse.wheel(0, 100)
  await expect(p.locator(slide + ' .tag')).toHaveText(
    'Pytanie #' + (profile === 'private' ? 1 : 2),
  )
  await p.keyboard.press('ArrowUp')
  for (let i = 0; i < 10; i++) {
    const id = +(await p.locator(slide + ' .tag').innerText()).split('#')[1]
    await p.keyboard.press(String('ABCD'.indexOf(question(id).correct) + 1))
    if (i < 9) await p.keyboard.press('ArrowDown')
  }
  await expect(p.locator('dialog')).toContainText('10/10')
  await shot(p, 'round')
  await button(p, 'Kontynuuj').click()
  await expect(p.locator('.xp')).toHaveText('100 XP')
  await expect(p.locator('article')).toHaveCount(3)
})

test('koniec czasu po uśpieniu', async ({ page: p }) => {
  await p.clock.install()
  await setup(p)
  await button(p, 'Ustawienia').click()
  await button(p, 'Egzamin próbny').click()
  await button(p, 'Rozpocznij egzamin').click()
  await expect(p.locator('.time')).toHaveCount(2)
  await p.clock.fastForward(3601000)
  await expect(p.locator('dialog')).toContainText('Niezaliczony')
  await expect(p.locator('dialog')).toContainText('Pominięte 40')
})
test('zgłoszenia, tryby i powtórki', async ({ page: p }) => {
  await setup(p)
  await button(p, 'Zgłoś błąd').tap()
  await p.locator('textarea').fill('Kontrola treści')
  await button(p, 'Zapisz zgłoszenie').click()
  await p.reload()
  await button(p, 'Ustawienia').click()
  await p.getByText('Zgłoszenia lokalne').click()
  await expect(p.locator('dialog')).toContainText('Kontrola treści')
  await button(p, 'Zamknij').click()
  await button(p, 'Dla Ciebie').click()
  await shot(p, 'modes')
  await button(p, 'Zamknij').click()
  await p.keyboard.press('1')
  await p.locator('nav').getByText('Powtórki').click()
  await shot(p, 'review')
  await p.getByText('Tylko błędne').click()
  await expect(p.locator(slide + ' .tag')).toContainText(String(firstId))
  await p.keyboard.press('2')
  await expect(p.locator('.xp')).toContainText('10 XP')
})

test('Pages • zakres PWA, ścieżki i odświeżenie statystyk', async ({
  page: p,
}) => {
  const requests: string[] = []
  p.on('request', (req) => requests.push(req.url()))
  await setup(p)
  const scope = await p.evaluate(
    async () => (await navigator.serviceWorker.ready).scope,
  )
  expect(new URL(scope).pathname).toBe('/Flip04/')
  await button(p, 'Statystyki').click()
  await p.reload()
  await expect(p.locator('.page h2')).toHaveText('Statystyki')
  await p.context().setOffline(true)
  await p.reload()
  await expect(p.locator('.page h2')).toHaveText('Statystyki')
  expect(requests.filter((u) => !u.startsWith(scope))).toEqual([])
})

test('motyw jasny i ciemny • restart, ustawienia, statystyki', async ({
  page: p,
}) => {
  await setup(p)
  await p.setViewportSize({ width: 390, height: 844 })
  await expect(p.locator('.viewport')).toHaveCSS('width', '390px')
  await expect(p.locator('.app')).toHaveAttribute('data-theme', 'dark')
  await p.reload()
  await expect(p.locator('.app')).toHaveAttribute('data-theme', 'dark')
  await shot(p, 'dark')
  await button(p, 'Statystyki').tap()
  await shot(p, 'dark-stats')
  await button(p, '30 dni').tap()
  await expect(p.locator('.chart button')).toHaveCount(30)
  await p.locator('.chart button').first().tap()
  await expect(p.locator('.chart button').first()).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await button(p, 'Ustawienia').tap()
  await shot(p, 'dark-settings')
  await p.getByRole('switch', { name: 'Ciemny motyw' }).tap()
  await button(p, 'Zamknij').tap()
  await p.reload()
  await expect(p.locator('.app')).toHaveAttribute('data-theme', 'light')
  await button(p, 'Nauka').tap()
  await shot(p, 'light')
  await p.setViewportSize({ width: 1366, height: 768 })
  await button(p, 'Włącz ciemny motyw').click()
  await p.reload()
  await expect(p.locator('.app')).toHaveAttribute('data-theme', 'dark')
})

test('gest przesuwa kartę tylko w jednym kierunku i o jeden ekran', async ({
  page: p,
}) => {
  await setup(p)
  await p.setViewportSize({ width: 430, height: 932 })
  await p.evaluate(() => document.fonts.ready)
  const tag = p.locator(slide + ' .tag')
  for (const direction of [1, 1, -1, -1]) {
    const next = await p
      .locator(slide)
      .evaluate(
        (el, dir) =>
          (dir === 1
            ? el.nextElementSibling
            : el.previousElementSibling)!.querySelector('.tag')!.textContent!,
        direction,
      )
    await p.locator(slide).evaluate((el) => {
      const root = el.closest('.viewport')!
      const frames: number[] = []
      const sample = () => {
        const box = root.getBoundingClientRect()
        frames.push((el.getBoundingClientRect().top - box.top) / box.height)
      }
      sample()
      let id = 0
      const tick = () => {
        sample()
        id = requestAnimationFrame(tick)
      }
      id = requestAnimationFrame(tick)
      Object.assign(window, {
        finishTrace: () => {
          cancelAnimationFrame(id)
          sample()
          return frames
        },
      })
    })
    await swipe(p, direction === 1 ? 590 : 290, direction === 1 ? 290 : 590)
    const frames = await p.evaluate(() =>
      (
        window as Window & typeof globalThis & { finishTrace: () => number[] }
      ).finishTrace(),
    )
    const travel = frames.map((y) => -direction * y)
    expect(travel.some((v) => v > 0.5 && v < 0.95)).toBe(true)
    expect(travel.at(-1)).toBeCloseTo(1, 2)
    expect(Math.min(...travel)).toBeGreaterThanOrEqual(-0.005)
    expect(Math.max(...travel)).toBeLessThanOrEqual(1.005)
    expect(travel.every((v, i) => !i || v >= travel[i - 1] - 0.005)).toBe(true)
    await expect(tag).toHaveText(next)
  }
  await swipe(p, 590, 290, 180, 25)
  const target = await p
    .locator(slide)
    .evaluate(
      (el) => el.nextElementSibling!.querySelector('.tag')!.textContent!,
    )
  await swipe(p, 590, 290, 180)
  await expect(tag).toHaveText(target)
  await expect(p.locator('.slide')).toHaveCount(3)
})
