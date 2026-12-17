import fs from 'node:fs'
import assert from 'node:assert/strict'
import { join } from 'node:path'
const profile = process.argv[2]
assert(['pages', 'private'].includes(profile))
const source = profile === 'pages' ? 'content' : 'private'
const dest = '.generated/' + profile
const rows = JSON.parse(
  fs.readFileSync(source + '/questions.json', 'utf8').replace(/^\uFEFF/, ''),
)
const assets = new Map(
  [
    'font-license.txt',
    'logo.svg',
    'icon180.png',
    'icon192.png',
    'icon512.png',
  ].map((name) => [name, 'public/' + name]),
)
const questions = rows.map((q, i) => {
  assert(
    q.id === i + 1 &&
      typeof q.text === 'string' &&
      q.text.trim() &&
      Array.isArray(q.answers) &&
      q.answers.length === 4 &&
      q.answers.every((a) => typeof a === 'string' && a.trim()) &&
      /^[ABCD]$/.test(q.correct),
    'Błędne pytanie ' + (i + 1),
  )
  const excluded = q.excluded || ''
  if (!excluded) assert(new Set(q.answers.map((a) => a.trim())).size === 4)
  let image = ''
  if (q.image) {
    const name = q.image.replace(/^\/images\//, '')
    assert(/^[a-zA-Z0-9_-]+\.(jpg|png|svg|webp)$/.test(name))
    image = 'images/' + name
    assets.set(image, source + '/' + image)
  }
  return {
    id: q.id,
    text: q.text,
    answers: q.answers,
    correct: q.correct,
    excluded,
    image,
  }
})
assert(
  questions.filter((q) => !q.excluded).length >= 40 && !questions[0].excluded,
)
fs.mkdirSync(dest + '/public/images', { recursive: true })
for (const [name, path] of assets) {
  assert(fs.lstatSync(path).isFile())
  fs.copyFileSync(path, join(dest, 'public', name))
}
for (const file of fs.readdirSync(dest + '/public', {
  recursive: true,
  withFileTypes: true,
})) {
  if (file.isDirectory()) continue
  const key = join(file.parentPath, file.name)
    .replaceAll('\\', '/')
    .split('/public/')
    .pop()
  assert(
    assets.has(key),
    'Nieoczekiwany plik w katalogu roboczym ' + key + ' — wyczyść ' + dest,
  )
}
fs.writeFileSync('.generated/bank.json', JSON.stringify({ profile, questions }))
console.log(profile, questions.length, 'pytań,', assets.size - 5, 'ilustracji')
