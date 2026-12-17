import assert from "node:assert/strict"

import { test, vi } from "vite-plus/test"

import { fetchViews } from "../app/_components/redis.ts"

// Effect snapshots process.env on the first config read, so this file sets it up front.
vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.example.test")
vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test-redis-token")
vi.stubEnv("VERCEL_ENV", "preview")

test("preview deployments read views without incrementing", async () => {
  const commands: unknown[] = []
  vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
    commands.push(JSON.parse(String(init?.body)))
    return Response.json({ result: 5 })
  })

  assert.equal(await fetchViews("post", true), 5)
  assert.deepEqual(commands, [["HGET", "views", "post"]])
})
