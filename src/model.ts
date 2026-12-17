import bundle from '../.generated/bank.json' with { type: 'json' }
export const profile = bundle.profile
export const firstId = profile === 'private' ? 319 : 1
const data = bundle.questions.map((q) => ({
  ...q,
  image: q.image ? (import.meta.env?.BASE_URL ?? '/Flip04/') + q.image : '',
}))
export const totalQuestions = data.length
export const bank = data.filter((q) => !q.excluded)
export const ids = bank.map((q) => q.id)
export const question = (id: number) => data[id - 1]
export const letters = 'ABCD'
export const modes = [
  'Dla Ciebie',
  'Tylko nowe',
  'Tylko błędne',
  'Zaplanowane powtórki',
  'Zapisane',
  'Losowe pytania',
]
export type RecordQ = {
  attempts: number
  good: number
  bad: number
  last: number
  stage: number
  due: number
  retry: number
  session: number
  saved: boolean
  report: string
  seen: number
}
export type Card = { id: number; pick?: number }
export type Feed = { cards: Card[]; index: number; mode: number }
export type Exam = Feed & { end: number; finished: number }
export type State = {
  version: 1
  dark?: boolean
  profile?: string
  records: Record<number, RecordQ>
  home: Feed
  extra?: Feed
  exam?: Exam
  history: Exam[]
  xp: number
  streak: number
  best: number
  days: Record<string, number>
  goal: number
  session: number
  steps: number
  round: boolean[]
  sound: boolean
  haptic: boolean
  effects: boolean
  badges: string[]
}
export function fresh(): State {
  return {
    version: 1,
    profile,
    records: {},
    home: { cards: [{ id: firstId }], index: 0, mode: 0 },
    history: [],
    xp: 0,
    streak: 0,
    best: 0,
    days: {},
    goal: 20,
    session: 1,
    steps: 0,
    round: [],
    sound: false,
    haptic: true,
    effects: !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
      .matches,
    badges: [],
  }
}
export const day = (offset = 0, time = Date.now()) => {
  const d = new Date(time)
  d.setDate(d.getDate() + offset)
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
export function consecutive(s: State) {
  const start = s.days[day()] ? 0 : 1
  let n = 0
  while (s.days[day(-n - start)]) n++
  return n
}
export const active = (s: State) => s.exam ?? s.extra ?? s.home
export function record(s: State, id: number) {
  return (s.records[id] ??= {
    attempts: 0,
    good: 0,
    bad: 0,
    last: 0,
    stage: 0,
    due: 0,
    retry: 0,
    session: 0,
    saved: false,
    report: '',
    seen: 0,
  })
}
export function visit(s: State) {
  const f = active(s),
    card = f.cards[f.index]
  if (!card || s.exam) return
  const r = record(s, card.id)
  r.seen = Date.now()
}
export function shuffle(pool: number[]) {
  const arr = [...pool]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}
export const wrong = (r?: RecordQ) => !!r?.attempts && !r.stage
export const due = (s: State, r?: RecordQ, now = Date.now()) =>
  !!r?.attempts && (r.due <= now || (!!r.retry && r.retry <= s.steps))
export function pool(s: State, mode: number) {
  return ids.filter((id) => {
    const r = s.records[id]
    return [true, !r?.seen, wrong(r), due(s, r), r?.saved, true][mode]
  })
}
export function nextId(s: State) {
  const recent = new Set(s.home.cards.slice(-6).map((c) => c.id))
  const available = ids.filter((id) => !recent.has(id))
  const get = (id: number) => s.records[id]
  const ready = available
    .filter((id) => due(s, get(id)))
    .sort(
      (a, b) =>
        Math.max(get(a).due, get(a).seen) - Math.max(get(b).due, get(b).seen),
    )
  const unseen = available.find((id) => !get(id)?.seen)
  if (
    ready.length &&
    (!unseen || s.steps % 4 === 0 || ready.some((id) => wrong(get(id))))
  )
    return ready.find((id) => wrong(get(id))) ?? ready[0]
  return (
    unseen ??
    available.sort(
      (a, b) =>
        Number(!!get(a).attempts) - Number(!!get(b).attempts) ||
        get(a).seen - get(b).seen,
    )[0]
  )
}
export function move(s: State, d: number) {
  const f = active(s)
  if (f.index + d < 0) return
  if (f.index + d === f.cards.length) {
    if (f !== s.home) return
    f.cards.push({ id: nextId(s) })
    s.steps++
  }
  f.index += d
  visit(s)
}
export const level = (s: State) => Math.floor(s.xp / 200) + 1
export const mastered = (s: State) =>
  Object.values(s.records).filter((r) => r.stage >= 3).length
export function awards(s: State): [string, boolean][] {
  const rs = Object.values(s.records),
    m = mastered(s)
  return [
    ['10 odpowiedzi', rs.reduce((a, r) => a + r.attempts, 0) >= 10],
    ['10 z rzędu', s.best >= 10],
    ['25 z rzędu', s.best >= 25],
    ['100 różnych pytań', rs.filter((r) => r.attempts).length >= 100],
    ['7 dni nauki', consecutive(s) >= 7],
    ['Połowa bazy', m >= ids.length / 2],
    ['Cała baza', m === ids.length],
  ]
}
export function answer(s: State, i: number, now = Date.now()) {
  const f = active(s),
    card = f.cards[f.index]
  if (!card || i < 0 || i > 3) return
  if (s.exam) {
    if (now < s.exam.end) card.pick = i
    return
  }
  if (card.pick !== undefined) return
  card.pick = i
  const r = record(s, card.id),
    ok = question(card.id).correct === letters[i]
  r.last = now
  r.attempts++
  if (ok) {
    r.good++
    s.xp += 10
    s.best = Math.max(s.best, ++s.streak)
    if (r.session !== s.session) r.stage = Math.min(3, r.stage + 1)
    r.session = s.session
    r.retry = 0
    r.due = now + [0, 1, 3, 7][r.stage] * 86400000
  } else {
    s.streak = 0
    r.bad++
    r.stage = 0
    r.session = 0
    r.retry = s.steps + 6
    r.due = now + 86400000
  }
  const date = day(0, now)
  s.days[date] = (s.days[date] ?? 0) + 1
  s.round.push(ok)
  for (const [name, has] of awards(s))
    if (has && !s.badges.includes(name)) s.badges.push(name)
  return ok
}
export function startExam(s: State, now = Date.now()) {
  s.exam = {
    end: now + 3600000,
    finished: 0,
    index: 0,
    mode: 5,
    cards: shuffle(ids)
      .slice(0, 40)
      .map((id) => ({ id })),
  }
}
export const right = (c: Card) =>
  c.pick !== undefined && letters[c.pick] === question(c.id).correct
export const score = (e: Exam) => e.cards.filter(right).length
export function finish(s: State) {
  if (!s.exam) return
  s.exam.finished = Math.min(Date.now(), s.exam.end)
  s.history.unshift(s.exam)
  delete s.exam
}
export function validate(x: State) {
  const check = (v: unknown) => {
    if (!v) throw Error('Nieprawidłowy plik Flip04')
  }
  const num = (v: number) => Number.isSafeInteger(v) && v >= 0
  const feed = (f: Feed, exam = false) => {
    check(
      num(f.mode) &&
        modes[f.mode] &&
        Array.isArray(f.cards) &&
        num(f.index) &&
        f.cards[f.index],
    )
    for (const c of f.cards)
      check(
        ids.includes(c.id) &&
          (c.pick === undefined || (num(c.pick) && c.pick < 4)),
      )
    if (exam)
      check(
        f.cards.length === 40 &&
          new Set(f.cards.map((c) => c.id)).size === 40 &&
          num((f as Exam).end) &&
          num((f as Exam).finished),
      )
  }
  check(
    (x.profile ?? 'private') === profile &&
      x.version === 1 &&
      (x.dark === undefined || typeof x.dark === 'boolean') &&
      [x.xp, x.steps, x.best, x.streak, x.goal, x.session].every(num) &&
      x.goal > 0,
  )
  check(
    [x.effects, x.sound, x.haptic].every((v) => typeof v === 'boolean') &&
      Array.isArray(x.badges) &&
      x.badges.every((b) => typeof b === 'string') &&
      Array.isArray(x.round) &&
      x.round.length <= 10 &&
      x.round.every((v) => typeof v === 'boolean'),
  )
  feed(x.home)
  if (x.extra) feed(x.extra)
  if (x.exam) feed(x.exam, true)
  check(Array.isArray(x.history))
  x.history.forEach((e) => feed(e, true))
  check(x.records?.constructor === Object && x.days?.constructor === Object)
  let good = 0,
    total = 0
  for (const [id, r] of Object.entries(x.records)) {
    check(
      ids.includes(+id) &&
        [
          r.good,
          r.bad,
          r.attempts,
          r.stage,
          r.seen,
          r.last,
          r.retry,
          r.session,
          r.due,
        ].every(num) &&
        r.good + r.bad === r.attempts &&
        r.stage <= 3 &&
        typeof r.saved === 'boolean' &&
        typeof r.report === 'string',
    )
    good += r.good
    total += r.attempts
  }
  check(
    Object.values(x.days).every(num) &&
      good * 10 === x.xp &&
      total === Object.values(x.days).reduce((a, b) => a + b, 0),
  )
  return x
}
