import assert from "node:assert/strict"

import { headers } from "next/headers"
import { test, vi } from "vite-plus/test"

import { fetchViews } from "../app/_components/redis.ts"

vi.mock("next/headers", () => ({ headers: vi.fn() }))
vi.mock("../app/_lib/blog.ts", () => ({ getPostSlugs: async () => ["post"] }))

// Effect snapshots process.env on the first config read, so this file sets it up front.
vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.example.test")
vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test-redis-token")
vi.stubEnv("VERCEL_ENV", "production")

/* eslint-disable no-await-in-loop -- Visits share a fetch stub and must run sequentially. */

test("production increments are limited to known posts and deduped per visitor", async () => {
  const commands: Array<Array<string | number>> = []
  vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
    commands.push(JSON.parse(String(init?.body)))
    return Response.json({ result: 5 })
  })
  const visit = async (forwardedFor: string, userAgent: string, slug = "post") => {
    vi.mocked(headers).mockResolvedValue(
      new Headers({ "x-forwarded-for": forwardedFor, "user-agent": userAgent }) as never,
    )
    return fetchViews(slug, true)
  }

  assert.equal(await visit("203.0.113.7", "Firefox", "not-a-post"), null)
  assert.equal(commands.length, 0)

  assert.equal(await visit("203.0.113.7", "Firefox"), 5)
  const [evalCommand, , keyCount, hash, seenKey, field] = commands[0] ?? []
  assert.deepEqual([evalCommand, keyCount, hash, field], ["EVAL", 2, "views", "post"])
  assert.match(String(seenKey), /^views:seen:[0-9a-f]{64}$/)
  assert.doesNotMatch(JSON.stringify(commands[0]), /203\.0\.113\.7|Firefox/)

  for (const [forwardedFor, userAgent] of [
    ["203.0.113.7, 10.0.0.1", "Firefox"],
    ["203.0.113.7", "Safari"],
    ["198.51.100.4", "Firefox"],
  ] as const) {
    await visit(forwardedFor, userAgent)
  }
  const seenKeys = commands.map((command) => command[4])
  assert.equal(seenKeys[1], seenKeys[0], "proxy hops after the client IP are ignored")
  assert.equal(seenKeys[2], seenKeys[0], "a changed user agent cannot bypass the IP limit")
  assert.notEqual(seenKeys[3], seenKeys[0], "IP separates visitors")
})
