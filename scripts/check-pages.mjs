import fs from 'node:fs'
import assert from 'node:assert/strict'
const base = '/Flip04/'
const read = (p) => fs.readFileSync('dist/' + p, 'utf8')
const manifest = JSON.parse(read('manifest.webmanifest'))
for (const key of ['start_url', 'scope', 'id'])
  assert.equal(manifest[key], base)
const html = read('index.html')
for (const url of [
  ...Array.from(html.matchAll(/(?:src|href)="([^"]+)"/g), (m) => m[1]),
  ...manifest.icons.map((icon) => icon.src),
]) {
  assert(
    url.startsWith(base) && fs.existsSync('dist/' + url.slice(base.length)),
    url,
  )
}
assert(read('registerSW.js').includes(base + 'sw.js'))
assert(read('sw.js').includes('index.html'))
const bank = JSON.parse(fs.readFileSync('.generated/bank.json', 'utf8'))
assert.equal(bank.profile, 'pages')
const expected = new Set(bank.questions.map((q) => q.image).filter(Boolean))
for (const item of fs.readdirSync('dist', {
  recursive: true,
  withFileTypes: true,
})) {
  if (item.isDirectory()) continue
  const file = (item.parentPath + '/' + item.name)
    .replaceAll('\\', '/')
    .replace(/^dist\//, '')
  if (file.startsWith('images/')) {
    assert(expected.delete(file), file)
    assert(
      fs
        .readFileSync('dist/' + file)
        .equals(fs.readFileSync('content/' + file)),
    )
  } else
    assert(
      /^(?:assets\/[\w.-]+\.(?:js|css|woff2)|licenses\.md|font-license\.txt|index\.html|manifest\.webmanifest|(?:sw|registerSW|workbox-[\w-]+)\.js|(?:logo|code)\.svg|icon(?:180|192|512)\.png)$/.test(
        file,
      ),
      file,
    )
}
assert.equal(expected.size, 0)
console.log('Pages OK', base, bank.questions.length)
