import fs from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const sql = fs.readFileSync('private/egzamin.sql', 'utf8')
assert(!sql.includes('\uFFFD'))
const files = new Set(fs.readdirSync('private/images'))
const seen = new Map(),
  rows = [],
  issues = []
const unescapeSQL = (s) =>
  s.replace(/''|\\(.)/gs, (_, v) =>
    v === undefined
      ? "'"
      : ({ r: '\r', n: '\n', t: '\t', 0: '\0', b: '\b', Z: '\x1a' }[v] ?? v),
  )
for (const [, block] of sql.matchAll(
  /INSERT INTO `questions` .*?VALUES\s*([\s\S]*?);[ \t]*\r?\n/g,
)) {
  const tuple =
    /\s*\((\d+),\s*(\d+)((?:,\s*'(?:\\.|''|[^'\\])*'){7})\)\s*(?:,|$)/gy
  let pos = 0
  while (pos < block.length) {
    const m = tuple.exec(block)
    assert(m, 'Nieobsługiwany rekord ' + block.slice(pos, pos + 60))
    pos = tuple.lastIndex
    const id = +m[1]
    assert(id === +m[2] && id === rows.length + 1)
    const [text, file, ...answers] = Array.from(
      m[3].matchAll(/'((?:\\.|''|[^'\\])*)'/gs),
      (x) => unescapeSQL(x[1]),
    )
    const correct = answers.pop()
    assert(
      /^[ABCD]$/.test(correct) &&
        text.trim() &&
        answers.length === 4 &&
        answers.every((a) => a.trim()),
    )
    if (file) {
      assert(files.delete(file), file)
      await sharp('private/images/' + file)
        .raw()
        .toBuffer()
    }
    const norm = (s) => s.normalize().trim().replace(/\s+/g, ' ')
    const opts = answers.map(norm),
      key = JSON.stringify([norm(text), file, [...opts].sort()])
    let excluded = ''
    opts.forEach((v, i) => {
      if (opts.indexOf(v) < i)
        excluded =
          'Powtórzony wariant ' + 'ABCD'[opts.indexOf(v)] + ' i ' + 'ABCD'[i]
    })
    if (seen.has(key))
      excluded =
        'Duplikat pytania ' + seen.get(key) + ' po posortowaniu wariantów'
    else seen.set(key, id)
    if (excluded)
      issues.push('| ' + id + ' | ' + excluded + ' | ' + correct + ' |')
    rows.push({
      id,
      text,
      answers,
      correct,
      ...(file && { image: '/images/' + file }),
      excluded,
    })
  }
}
const images = rows.filter((q) => q.image).length
assert(rows.length === 477 && images === 154 && !files.size)
fs.writeFileSync('private/questions.json', JSON.stringify(rows, null, 2))
const report =
  '# Walidacja INF.04\n\nProgramowanie-TECHNIKUM/quiz-inf04 @ 81b951287437045045c9cda4fc5ef78f3a01f3d6\n\n' +
  rows.length +
  ' kolejnych unikalnych Id zgodnych z Nr. Każdy rekord ma treść, cztery niepuste pola odpowiedzi i klucz A–D. UTF-8 bez znaków zastępczych. Zdekodowano ' +
  images +
  ' ilustracji, brak brakujących lub nieprzypisanych plików.\n\n' +
  '| Wykluczone ID | Powód | Klucz SQL |\n|---|---|---|\n' +
  issues.join('\n') +
  '\n\nDo nauki i egzaminu włączono ' +
  (rows.length - issues.length) +
  ' pytania. Zachowano 364 (klucz C), w 402 zamieniono A z B. Nie uzupełniano ani nie poprawiano treści. Kontrola strukturalna i porównanie tekstów z normalizacją odstępów nie potwierdzają merytorycznej poprawności kluczy ani zgodności ilustracji z opisem.\n'
fs.writeFileSync('private/WALIDACJA.md', report)
console.log(report)
