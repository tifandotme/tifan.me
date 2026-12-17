"use server"

import { createHmac } from "node:crypto"

import { Config, DateTime, Effect, Redacted, Schema } from "effect"
import { FetchHttpClient, HttpBody, HttpClient, HttpClientResponse } from "effect/http"

const decodeViews = HttpClientResponse.schemaBodyJson(
  Schema.Struct({
    result: Schema.NullOr(
      Schema.Union([
        Schema.Natural,
        Schema.NumberFromString.check(Schema.isInt(), Schema.isGreaterThanOrEqualTo(0)),
      ]),
    ),
  }),
)

// Counts a view only when the visitor's dedupe key is new, so reloads within the window
// return the current count.
const countUniqueView = `if redis.call("SET", KEYS[2], 1, "NX", "EX", 86400) then
  return redis.call("HINCRBY", KEYS[1], ARGV[1], 1)
end
return redis.call("HGET", KEYS[1], ARGV[1])`

export async function fetchViews(slug: string, increment = false): Promise<number | null> {
  return Effect.gen(function* () {
    const url = yield* Config.URL("UPSTASH_REDIS_REST_URL")
    const token = yield* Config.schema(
      Schema.Redacted(Schema.NonEmptyString),
      "UPSTASH_REDIS_REST_TOKEN",
    )
    // Preview deployments share the production database, so only production counts views.
    const vercelEnv = yield* Config.String("VERCEL_ENV").pipe(Config.withDefault("development"))

    let command: Array<string | number> = ["HGET", "views", slug]
    if (increment && vercelEnv === "production") {
      const { getPostSlugs } = yield* Effect.tryPromise(() => import("../_lib/blog"))
      if (!(yield* Effect.tryPromise(getPostSlugs)).includes(slug)) {
        return null
      }

      // One view per IP per post per UTC day. The user agent is left out because clients can
      // set it freely. The key is an HMAC salted with the Redis token and the date, so Redis
      // never stores raw IPs and keys cannot be linked across days.
      const { headers } = yield* Effect.tryPromise(() => import("next/headers"))
      const requestHeaders = yield* Effect.tryPromise(headers)
      const day = DateTime.formatIsoDateUtc(yield* DateTime.now)
      const ip = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ?? ""
      const visitor = createHmac("sha256", Redacted.value(token))
        .update([day, ip, slug].join("\n"))
        .digest("hex")
      command = ["EVAL", countUniqueView, 2, "views", `views:seen:${visitor}`, slug]
    }

    const client = HttpClient.filterStatusOk(yield* HttpClient.HttpClient)
    const response = yield* client.post(url, {
      headers: {
        Authorization: `Bearer ${Redacted.value(token)}`,
      },
      body: HttpBody.text(JSON.stringify(command)),
    })
    const { result } = yield* decodeViews(response)
    return result
  }).pipe(
    Effect.provide(FetchHttpClient.layer),
    Effect.provideService(FetchHttpClient.RequestInit, {
      next: { revalidate: 0 },
    }),
    Effect.match({
      onFailure: (error) => {
        console.error(error.message)
        return null
      },
      onSuccess: (views) => views,
    }),
    Effect.runPromise,
  )
}
