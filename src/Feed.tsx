import {
  animate,
  motion,
  useMotionValue,
  useTransform,
  type MotionValue,
} from 'motion/react'
import { useLayoutEffect, useRef, useEffect, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  Check,
  ChevronDown,
  Flag,
  Layers,
  Maximize2,
  Mouse,
  X,
  ChevronsUp,
} from 'lucide-react'
import {
  active,
  letters,
  nextId,
  question,
  type State,
  type Card,
} from './model'
type Props = {
  s: State
  go: (d: number) => void
  pick: (i: number) => void
  save: () => void
  open: (p: string) => void
  blocked: boolean
}
const code =
  /^\s*(?:[.#<({]|SELECT |CREATE |INSERT |ALTER |UPDATE |DELETE |public |private |var |const |int |for |if )|[;{}=]|\(\)|&&|\|\|/i
function Text({ value }: { value: string }) {
  if (value.length > 100)
    return (
      <>
        {value
          .split(
            /((?:protected|private|public) [^{]{1,60}\{[^}]*\}|<[^>]{1,70}>)/g,
          )
          .map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part))}
      </>
    )
  return code.test(value) ? <code>{value}</code> : <>{value}</>
}
function Slide({
  c,
  s,
  current,
  pick,
  open,
  save,
  n,
  position,
}: Props & {
  c: Card
  current: boolean
  n: number
  position: MotionValue<number>
}) {
  // A fixed slot keeps the same screen position when React recycles its neighbours.
  const transform = useTransform(
    position,
    (page) => 'translate3d(0,' + (n - page) * 100 + '%,0)',
  )
  const initialPick = useRef(c.pick)
  const q = question(c.id),
    r = s.records[c.id],
    answered = c.pick !== undefined && !s.exam
  return (
    <motion.article
      style={{ transform }}
      className="slide"
      inert={!current}
      aria-hidden={!current}
    >
      <div className="sheet">
        <div
          className={
            'hero ' +
            (s.exam ? 'inExam ' : '') +
            (q.image ? 'illustrated' : q.text.length > 110 ? 'long' : '')
          }
        >
          <div className="meta">
            <span className="tag">
              <Layers size={15} />
              {s.exam ? 'Pytanie ' + (n + 1) + ' z 40' : 'Pytanie #' + q.id}
            </span>
            {!s.exam && (
              <div className="mini">
                <button
                  aria-label="Zapisz pytanie"
                  aria-pressed={!!r?.saved}
                  onClick={save}
                >
                  <Bookmark fill={r?.saved ? 'currentColor' : 'none'} />
                </button>
                <button aria-label="Zgłoś błąd" onClick={() => open('report')}>
                  <Flag />
                </button>
              </div>
            )}
          </div>
          <h1>
            <Text value={q.text} />
          </h1>
          {q.image && (
            <button
              className="picture"
              onClick={() => open('zoom')}
              aria-label="Powiększ ilustrację"
            >
              <img
                src={q.image}
                draggable={false}
                alt={'Ilustracja do pytania ' + q.id}
              />
              <Maximize2 />
            </button>
          )}
        </div>
        <div className="answers">
          {q.answers.map((a, i) => {
            const chosen = c.pick === i,
              good = answered && letters[i] === q.correct,
              bad = answered && chosen && !good
            return (
              <motion.button
                key={i}
                className={
                  'answer ' +
                  (good ? 'good' : bad ? 'bad' : chosen ? 'chosen' : '')
                }
                aria-pressed={chosen}
                aria-disabled={!!answered}
                onClick={() => pick(i)}
                animate={{
                  x:
                    bad && s.effects && initialPick.current === undefined
                      ? [0, -6, 6, -4, 4, 0]
                      : 0,
                }}
                transition={{ duration: 0.32 }}
                whileTap={!answered ? { scale: 0.98 } : undefined}
              >
                <b>{letters[i]}</b>
                <span>
                  <Text value={a} />
                </span>
                {good || bad || chosen ? (
                  <motion.i initial={{ scale: 0 }} animate={{ scale: 1 }}>
                    {bad ? <X /> : <Check />}
                  </motion.i>
                ) : (
                  <i />
                )}
                {good &&
                  chosen &&
                  s.effects &&
                  initialPick.current === undefined && (
                    <motion.strong
                      initial={{ opacity: 1, y: 0 }}
                      animate={{ opacity: 0, y: -46 }}
                      transition={{ duration: 1.2 }}
                    >
                      +10 XP
                    </motion.strong>
                  )}
              </motion.button>
            )
          })}
        </div>
      </div>
    </motion.article>
  )
}
export function Feed(props: Props) {
  const { s, go, pick, blocked } = props
  const f = active(s),
    index = f.index
  const box = useRef<HTMLDivElement>(null),
    position = useMotionValue(index)
  const [settled, setSettled] = useState(index)
  const [more, setMore] = useState(false)
  const prev = useRef(index),
    lock = useRef(0),
    lastWheel = useRef(0),
    sum = useRef(0)
  const drag = useRef<{
    origin: number
    start: number
    last: number
    t: number
    v: number
    scroll: boolean
    moved: boolean
  } | null>(null)
  const current = () =>
    box.current!.querySelector<HTMLElement>('article[aria-hidden=false]')!
  useLayoutEffect(() => {
    const el = current()
    const update = () =>
      setMore(el.scrollHeight - el.scrollTop - el.clientHeight > 2)
    const observer = new ResizeObserver(update)
    observer.observe(el)
    observer.observe(el.firstElementChild!)
    el.addEventListener('scroll', update)
    update()
    return () => {
      observer.disconnect()
      el.removeEventListener('scroll', update)
    }
  }, [index, f.cards[index].id])
  function snap() {
    position.stop()
    const remaining = Math.abs(index - position.get())
    if (!s.effects || remaining < 0.001 || Math.abs(index - prev.current) > 1) {
      position.jump(index)
      setSettled(index)
      return
    }
    // A rapid series of keys can advance beyond the preloaded window.
    if (remaining > 2) position.jump(index - Math.sign(index - position.get()))
    animate(position, index, {
      type: 'tween',
      duration: 0.16 + 0.18 * Math.min(remaining, 1),
      ease: [0.22, 0.68, 0.32, 1],
      onComplete: () => setSettled(index),
    })
  }
  useLayoutEffect(() => {
    if (index !== prev.current) {
      drag.current = null
      snap()
      prev.current = index
    }
  }, [index])
  function step(d: number) {
    if (
      (d < 0 && !index) ||
      (d > 0 && index === f.cards.length - 1 && f !== s.home)
    ) {
      snap()
      if (d > 0) go(d)
      return
    }
    go(d)
  }
  useEffect(() => {
    if (blocked) return
    function key(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return
      if (/^[1-4]$/.test(e.key)) pick(+e.key - 1)
      if (['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault()
        step(['ArrowDown', 'ArrowRight'].includes(e.key) ? 1 : -1)
      }
    }
    function wheel(e: WheelEvent) {
      if (e.ctrlKey || !e.deltaY) return
      e.preventDefault()
      const t = performance.now(),
        el = current(),
        d = e.deltaY * (e.deltaMode ? 35 : 1)
      if (t - lastWheel.current > 150) sum.current = 0
      lastWheel.current = t
      if (t < lock.current) {
        lock.current = Math.max(lock.current, t + 150)
        return
      }
      if (
        (d > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1) ||
        (d < 0 && el.scrollTop > 1)
      ) {
        el.scrollTop += d
        sum.current = 0
        return
      }
      sum.current += d
      if (Math.abs(sum.current) >= 36) {
        step(Math.sign(sum.current))
        sum.current = 0
        lock.current = t + 315
      }
    }
    const root = box.current!
    root.addEventListener('wheel', wheel, { passive: false })
    window.addEventListener('keydown', key)
    return () => {
      root.removeEventListener('wheel', wheel)
      window.removeEventListener('keydown', key)
    }
  })
  const last = f !== s.home && index === f.cards.length - 1
  // Keep the trailing card until an interrupted swipe has finished.
  const offset = Math.max(0, index - (settled < index - 1 ? 2 : 1))
  const cards = f.cards.slice(offset, index + (settled > index + 1 ? 3 : 2))
  if (f === s.home && index === f.cards.length - 1)
    cards.push({ id: nextId(s) })
  const suppress = useRef(false)
  // PointerUp obsługuje dotknięcie. Nie powtarzaj kliknięcia na otwartym właśnie dialogu.
  useEffect(() => {
    const el = box.current!
    const cancelDuplicate = (event: TouchEvent) => {
      if (suppress.current && event.cancelable) event.preventDefault()
    }
    el.addEventListener('touchend', cancelDuplicate, { passive: false })
    return () => el.removeEventListener('touchend', cancelDuplicate)
  }, [])
  return (
    <div className="stage">
      <div
        ref={box}
        className="viewport"
        onClickCapture={(e) => {
          if (suppress.current && e.detail) {
            e.stopPropagation()
            suppress.current = false
          }
        }}
        onPointerDown={(e) => {
          suppress.current = false
          if (!e.isPrimary) {
            drag.current = null
            snap()
            return
          }
          if (e.pointerType === 'mouse') return
          drag.current = {
            origin: position.get(),
            start: e.clientY,
            last: e.clientY,
            t: e.timeStamp,
            v: 0,
            scroll: false,
            moved: false,
          }
        }}
        onPointerMove={(e) => {
          const a = drag.current
          if (!a || !e.isPrimary) return
          const distance = e.clientY - a.start,
            el = current(),
            dy = e.clientY - a.last
          if (!a.moved) {
            if (Math.abs(distance) < 6) return
            a.moved = true
            a.origin = position.get()
            suppress.current = true
            a.scroll =
              distance < 0
                ? el.scrollTop + el.clientHeight < el.scrollHeight - 1
                : el.scrollTop > 1
            e.currentTarget.setPointerCapture(e.pointerId)
          }
          a.v = 0.35 * a.v + (0.65 * dy) / Math.max(4, e.timeStamp - a.t)
          a.t = e.timeStamp
          a.last = e.clientY
          if (a.scroll) {
            el.scrollTop -= dy
            return
          }
          position.stop()
          const resistance =
            (distance > 0 && !index) || (distance < 0 && last) ? 0.25 : 1
          const target =
            a.origin -
            (distance * resistance) /
              box.current!.getBoundingClientRect().height
          position.set(Math.max(index - 1, Math.min(index + 1, target)))
        }}
        onPointerCancel={() => {
          drag.current = null
          snap()
        }}
        onPointerUp={(e) => {
          const a = drag.current
          drag.current = null
          if (!a) return
          if (!a.moved) {
            const target = (e.target as HTMLElement).closest('button')
            if (target && e.pointerType === 'touch') {
              suppress.current = true
              target.click()
            }
            return
          }
          const v = e.timeStamp - a.t < 90 ? a.v : 0
          if (a.scroll) {
            if (Math.abs(v) > 0.2)
              current().scrollBy({ top: -v * 130, behavior: 'smooth' })
            return
          }
          const d = e.clientY - a.start
          if (
            Math.abs(d) > Math.min(110, box.current!.clientHeight * 0.18) ||
            (Math.abs(d) > 22 && v * d > 0 && Math.abs(v) > 0.48)
          )
            step(-Math.sign(d))
          else snap()
        }}
      >
        <div className="track">
          {cards.map((c, i) => (
            <Slide
              key={offset + i + '-' + c.id}
              {...props}
              c={c}
              position={position}
              n={offset + i}
              current={offset + i === index}
            />
          ))}
        </div>
      </div>
      <aside>
        <button
          title="Poprzednie pytanie"
          disabled={!index}
          onClick={() => step(-1)}
        >
          <ArrowUp />
        </button>
        <button title="Następne pytanie" onClick={() => step(1)}>
          <ArrowDown />
        </button>
      </aside>
      <button
        className="hint"
        onClick={() =>
          more
            ? current().scrollBy({
                top: current().clientHeight * 0.8,
                behavior: s.effects ? 'smooth' : 'instant',
              })
            : step(1)
        }
      >
        <Mouse />
        <ChevronsUp />
        <span>
          {more ? 'Pokaż więcej' : last ? 'Zakończ' : 'Przewiń dalej'}
        </span>
        <ChevronDown />
      </button>
    </div>
  )
}
