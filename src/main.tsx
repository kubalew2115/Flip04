import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import Dexie from 'dexie'
import { motion, MotionConfig } from 'motion/react'
import {
  Flame,
  Moon,
  Sun,
  Settings,
  Layers,
  Bookmark,
  RotateCcw,
  ChartNoAxesColumn,
  GraduationCap,
  ChevronDown,
  ChevronRight,
  Zap,
  Target,
  X,
  Check,
  Plus,
  Minus,
  Clock,
  Grid3X3,
  Trophy,
  Sparkles,
  Shuffle,
  CalendarClock,
  ListX,
  Flag,
  Volume2,
  Vibrate,
  PartyPopper,
  Download,
  Upload,
} from 'lucide-react'
import '@fontsource-variable/plus-jakarta-sans'
import './layout.css'
import './style.css'
import { Feed } from './Feed'
import { Bar, Stats, format } from './Stats'
import {
  profile,
  active,
  answer,
  day,
  finish,
  fresh,
  letters,
  level,
  modes,
  move,
  pool,
  question,
  record,
  right,
  score,
  shuffle,
  startExam,
  validate,
  visit,
  type State,
} from './model'

const db = new Dexie(profile === 'private' ? 'Flip04' : 'Flip04-pages')
db.version(1).stores({ progress: 'id' })
const table = db.table<{ id: number; data: State }>('progress')
let audio: AudioContext | undefined
function tone(ok: boolean) {
  try {
    const a = (audio ??= new AudioContext())
    void a.resume()
    for (const [i, hz] of (ok ? [660, 990] : [240, 160]).entries()) {
      const o = a.createOscillator(),
        g = a.createGain(),
        t = a.currentTime + i * 0.085
      o.frequency.value = hz
      o.connect(g).connect(a.destination)
      g.gain.setValueAtTime(0.055, t)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22)
      o.start(t)
      o.stop(t + 0.23)
    }
  } catch {
    /* Dźwięk jest opcjonalny. */
  }
}
function Dialog({
  close,
  children,
  full,
}: {
  close: () => void
  children: ReactNode
  full: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className={full ? 'full' : ''}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="dialogBody"
      >
        <button className="close" aria-label="Zamknij" onClick={close}>
          <X />
        </button>
        {children}
      </motion.div>
    </dialog>
  )
}
function Zoom({ src }: { src: string }) {
  const [z, set] = useState(1)
  return (
    <>
      <div className="zoom">
        <img
          style={{
            width: 100 * z + '%',
            maxHeight: z === 1 ? '85dvh' : 'none',
          }}
          src={src}
          alt="Ilustracja pytania"
          onDoubleClick={() => set(z === 1 ? 2 : 1)}
        />
      </div>
      <div className="tools">
        <button
          aria-label="Pomniejsz"
          onClick={() => set(Math.max(1, z - 0.5))}
        >
          <Minus />
        </button>
        {z * 100}%
        <button aria-label="Powiększ" onClick={() => set(Math.min(6, z + 0.5))}>
          <Plus />
        </button>
      </div>
    </>
  )
}
const modeIcons = [Layers, Sparkles, ListX, CalendarClock, Bookmark, Shuffle]
function App({ initial }: { initial: State }) {
  const [offline, setOffline] = useState(false)
  useEffect(() => {
    if ('serviceWorker' in navigator)
      void navigator.serviceWorker.ready.then(() => setOffline(true))
  }, [])
  const [s, set] = useState(initial),
    latest = useRef(s)
  const [stats, setStats] = useState(
    !initial.exam && location.hash === '#statystyki',
  )
  function showStats(on: boolean) {
    history.replaceState(
      null,
      '',
      location.pathname + location.search + (on ? '#statystyki' : ''),
    )
    setStats(on)
  }
  useEffect(() => {
    const sync = () =>
      setStats(!latest.current.exam && location.hash === '#statystyki')
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  const [modal, open] = useState(
    initial.round.length === 10 && !initial.exam ? 'round' : '',
  )
  const [now, tick] = useState(Date.now()),
    [result, select] = useState(0),
    [mistakes, filter] = useState(true)
  const [toast, say] = useState(''),
    [party, celebrate] = useState(0),
    [failed, fail] = useState(false)
  const file = useRef<HTMLInputElement>(null),
    timer = useRef(0),
    pending = useRef<State | null>(null)
  const dark = s.dark !== false
  const toggleTheme = () =>
    edit((next) => {
      next.dark = !dark
    })
  useEffect(() => {
    document
      .querySelector('meta[name=theme-color]')
      ?.setAttribute('content', dark ? '#09090f' : '#f8f7ff')
  }, [dark])
  const themeSwitch = (
    <button
      className="theme"
      onClick={toggleTheme}
      aria-label={dark ? 'Włącz jasny motyw' : 'Włącz ciemny motyw'}
      title={dark ? 'Jasny motyw' : 'Ciemny motyw'}
    >
      {dark ? <Sun /> : <Moon />}
    </button>
  )
  const exam = s.exam,
    f = active(s),
    card = f.cards[f.index],
    q = question(card.id),
    r = s.records[card.id],
    mode = f.mode
  const today = s.days[day()] || 0,
    e = s.history[result]
  function message(t: string) {
    say(t)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => say(''), 2200)
  }
  function commit(next: State) {
    latest.current = next
    set(next)
    void table
      .put({ id: 1, data: next })
      .then(() => fail(false))
      .catch(() => fail(true))
  }
  function edit(fn: (n: State) => void) {
    const n = structuredClone(latest.current)
    fn(n)
    commit(n)
  }
  function end() {
    if (!latest.current.exam) return
    edit(finish)
    select(0)
    filter(true)
    open('result')
  }
  useEffect(() => {
    const update = () => {
      tick(Date.now())
      if (latest.current.exam && latest.current.exam.end <= Date.now()) end()
    }
    update()
    const id = setInterval(update, exam ? 500 : 30000)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', update)
    }
  }, [!!exam])
  function go(d: number) {
    if (d === 1 && f !== s.home && f.index === f.cards.length - 1) {
      open(exam ? 'finish' : 'done')
      return
    }
    edit((n) => move(n, d))
  }
  function pick(i: number) {
    if (latest.current !== s) return
    if (exam && Date.now() >= exam.end) return end()
    if (!exam && card.pick !== undefined) return
    const n = structuredClone(s),
      ok = answer(n, i)
    commit(n)
    if (ok === undefined) return
    if (n.sound) tone(ok)
    if (n.haptic) navigator.vibrate?.(ok ? 24 : [40, 45, 40])
    const up = level(n) > level(s),
      badge = n.badges.length > s.badges.length
    if (up || badge || today + 1 === s.goal) {
      message(
        [
          up ? 'Awans na poziom ' + level(n) : '',
          badge ? 'Odznaka • ' + n.badges.at(-1) : '',
          today + 1 === s.goal ? 'Cel dnia osiągnięty' : '',
        ]
          .filter(Boolean)
          .join(' · '),
      )
      if (n.effects) {
        const stamp = Date.now()
        celebrate(stamp)
        window.setTimeout(
          () => celebrate((value) => (value === stamp ? 0 : value)),
          2300,
        )
      }
    } else if (ok && !s.effects) message('+10 XP')
    if (n.round.length === 10) open('round')
  }
  function save() {
    edit((n) => {
      record(n, q.id).saved = !r?.saved
    })
    message(r?.saved ? 'Usunięto z zapisanych' : 'Zapisano pytanie')
  }
  function learn(m = 0) {
    const list = pool(s, m)
    if (!list.length) {
      open(m === 4 ? 'emptySaved' : 'empty')
      return
    }
    edit((n) => {
      if (!m) delete n.extra
      else
        n.extra = {
          mode: m,
          index: 0,
          cards: (m === 5 ? shuffle(list) : list).map((id) => ({ id })),
        }
      visit(n)
    })
    showStats(false)
    open('')
  }
  function download() {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(s)], { type: 'application/json' }),
    )
    a.download = 'Flip04-' + day() + '.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 3000)
  }
  const seconds = exam ? Math.max(0, Math.ceil((exam.end - now) / 1000)) : 0
  const close = () => {
    if (modal === 'round')
      edit((n) => {
        n.round = []
        n.session++
      })
    open('')
  }
  const launch = () => open('exam')
  const review = () => open('review')
  const controls = (
    <>
      <button className="item" onClick={launch}>
        <GraduationCap />
        Egzamin próbny
        <ChevronRight />
      </button>
      <button className="item" onClick={() => open('modes')}>
        <Layers />
        Tryby nauki
        <ChevronRight />
      </button>
    </>
  )
  const reportList = Object.entries(s.records).filter(([, v]) => v.report)
  const buttons = (start = 0, stop = 6) =>
    modes.map((label, i) => {
      if (i < start || i >= stop) return null
      const Icon = modeIcons[i]
      return (
        <button key={i} className="item" onClick={() => learn(i)}>
          <Icon />
          {label}
          <small>{i !== 0 && pool(s, i).length}</small>
          <ChevronRight />
        </button>
      )
    })
  return (
    <MotionConfig reducedMotion={s.effects ? 'never' : 'always'}>
      <div
        data-theme={dark ? 'dark' : 'light'}
        className={'app ' + (s.effects ? '' : 'still')}
      >
        <header>
          <button className="logo" disabled={!!exam} onClick={() => learn()}>
            <img src={import.meta.env.BASE_URL + 'logo.svg'} alt="" />
            Flip<span>04</span>
          </button>
          {exam ? (
            <>
              {themeSwitch}
              <button className="time" onClick={() => open('map')}>
                <Grid3X3 />
                {f.index + 1}/40
              </button>
              <button className="time" onClick={() => open('finish')}>
                <Clock />
                {Math.floor(seconds / 60)}:
                {String(seconds % 60).padStart(2, '0')}
              </button>
            </>
          ) : (
            <>
              <div className="tabs">
                <button
                  className={!stats && ![2, 3].includes(mode) ? 'active' : ''}
                  onClick={() => (stats ? learn() : open('modes'))}
                >
                  {!stats && [1, 5].includes(mode) ? modes[mode] : 'Dla Ciebie'}
                  <ChevronDown size={15} />
                </button>
                <button
                  className={!stats && [2, 3].includes(mode) ? 'active' : ''}
                  onClick={review}
                >
                  Powtórki
                </button>
              </div>
              <div className="actions">
                <button className="exam" onClick={launch}>
                  <GraduationCap />
                  Egzamin
                </button>
                <motion.button
                  key={s.streak}
                  initial={s.streak ? { scale: 1.28 } : false}
                  animate={{ scale: 1 }}
                  className="fire"
                  aria-label={'Seria poprawnych odpowiedzi ' + s.streak}
                  onClick={() => showStats(true)}
                >
                  <Flame />
                  {s.streak}
                </motion.button>
                {themeSwitch}
                <button
                  aria-label="Ustawienia"
                  onClick={() => open('settings')}
                >
                  <Settings />
                </button>
              </div>
            </>
          )}
        </header>
        {stats ? (
          <Stats
            s={s}
            result={(i) => {
              select(i)
              filter(true)
              open('result')
            }}
            upload={() => file.current?.click()}
            download={download}
            exam={launch}
          />
        ) : (
          <main>
            {exam ? (
              <Bar
                percent={
                  f.cards.filter((c) => c.pick !== undefined).length * 2.5
                }
              />
            ) : (
              <button className="daily" onClick={() => open('settings')}>
                <Target />
                <span>Cel dnia</span>
                <Bar percent={(100 * today) / s.goal} />
                <b>
                  {today} <em>/ {s.goal}</em>
                </b>
                <span className="xp">
                  <Zap />
                  {s.xp} XP
                </span>
              </button>
            )}
            <Feed
              key={exam ? 'exam' : mode}
              {...{ s, go, pick, open, save, blocked: !!modal }}
            />
          </main>
        )}
        {exam ? (
          <div className="examNav">
            <button className="item" disabled={!f.index} onClick={() => go(-1)}>
              Wstecz
            </button>
            <button className="item" onClick={() => open('finish')}>
              Zakończ
            </button>
            <button className="primary" onClick={() => go(1)}>
              Dalej
            </button>
          </div>
        ) : (
          <nav>
            {[Layers, RotateCcw, Bookmark, ChartNoAxesColumn].map((Icon, i) => (
              <button
                key={i}
                title={['Nauka', 'Powt\u00f3rki', 'Zapisane', 'Statystyki'][i]}
                className={
                  (stats
                    ? 3
                    : mode === 4
                      ? 2
                      : [2, 3].includes(mode)
                        ? 1
                        : 0) === i
                    ? 'active'
                    : ''
                }
                onClick={() =>
                  [
                    () => learn(),
                    review,
                    () => learn(4),
                    () => showStats(true),
                  ][i]()
                }
              >
                <Icon />
                <span>
                  {['Nauka', 'Powtórki', 'Zapisane', 'Statystyki'][i]}
                </span>
              </button>
            ))}
          </nav>
        )}
        <input
          hidden
          ref={file}
          type="file"
          accept=".json"
          onChange={async (ev) => {
            const upload = ev.target.files?.[0]
            ev.target.value = ''
            if (upload)
              try {
                pending.current = validate(JSON.parse(await upload.text()))
                open('import')
              } catch {
                open('invalid')
              }
          }}
        />
        {modal && (
          <Dialog key={modal} close={close} full={modal === 'zoom'}>
            {modal === 'zoom' && <Zoom src={q.image!} />}
            {modal === 'modes' && (
              <>
                <h2>Tryby nauki</h2>
                {buttons()}
                <button className="item" onClick={launch}>
                  <GraduationCap />
                  Egzamin próbny
                  <ChevronRight />
                </button>
              </>
            )}
            {modal === 'review' && (
              <>
                <h2>Powtórki</h2>
                {buttons(2, 4)}
                <p>
                  Po błędzie pytanie wróci po kilku kartach w trybie Dla Ciebie.
                  Po poprawnych odpowiedziach wraca po 1, 3 i 7 dniach.
                </p>
              </>
            )}
            {modal === 'settings' && (
              <>
                <h2>Ustawienia</h2>
                <button
                  className="item"
                  role="switch"
                  aria-checked={dark}
                  onClick={toggleTheme}
                >
                  <Moon />
                  Ciemny motyw
                  <i />
                </button>
                {controls}
                <label className="row item">
                  <Target />
                  Cel dnia
                  <select
                    value={s.goal}
                    onChange={(ev) =>
                      edit((n) => {
                        n.goal = +ev.target.value
                      })
                    }
                  >
                    {[5, 10, 20, 30, 40, 50, 100].map((v) => (
                      <option key={v} value={v}>
                        {v} pytań
                      </option>
                    ))}
                  </select>
                </label>
                {(['sound', 'haptic', 'effects'] as const).map((k, i) => {
                  const Icon = [Volume2, Vibrate, PartyPopper][i]
                  return (
                    <button
                      key={k}
                      className="item"
                      role="switch"
                      aria-checked={s[k]}
                      onClick={() =>
                        edit((n) => {
                          n[k] = !n[k]
                        })
                      }
                    >
                      <Icon />
                      {['Dźwięki', 'Wibracje', 'Animacje'][i]}
                      <i />
                    </button>
                  )
                })}
                <button className="item" onClick={() => open('reports')}>
                  <Flag />
                  Zgłoszenia lokalne<small>{reportList.length}</small>
                  <ChevronRight />
                </button>
                <div className="flex gap-2">
                  <button className="item" onClick={download}>
                    <Download />
                    Eksport
                  </button>
                  <button
                    className="item"
                    onClick={() => file.current?.click()}
                  >
                    <Upload />
                    Import
                  </button>
                </div>
                <small>
                  {offline
                    ? 'Gotowe do nauki offline'
                    : 'Tryb offline wymaga pełnego pobrania PWA przez HTTPS lub localhost.'}
                </small>
              </>
            )}
            {modal === 'report' && (
              <form
                onSubmit={(ev) => {
                  ev.preventDefault()
                  const note = String(
                    new FormData(ev.currentTarget).get('note'),
                  ).trim()
                  if (!note) return
                  edit((n) => {
                    record(n, q.id).report = note
                  })
                  close()
                  message('Zapisano zgłoszenie')
                }}
              >
                <h2>Zgłoś błąd #{q.id}</h2>
                <p>
                  Zgłoszenie zostanie zapisane na tym urządzeniu. Znajdziesz je
                  w ustawieniach i w kopii JSON.
                </p>
                <textarea
                  name="note"
                  maxLength={1200}
                  required
                  placeholder="Opisz problem…"
                  defaultValue={r?.report}
                />
                <button className="primary">Zapisz zgłoszenie</button>
              </form>
            )}
            {modal === 'reports' && (
              <>
                <h2>Zgłoszenia</h2>
                {!reportList.length && <p>Nie masz jeszcze zgłoszeń.</p>}
                {reportList.map(([id, v]) => (
                  <section key={id}>
                    <b>
                      #{id} · {question(+id).text}
                    </b>
                    <p>{v.report}</p>
                    <button
                      className="item"
                      onClick={() =>
                        edit((n) => {
                          n.records[+id].report = ''
                        })
                      }
                    >
                      Usuń zgłoszenie
                    </button>
                  </section>
                ))}
              </>
            )}
            {modal.startsWith('empty') && (
              <>
                <h2>
                  {modal === 'emptySaved'
                    ? 'Brak zapisanych pytań'
                    : 'Brak pytań w tym trybie'}
                </h2>
                <p>
                  {modal === 'emptySaved'
                    ? 'Dotknij zakładki przy pytaniu, żeby je tu dodać.'
                    : 'Możesz kontynuować naukę w trybie Dla Ciebie.'}
                </p>
                <button className="primary" onClick={() => learn()}>
                  Dla Ciebie
                </button>
              </>
            )}
            {modal === 'round' && (
              <>
                <h2>10 odpowiedzi!</h2>
                <h3>
                  <Trophy />
                  {s.round.filter(Boolean).length}/10 poprawnych · +
                  {s.round.filter(Boolean).length * 10} XP
                </h3>
                <div className="dots">
                  {s.round.map((ok, i) =>
                    ok ? <Check key={i} /> : <X key={i} />,
                  )}
                </div>
                <p>
                  {letters.indexOf(q.correct) === card.pick
                    ? 'Dobra odpowiedź!'
                    : 'Poprawna odpowiedź to ' +
                      q.correct +
                      ' · ' +
                      q.answers[letters.indexOf(q.correct)]}
                </p>
                <button
                  className="primary"
                  onClick={() => {
                    close()
                    go(1)
                  }}
                >
                  Kontynuuj
                </button>
                <button
                  className="item"
                  onClick={() => {
                    close()
                    showStats(true)
                  }}
                >
                  Zakończ sesję
                </button>
              </>
            )}
            {modal === 'done' && (
              <>
                <h2>Koniec zestawu</h2>
                <button className="primary" onClick={() => learn()}>
                  Wróć do nauki
                </button>
                <button className="item" onClick={() => open('modes')}>
                  Zmień tryb
                </button>
              </>
            )}
            {modal === 'exam' && (
              <>
                <h2>Egzamin INF.04</h2>
                <h3>
                  <Clock />
                  60 minut · 40 pytań
                </h3>
                <p>
                  Do zaliczenia potrzebujesz 20 poprawnych odpowiedzi. Możesz
                  zmieniać odpowiedzi i wracać do pytań. Czas biegnie także po
                  zamknięciu aplikacji.
                </p>
                <button
                  className="primary"
                  onClick={() => {
                    edit((n) => startExam(n))
                    tick(Date.now())
                    showStats(false)
                    close()
                  }}
                >
                  Rozpocznij egzamin
                </button>
              </>
            )}
            {modal === 'map' && (
              <>
                <h2>Pytania egzaminu</h2>
                <div className="grid grid-cols-5 gap-2">
                  {f.cards.map((c, i) => (
                    <button
                      key={i}
                      className={
                        'number ' + (c.pick !== undefined ? 'marked' : '')
                      }
                      onClick={() => {
                        edit((n) => {
                          n.exam!.index = i
                        })
                        close()
                      }}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>
              </>
            )}
            {modal === 'finish' && (
              <>
                <h2>Zakończyć egzamin?</h2>
                <p>
                  Pytania bez odpowiedzi ·{' '}
                  {f.cards.filter((c) => c.pick === undefined).length}
                </p>
                <button className="primary" onClick={end}>
                  Zakończ i sprawdź wynik
                </button>
                <button className="item" onClick={() => open('map')}>
                  Przegląd pytań
                </button>
              </>
            )}
            {modal === 'result' && e && (
              <>
                <h2>
                  {score(e) >= 20 ? 'Zaliczony' : 'Niezaliczony'} · {score(e)}
                  /40
                </h2>
                <p>
                  {format(e.finished)} · {score(e) * 2.5}% · Pominięte{' '}
                  {e.cards.filter((c) => c.pick === undefined).length}
                </p>
                <button className="item" onClick={() => filter(!mistakes)}>
                  {mistakes ? 'Pokaż wszystkie' : 'Tylko błędy i pominięte'}
                  <ChevronRight />
                </button>
                {e.cards.map((c, i) => {
                  const t = question(c.id)
                  return mistakes && right(c) ? null : (
                    <section key={i}>
                      <b>
                        {i + 1}. {t.text}
                      </b>
                      {t.image && <img src={t.image} alt="Ilustracja" />}
                      {t.answers.map((a, j) => (
                        <p
                          key={j}
                          className={
                            letters[j] === t.correct
                              ? 'correct'
                              : c.pick === j
                                ? 'error'
                                : ''
                          }
                        >
                          {letters[j]}. {a}
                          {j === c.pick ? ' ✓ Twój wybór' : ''}
                        </p>
                      ))}
                      <small>
                        {c.pick === undefined ? 'Brak odpowiedzi · ' : ''}
                        Poprawna odpowiedź {t.correct}
                      </small>
                    </section>
                  )
                })}
              </>
            )}
            {modal === 'import' && (
              <>
                <h2>Wczytać kopię?</h2>
                <p>
                  Plik zawiera {pending.current?.xp} XP. Zastąpi wszystkie
                  bieżące postępy i ustawienia.
                </p>
                <button
                  className="primary"
                  onClick={() => {
                    const n = pending.current!
                    commit(n)
                    showStats(false)
                    open(n.round.length === 10 ? 'round' : '')
                  }}
                >
                  Zastąp postępy
                </button>
              </>
            )}
            {modal === 'invalid' && (
              <>
                <h2>Nie udało się wczytać kopii</h2>
                <p>
                  Wybierz kopię JSON utworzoną w tej samej wersji bazy Flip04.
                </p>
              </>
            )}
            {party > 0 && (
              <div className="party" key={party}>
                {Array.from({ length: 16 }, (_, i) => (
                  <motion.i
                    key={i}
                    style={{ left: i * 6.6 + '%' }}
                    animate={{ y: ['-4vh', '80vh'], rotate: i * 35 }}
                    transition={{ duration: 1.6, delay: (i % 5) * 0.08 }}
                  />
                ))}
              </div>
            )}
            {toast && (
              <motion.div
                className="achievement"
                role="status"
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
              >
                <Trophy />
                {toast}
              </motion.div>
            )}
          </Dialog>
        )}
        {((toast && !modal) || failed) && (
          <motion.div
            role="status"
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            className="toast"
          >
            {failed ? 'Błąd zapisu. Wyeksportuj postępy.' : toast}
          </motion.div>
        )}
        {!!party && (
          <div className="party" key={party}>
            {Array.from({ length: 28 }, (_, i) => (
              <motion.i
                key={i}
                style={{ left: i * 3.7 + '%' }}
                animate={{ y: ['-5vh', '105vh'], rotate: 360 + i * 32 }}
                transition={{
                  duration: 1.2 + (i % 4) * 0.2,
                  delay: (i % 5) * 0.08,
                }}
              />
            ))}
          </div>
        )}
      </div>
    </MotionConfig>
  )
}
async function boot() {
  const root = createRoot(document.getElementById('root')!)
  try {
    const s = (await table.get(1))?.data ?? fresh()
    s.session++
    visit(s)
    await table.put({ id: 1, data: s })
    root.render(<App initial={s} />)
  } catch {
    root.render(
      <p>
        Nie udało się otworzyć bazy postępów. Sprawdź dostęp do pamięci
        przeglądarki i odśwież stronę.
      </p>,
    )
  }
}
void boot()
