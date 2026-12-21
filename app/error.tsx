"use client"

import posthog from "posthog-js"
import { useEffect } from "react"

import { Icon } from "./_components/icon"

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  // An error boundary catches the error before autocapture sees it.
  useEffect(() => {
    posthog.captureException(error)
  }, [error])

  return (
    <main className="flex h-screen flex-col items-center justify-center gap-10 text-center font-sans text-balance">
      <h1 className="text-xl font-semibold text-foreground">Something went wrong</h1>
      <button
        className="inline-flex flex-row items-center justify-center gap-3 p-2.5 text-muted hover:text-foreground"
        type="button"
        onClick={reset}
      >
        <Icon id="loop" className="size-4" aria-hidden="true" />
        Try again
      </button>
    </main>
  )
}
