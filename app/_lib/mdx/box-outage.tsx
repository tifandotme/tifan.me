"use client"

import { cn } from "cn"
import { useState } from "react"

interface Item {
  name: string
  note: string
  /** Stored off the server, but unreadable without something that lived on it. */
  locked?: boolean
}

const elsewhere: Item[] = [
  { name: "15 git repositories", note: "GitHub" },
  { name: "Dotfiles and encrypted secrets", note: "GitHub" },
  { name: "Actual Budget data", note: "nightly upload to GCS" },
  { name: "Shell history", note: "my Mac, minus box after 11 Dec" },
  { name: "13 Dec restic backup", note: "GCS, password only on box", locked: true },
]

const onlyOnBox: Item[] = [
  { name: "Windmill database", note: "run history and schedules" },
  { name: "Atuin server accounts", note: "volume never backed up" },
  { name: "WhatsApp pairing", note: "has to be paired again" },
  { name: "TLS certificates", note: "certbot copy only on box" },
  { name: "About 250 commits", note: "never pushed" },
  { name: "Firewall rules", note: "never written down" },
]

const cameBack = elsewhere.filter((item) => !item.locked).length
const unreadable = elsewhere.length - cameBack

function Lane({
  title,
  items,
  offline,
  onBox = false,
}: {
  title: string
  items: Item[]
  offline: boolean
  onBox?: boolean
}) {
  return (
    <div className="rounded-lg border bg-[var(--prose-pre-bg)] p-4">
      <h3 className="mb-3 font-mono text-sm font-semibold text-muted-darker uppercase">{title}</h3>
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {items.map((item) => {
          const fate = item.locked ? "unreadable" : onBox ? "lost" : "came back"

          return (
            <li key={item.name} className="leading-snug">
              <span className="block">{item.name}</span>
              <span className="block text-sm text-muted">
                {item.note}
                {offline && (
                  <>
                    {" · "}
                    <span
                      className={cn(
                        "font-semibold",
                        fate === "came back" && "text-emerald-700 dark:text-emerald-400",
                        fate === "unreadable" && "text-amber-700 dark:text-amber-400",
                        fate === "lost" && "text-rose-700 dark:text-rose-400",
                      )}
                    >
                      {fate}
                    </span>
                  </>
                )}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/**
 * Shows where each thing on `box` lived, then what is left when the server goes offline.
 */
export function BoxOutage() {
  const [offline, setOffline] = useState(false)

  return (
    <div className="not-prose my-8" role="group" aria-label="What survived the outage">
      <div className="grid gap-4 sm:grid-cols-2">
        <Lane title="Copy somewhere else" items={elsewhere} offline={offline} />
        <Lane title="Only on box" items={onlyOnBox} offline={offline} onBox />
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p aria-live="polite" className="m-0 text-sm text-muted">
          {offline
            ? `${cameBack} came back, ${unreadable} was unreadable, ${onlyOnBox.length} are lost unless the old disk returns.`
            : "Where each thing lived on 13 December."}
        </p>
        <button
          type="button"
          aria-pressed={offline}
          onClick={() => setOffline((value) => !value)}
          className="no-js cursor-default rounded-md border px-3 py-1.5 text-sm font-medium transition-colors duration-150 hover:bg-[var(--prose-pre-bg)] focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {offline ? "Reset" : "Take box offline"}
        </button>
      </div>
    </div>
  )
}
