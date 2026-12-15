"use client"

import { cn } from "cn"
import { useEffect, useState } from "react"

type Who = "biznet" | "me"

interface TimelineEvent {
  who: Who
  /** Days after 14 December, so 13 December is -1. */
  day: -1 | 0
  hour: number
  minute: number
  /** Shown as "about" because the time comes from message timestamps. */
  approx?: boolean
  text: string
}

const events: TimelineEvent[] = [
  {
    who: "me",
    day: -1,
    hour: 16,
    minute: 21,
    text: "First full restic backup. Its password exists only on box.",
  },
  { who: "me", day: 0, hour: 2, minute: 41, text: "Last nightly Actual Budget upload to GCS." },
  {
    who: "biznet",
    day: 0,
    hour: 6,
    minute: 45,
    text: "Biznet detects abnormal activity on an Object Storage node.",
  },
  {
    who: "biznet",
    day: 0,
    hour: 7,
    minute: 45,
    text: "Disruption also detected on GIO Enterprise Cloud.",
  },
  {
    who: "me",
    day: 0,
    hour: 9,
    minute: 12,
    approx: true,
    text: "Hidekihoster says the Singapore VPS is unavailable. Refund starts.",
  },
  {
    who: "biznet",
    day: 0,
    hour: 9,
    minute: 30,
    text: "Biznet blocks international traffic as mitigation.",
  },
  { who: "biznet", day: 0, hour: 10, minute: 0, text: "The attack reaches two NEO Lite clusters." },
  { who: "me", day: 0, hour: 10, minute: 20, approx: true, text: "box stops answering." },
  {
    who: "me",
    day: 0,
    hour: 10,
    minute: 34,
    approx: true,
    text: "I order a Contabo VPS in Singapore.",
  },
  { who: "biznet", day: 0, hour: 10, minute: 36, text: 'First public post on X: "major outage".' },
  {
    who: "me",
    day: 0,
    hour: 11,
    minute: 16,
    approx: true,
    text: "Contabo puts the order on hold for identity verification.",
  },
  {
    who: "me",
    day: 0,
    hour: 15,
    minute: 1,
    approx: true,
    text: "Verification passes. Contabo sends the login details.",
  },
]

const dayNames = { [-1]: "Sun 13 Dec", 0: "Mon 14 Dec" } as const

const minutesOf = (event: TimelineEvent) => event.day * 24 * 60 + event.hour * 60 + event.minute

const pad = (n: number) => String(n).padStart(2, "0")

const firstDetection = events.find((event) => event.who === "biznet")!
const serverDown = events.find((event) => event.text === "box stops answering.")!
const gap = minutesOf(serverDown) - minutesOf(firstDetection)
const gapNote = `${Math.floor(gap / 60)} h ${pad(gap % 60)} min after Biznet first noticed.`

const tag = {
  biznet: {
    label: "Biznet",
    text: "text-amber-700 dark:text-amber-400",
    dot: "bg-amber-600 dark:bg-amber-400",
  },
  me: {
    label: "Me",
    text: "text-sky-700 dark:text-sky-400",
    dot: "bg-sky-600 dark:bg-sky-400",
  },
} as const

const STEP_MS = 1100

/**
 * Biznet's events and mine on one clock. Starts fully revealed, so it reads as a plain timeline
 * until someone presses play or drags the slider.
 */
export function OutageTimeline() {
  const [step, setStep] = useState(events.length)
  const [playing, setPlaying] = useState(false)

  const running = playing && step < events.length

  useEffect(() => {
    if (!running) return
    const id = setInterval(() => setStep((current) => current + 1), STEP_MS)
    return () => clearInterval(id)
  }, [running])

  const current = step > 0 ? events[step - 1]! : undefined
  const readout = current
    ? `${dayNames[current.day]}, ${current.approx ? "about " : ""}${pad(current.hour)}:${pad(current.minute)}`
    : "Before the first event"

  const toggle = () => {
    if (running) {
      setPlaying(false)
      return
    }
    if (step >= events.length) setStep(0)
    setPlaying(true)
  }

  return (
    <div
      className="not-prose my-8"
      role="group"
      aria-label="Biznet's outage and my own events on one clock"
    >
      <div className="no-js mb-5 flex flex-wrap items-center gap-x-4 gap-y-2">
        <button
          type="button"
          onClick={toggle}
          className="min-w-[5.5rem] cursor-default rounded-md border px-3 py-1.5 text-sm font-medium transition-colors duration-150 hover:bg-[var(--prose-pre-bg)] focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {running ? "Pause" : step >= events.length ? "Replay" : "Play"}
        </button>
        <input
          type="range"
          min={0}
          max={events.length}
          step={1}
          value={step}
          onChange={(event) => {
            setPlaying(false)
            setStep(Number(event.target.value))
          }}
          aria-label="Events shown"
          aria-valuetext={readout}
          className="min-w-[8rem] flex-1 accent-current"
        />
        <span className="font-mono text-sm text-muted">{readout}</span>
      </div>

      <ol className="m-0 ml-[5px] list-none border-l p-0">
        {events.map((event, index) => {
          const shown = index < step
          const latest = index === step - 1 && step < events.length
          const style = tag[event.who]

          return (
            <li
              key={`${event.day}-${event.hour}-${event.minute}-${event.who}`}
              className={cn(
                "relative pb-5 pl-6 leading-snug last:pb-0 motion-safe:transition-opacity motion-safe:duration-300",
                !shown && "opacity-25",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "absolute top-[0.4rem] -left-[5.5px] size-[10px] rounded-full",
                  style.dot,
                  latest && "ring-4 ring-foreground/20",
                )}
              />
              <span className="block font-mono text-sm text-muted">
                {dayNames[event.day]}, {event.approx ? "about " : ""}
                {pad(event.hour)}:{pad(event.minute)} ·{" "}
                <span className={cn("font-semibold", style.text)}>{style.label}</span>
              </span>
              <span className="block">{event.text}</span>
              {event === serverDown && (
                <span className="mt-1 block text-sm font-semibold">{gapNote}</span>
              )}
            </li>
          )
        })}
      </ol>

      <p className="m-0 mt-4 text-sm text-muted">
        All times WIB. Biznet's come from its official update and X post. Mine are approximate.
      </p>
    </div>
  )
}
