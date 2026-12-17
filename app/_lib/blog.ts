import fs from "node:fs/promises"
import path from "node:path"

import { evaluate } from "@mdx-js/mdx"
import { Effect, Schema } from "effect"
import React from "react"
import * as devJsx from "react/jsx-dev-runtime"
import * as prodJsx from "react/jsx-runtime"
import { VFile } from "vfile"
import { matter } from "vfile-matter"

import { components } from "./mdx/components"
import { mdxOptions } from "./mdx/options"
import { slugify } from "./utils"

const development = process.env.NODE_ENV !== "production"

const runtime = development
  ? {
      Fragment: devJsx.Fragment,
      jsxDEV: devJsx.jsxDEV,
      development: true as const,
    }
  : {
      Fragment: prodJsx.Fragment,
      jsx: prodJsx.jsx,
      jsxs: prodJsx.jsxs,
      development: false as const,
    }

class ContentDirectoryError extends Schema.TaggedError<ContentDirectoryError>()(
  "ContentDirectoryError",
  {
    dir: Schema.String,
    reason: Schema.String,
  },
) {}

class ContentFileError extends Schema.TaggedError<ContentFileError>()("ContentFileError", {
  file: Schema.String,
  reason: Schema.String,
}) {}

class FrontmatterError extends Schema.TaggedError<FrontmatterError>()("FrontmatterError", {
  file: Schema.String,
  reason: Schema.String,
}) {}

const FrontmatterSchema = Schema.Struct({
  title: Schema.NonEmptyString,
  description: Schema.NonEmptyString,
  publishedAt: Schema.String.check(Schema.isPattern(/^\d{4}-\d{2}-\d{2}$/)),
  lang: Schema.Literals(["en", "id"]),
})

type Frontmatter = Schema.Schema.Type<typeof FrontmatterSchema>

function getErrorReason(error: unknown) {
  return error instanceof Error ? error.message : String(error)
}

/**
 * Extract headings from a raw MDX source.
 */
function extractHeadings(source: string) {
  const lines = source.split("\n")

  let isInsideCodeBlock = false
  const matches = lines.filter((line) => {
    if (line.startsWith("```")) isInsideCodeBlock = !isInsideCodeBlock
    if (isInsideCodeBlock) return false
    return /^\s*##\s.*/.test(line)
  })

  return matches.map((line) => {
    const text = line.replace(/^(\s*##\s*)/, "")
    return {
      text,
      slug: slugify(text),
    }
  })
}

/**
 * Return paths to all MDX files in the content directory and its subdirectories.
 */
const findMDXFiles = Effect.fn("findMDXFiles")(function* () {
  const contentPath = path.join(process.cwd(), "content")
  const exists = yield* Effect.promise(() =>
    fs.access(contentPath).then(
      () => true,
      () => false,
    ),
  )

  if (!exists) {
    return []
  }

  const files = yield* Effect.tryPromise({
    try: () =>
      fs.readdir(contentPath, {
        recursive: true,
        encoding: "utf-8",
      }),
    catch: (error) =>
      new ContentDirectoryError({
        dir: "content",
        reason: getErrorReason(error),
      }),
  })

  return files.filter(
    (file) => path.extname(file) === ".mdx" && !path.basename(file).startsWith("_"),
  )
})

const decodeFrontmatter = Schema.decodeUnknownEffect(FrontmatterSchema)

const validateFrontmatter = Effect.fn("validateFrontmatter")(function* (
  frontmatter: Frontmatter,
  file: string,
) {
  if (Number.isNaN(new Date(frontmatter.publishedAt).getTime())) {
    return yield* new FrontmatterError({
      file,
      reason: "Invalid date value for publishedAt",
    })
  }

  return frontmatter
})

/**
 * Parse an MDX file and return its frontmatter, content, and headings.
 */
const parseMDXFile = Effect.fn("parseMDXFile")(function* (file: string) {
  const contentFile = path.join("content", file)

  const source = yield* Effect.tryPromise({
    try: () => fs.readFile(path.join(process.cwd(), "content", file), "utf-8"),
    catch: (error) =>
      new ContentFileError({
        file: contentFile,
        reason: getErrorReason(error),
      }),
  })

  const headings = extractHeadings(source)

  const vfile = new VFile(source)
  matter(vfile, { strip: true })

  const frontmatter = yield* decodeFrontmatter(vfile.data["matter"] ?? {}).pipe(
    Effect.mapError(
      (error) =>
        new FrontmatterError({
          file: contentFile,
          reason: getErrorReason(error),
        }),
    ),
    Effect.flatMap((decoded) => validateFrontmatter(decoded, contentFile)),
  )

  const { default: MDXContent } = yield* Effect.tryPromise({
    try: () =>
      evaluate(vfile, {
        ...mdxOptions,
        ...runtime,
      }),
    catch: (error) =>
      new ContentFileError({
        file: contentFile,
        reason: getErrorReason(error),
      }),
  })

  const content = React.createElement(MDXContent, { components })

  return { frontmatter, content, headings }
})

const getAllPostsEffect = Effect.gen(function* () {
  const files = yield* findMDXFiles()

  const posts = yield* Effect.all(
    files.map((file) =>
      parseMDXFile(file).pipe(
        Effect.map(({ frontmatter, content, headings }) => {
          const slug = slugify(path.basename(file, ".mdx"))

          return {
            ...frontmatter,
            content,
            headings,
            slug,
            url: "/blog/" + slug,
          }
        }),
      ),
    ),
  )

  return posts.toSorted((a, b) => Intl.Collator().compare(b.publishedAt, a.publishedAt))
})

export async function getAllPosts() {
  return Effect.runPromise(getAllPostsEffect)
}

/**
 * Return published post slugs without compiling MDX.
 */
export async function getPostSlugs() {
  const files = await Effect.runPromise(findMDXFiles())
  return files.map((file) => slugify(path.basename(file, ".mdx")))
}

export async function getPostBySlug(slug: string) {
  const posts = await getAllPosts()
  return posts.find((post) => post.slug === slug)
}
