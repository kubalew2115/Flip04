import { useState } from 'react'
import { motion } from 'motion/react'
import {
  Award,
  ChevronRight,
  Download,
  Upload,
  Flame,
  Zap,
  CalendarDays,
  Medal,
  GraduationCap,
} from 'lucide-react'
import {
  totalQuestions,
  awards,
  day,
  level,
  ids,
  mastered,
  pool,
  score,
  consecutive,
  type State,
} from './model'
export const format = (t: number) =>
  new Date(t).toLocaleString('pl-PL', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
export function Bar({ percent }: { percent: number }) {
  return (
    <div className="bar">
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: Math.min(100, percent) + '%' }}
        transition={{ duration: 0.48 }}
      />
    </div>
  )
}
export function Stats({
  s,
  result,
  upload,
  download,
  exam,
}: {
  s: State
  result: (i: number) => void
  upload: () => void
  download: () => void
  exam: () => void
}) {
  const rs = Object.values(s.records),
    total = rs.reduce((a, r) => a + r.attempts, 0),
    m = mastered(s),
    pct = (m / ids.length) * 100
  return (
    <div className="page">
      <h2>Statystyki</h2>
      <Activity s={s} />
      <section>
        <div className="row">
          <h3>
            <Zap /> Poziom {level(s)}
          </h3>
          <b>{s.xp} XP</b>
        </div>
        <Bar percent={(s.xp % 200) / 2} />
        <small>Do kolejnego poziomu brakuje {200 - (s.xp % 200)} XP</small>
        <div className="metrics">
          {[
            [Flame, s.best, 'Najlepsza seria'],
            [CalendarDays, consecutive(s), 'Dni z rzędu'],
            [
              Medal,
              total ? Math.round((s.xp * 10) / total) + '%' : '—',
              'Skuteczność',
            ],
          ].map(([Icon, n, label]: any) => (
            <div key={label}>
              <Icon />
              <b>{n}</b>
              <small>{label}</small>
            </div>
          ))}
        </div>
      </section>
      <section>
        <h3>Opanowanie bazy</h3>
        <div className="row mastery">
          <div className="progressRing">
            <svg viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="44" />
              <motion.circle
                cx="50"
                cy="50"
                r="44"
                pathLength={100}
                strokeDasharray="100"
                initial={{ strokeDashoffset: 100 }}
                animate={{ strokeDashoffset: 100 - pct }}
              />
            </svg>
            {+pct.toFixed(1)}%
          </div>
          <div className="grow">
            {Object.entries({
              'W bazie': totalQuestions,
              'Do nauki': ids.length,
              Wyświetlone: rs.filter((r) => r.seen).length,
              'Poprawne min. raz': rs.filter((r) => r.good).length,
              Opanowane: m,
              'Do powtórki': pool(s, 3).length,
              'Ostatnio błędne': pool(s, 2).length,
            }).map(([label, n]) => (
              <div className="row" key={label}>
                {label}
                <b>{n}</b>
              </div>
            ))}
          </div>
        </div>
        <small>
          Opanowanie wymaga poprawnych odpowiedzi w trzech różnych sesjach bez
          błędu. Statystyki nauki i egzaminy liczymy osobno.
        </small>
      </section>
      <section>
        <h3>
          <Award /> Odznaki
        </h3>
        <div className="grid grid-cols-2 gap-3">
          {awards(s).map(([name]) => (
            <div
              key={name}
              className={'badge ' + (s.badges.includes(name) ? 'earned' : '')}
            >
              <Medal />
              {name}
            </div>
          ))}
        </div>
      </section>
      <section>
        <h3>
          <GraduationCap /> Egzaminy próbne
        </h3>
        {!s.history.length && <p>Brak zakończonych egzaminów.</p>}
        {s.history.map((e, i) => (
          <button className="row item" key={i} onClick={() => result(i)}>
            {format(e.finished)}
            <b>{score(e)}/40</b>
            <ChevronRight />
          </button>
        ))}
        <button className="primary" onClick={exam}>
          Rozpocznij egzamin
        </button>
      </section>
      <section>
        <h3>Kopia postępów</h3>
        <p>Plik JSON zawiera również lokalne zgłoszenia błędów.</p>
        <div className="flex gap-2">
          <button className="item" onClick={download}>
            <Download /> Eksport
          </button>
          <button className="item" onClick={upload}>
            <Upload /> Import
          </button>
        </div>
      </section>
    </div>
  )
}
function Activity({ s }: { s: State }) {
  const [range, setRange] = useState(7),
    [back, setBack] = useState(0)
  const days = Array.from({ length: range }, (_, i) => day(i - range + 1))
  const values = days.map((key) => s.days[key] ?? 0)
  const max = Math.max(1, ...values)
  const when = (key: string) =>
    new Date(key + 'T12:00').toLocaleDateString('pl-PL', {
      day: 'numeric',
      month: 'short',
    })
  const selected = range - back - 1
  return (
    <div className="activity">
      <div className="row">
        <h3>Aktywność</h3>
        <div className="periods">
          {[7, 14, 30].map((n) => (
            <button
              key={n}
              aria-pressed={range === n}
              onClick={() => {
                setRange(n)
                setBack(0)
              }}
            >
              {n} dni
            </button>
          ))}
        </div>
      </div>
      <div
        className="chart"
        role="group"
        aria-label="Liczba odpowiedzi każdego dnia"
      >
        {days.map((key, i) => (
          <button
            key={key}
            aria-pressed={i === selected}
            aria-label={when(key) + ', liczba odpowiedzi ' + values[i]}
            onClick={() => setBack(range - i - 1)}
            onPointerEnter={(ev) => {
              if (ev.pointerType === 'mouse') setBack(range - i - 1)
            }}
          >
            <motion.i
              initial={{ height: 4 }}
              animate={{ height: 4 + (values[i] / max) * 76 }}
              transition={{ duration: 0.32 }}
            />
          </button>
        ))}
      </div>
      <div className="row chartAxis">
        <small>{when(days[0])}</small>
        <small>Dzisiaj</small>
      </div>
      <div className="row chartResult" aria-live="polite">
        <span>
          {when(days[selected])} · Odpowiedzi <b>{values[selected]}</b>
        </span>
        <span>
          Razem <b>{values.reduce((a, b) => a + b, 0)}</b>
        </span>
      </div>
    </div>
  )
}
