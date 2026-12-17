import assert from "node:assert/strict"

import { afterEach, test, vi } from "vite-plus/test"

vi.mock("server-only", () => ({}))

const { CloudinaryImage } = await import("../app/_components/cloudinary-image.tsx")

/* eslint-disable no-await-in-loop -- Cases share a fetch stub and must run sequentially. */

afterEach(() => {
  vi.restoreAllMocks()
})

const placeholderBytes = new Uint8Array([82, 73, 70, 70])

function stubFetch(info: () => Response, placeholder: () => Response) {
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) =>
    String(input).includes("format=json") ? info() : placeholder(),
  )
}

test("renders height and blur placeholder from Cloudflare responses", async () => {
  stubFetch(
    () => Response.json({ width: 770, height: 577, original: { width: 4624, height: 3468 } }),
    () => new Response(placeholderBytes, { headers: { "content-type": "image/webp" } }),
  )

  const element = await CloudinaryImage({ publicId: "blog/portrait", width: 770, alt: "Portrait" })

  assert.ok(element)
  assert.equal(element.props.src, "blog/portrait")
  assert.equal(element.props.width, 770)
  assert.equal(element.props.height, 577)
  assert.equal(element.props.blurDataURL, "data:image/webp;base64,UklGRg==")
})

test("renders nothing when Cloudflare returns unusable data", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {})
  const goodInfo = () => Response.json({ width: 768, height: 480 })
  const goodPlaceholder = () =>
    new Response(placeholderBytes, { headers: { "content-type": "image/png" } })

  for (const [name, info, placeholder] of [
    ["metadata 403", () => new Response("ERROR 9408", { status: 403 }), goodPlaceholder],
    ["no height", () => Response.json({ width: 768 }), goodPlaceholder],
    ["zero height", () => Response.json({ width: 768, height: 0 }), goodPlaceholder],
    ["placeholder 404", goodInfo, () => new Response("not found", { status: 404 })],
    [
      "placeholder not an image",
      goodInfo,
      () => new Response("ERROR 9422", { headers: { "content-type": "text/plain" } }),
    ],
  ] as const) {
    stubFetch(info, placeholder)
    assert.equal(
      await CloudinaryImage({ publicId: "projects/puri", width: 768, alt: "Puri" }),
      null,
      name,
    )
  }
})
