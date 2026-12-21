"use client"

import posthog from "posthog-js"
import { useEffect } from "react"

// Catches errors in the root layout, which app/error.tsx cannot.
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    posthog.captureException(error)
  }, [error])

  return (
    <html lang="en">
      <body>
        <main
          style={{
            display: "grid",
            placeContent: "center",
            height: "100vh",
            fontFamily: "sans-serif",
          }}
        >
          <h1>Something went wrong</h1>
        </main>
      </body>
    </html>
  )
}
