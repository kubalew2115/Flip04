import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { readFileSync, readdirSync } from 'node:fs'
import { extname } from 'node:path'
import assert from 'node:assert/strict'
import { once } from 'node:events'
const files = new Map()
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
}
for (const f of readdirSync('dist', { recursive: true, withFileTypes: true })) {
  if (f.isFile()) {
    const name = (f.parentPath + '/' + f.name)
      .replaceAll('\\', '/')
      .replace(/^dist\//, '')
    files.set('/Flip04/' + name, readFileSync('dist/' + name))
  }
}
let updated = false
const server = createServer((req, res) => {
  let path = new URL(req.url, 'http://localhost').pathname
  if (path === '/Flip04/') path += 'index.html'
  let data = files.get(path)
  if (!data) {
    res.writeHead(404)
    res.end()
    return
  }
  if (updated && path === '/Flip04/index.html')
    data = data.toString().replace('<title>', '<title>Aktualizacja ')
  if (updated && path === '/Flip04/sw.js')
    data = data
      .toString()
      .replace(
        /url:"index.html",revision:"[^"]+"/,
        'url:"index.html",revision:"updated"',
      )
  res.writeHead(200, {
    'content-type': mime[extname(path)] || 'application/octet-stream',
    'cache-control': 'no-store',
  })
  res.end(data)
})
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const url = 'http://127.0.0.1:' + server.address().port + '/Flip04/'
  const ctx = await browser.newContext()
  const p = await ctx.newPage()
  await p.goto(url)
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await p.reload()
  await p.locator('.daily').waitFor()
  await p.keyboard.press('2')
  await p.locator('.good').waitFor()
  await p.keyboard.press('ArrowDown')
  await p.locator('article[aria-hidden=false] .picture').waitFor()
  updated = true
  await p.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready
    await reg.update()
  })
  await p.waitForFunction(
    async () => !!(await navigator.serviceWorker.ready).waiting,
    null,
    { timeout: 10000 },
  )
  await p.close()
  await new Promise((resolve) => setTimeout(resolve, 800))
  const next = await ctx.newPage()
  await ctx.setOffline(true)
  await next.goto(url)
  await next.locator('.daily').waitFor()
  assert.match(await next.title(), /^Aktualizacja/)
  assert.equal(await next.locator('.xp').textContent(), '10 XP')
  assert.equal(
    await next.locator('article[aria-hidden=false] .tag').textContent(),
    'Pytanie #2',
  )
  console.log('Aktualizacja SW • nowy HTML offline, zachowane XP i pozycja')
} finally {
  await browser.close()
  server.close()
}
