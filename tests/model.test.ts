import test from 'node:test'
import assert from 'node:assert/strict'
import {
  firstId,
  profile,
  fresh,
  answer,
  move,
  ids,
  validate,
  visit,
  question,
  record,
  day,
  due,
  consecutive,
  startExam,
  finish,
  score,
  level,
  pool,
} from '../src/model'
test('klucze, polskie znaki i kwarantanna', () => {
  if (profile === 'pages') {
    assert(ids.length >= 40)
    assert.match(question(2).image, /^\/Flip04\/images\//)
    return
  }
  assert.equal(ids.length, 473)
  assert.deepEqual(
    [42, 150, 350, 364, 402].map((x) => ids.includes(x)),
    [false, false, false, true, false],
  )
  assert.equal(question(4).answers[2], '""')
  assert.match(question(1).text, /języku C#/)
})
test('powrót i ponowne kliknięcie nie zmieniają wyniku', () => {
  const s = fresh()
  visit(s)
  assert.equal(answer(s, 1), true)
  answer(s, 3)
  move(s, 1)
  move(s, -1)
  answer(s, 1)
  assert.equal(s.xp, 10)
  assert.equal(s.streak, 1)
  assert.equal(s.records[firstId].attempts, 1)
  assert.equal(s.home.cards[0].pick, 1)
  assert.equal(pool(s, 1).length, ids.length - 2)
})
test('błąd, sześć innych pytań i powtórki w odrębnych sesjach', () => {
  const s = fresh()
  visit(s)
  answer(s, 0)
  assert.deepEqual(pool(s, 2), [firstId])
  for (let i = 0; i < 6; i++) {
    move(s, 1)
    assert.notEqual(s.home.cards[s.home.index].id, firstId)
  }
  move(s, 1)
  assert.equal(s.home.cards[7].id, firstId)
  const r = record(s, firstId),
    t = Date.now()
  for (const [i, d] of [1, 1, 3, 7].entries()) {
    if (i > 1) s.session++
    s.extra = { mode: 4, index: 0, cards: [{ id: firstId }] }
    answer(s, 1, t)
    assert.equal(r.due, t + d * 86400000)
    assert(!due(s, r, r.due - 1))
    assert(due(s, r, r.due))
  }
  assert.equal(r.stage, 3)
})
test('egzamin, zmiana, termin, brak XP', () => {
  const s = fresh()
  startExam(s, 500)
  const e = s.exam!
  assert.equal(new Set(e.cards.map((c) => c.id)).size, 40)
  assert(e.cards.every((c) => ids.includes(c.id)))
  answer(s, 2, 1000)
  answer(s, 3, 1200)
  answer(s, 0, e.end)
  assert.equal(e.cards[0].pick, 3)
  e.cards
    .slice(0, 20)
    .forEach((c) => (c.pick = 'ABCD'.indexOf(question(c.id).correct)))
  finish(s)
  finish(s)
  assert.equal(score(s.history[0]), 20)
  assert.equal(s.history.length, 1)
  assert.equal(s.xp, 0)
})
test('poziom, seria i walidacja kopii', () => {
  const s = fresh()
  for (let i = 0; i < 20; i++) {
    visit(s)
    answer(s, 'ABCD'.indexOf(question(s.home.cards[i].id).correct))
    move(s, 1)
    if (s.round.length === 10) s.round = []
  }
  assert.equal(level(s), 2)
  assert.equal(s.best, 20)
  assert(s.badges.includes('10 z rzędu'))
  validate(JSON.parse(JSON.stringify(s)))
  s.days[day(-1)] = 1
  assert.equal(consecutive(s), 2)
  assert.throws(() => validate(s))
})
