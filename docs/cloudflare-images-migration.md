# Cloudflare Images migration

tifan.me is moving its images from Cloudinary to Cloudflare: originals in an R2 bucket on `img.tifan.me`, resized on request by Cloudflare Images transformations, on the Images Free plan. Cloudinary keeps serving every image until the cutover step below passes.

## Steps

1. **Check the Cloudflare account.** The `tifan.me` zone and the new R2 bucket must be in the same Cloudflare account. Done when the zone shows in that account (dashboard, `cf`, or the Cloudflare MCP).
2. **Copy the originals to R2.** Use the bucket `tifan-me-images`. Download each original from `https://res.cloudinary.com/tifan/image/upload/<publicId>` and upload it with the public ID as the object key, without an extension, and the original `Content-Type`. Keeping the keys identical leaves `content/` and `app/(home)/projects/data.ts` unchanged. The Cloudflare MCP reaches only the Cloudflare API, so a temporary Worker with an R2 binding did the fetch and put, and was deleted afterwards. Done when every public ID listed under [Current Cloudinary usage](#current-cloudinary-usage) exists in the bucket with the same byte size as on Cloudinary.
3. **Serve the bucket on `img.tifan.me`.** Connect the bucket to the custom domain in R2 settings, then turn on Transformations for the `tifan.me` zone (Images > Transformations). Sources in the same zone are allowed, so leave the origin allowlist as it is. A new custom domain serves originals within a minute, but transformations return error `9408` (source fetch 403) until its SSL status is active, a few minutes later. Done when `https://img.tifan.me/cdn-cgi/image/width=768,format=auto/projects/puri` returns an image 768 px wide.
4. **Switch the code.** Replace each Cloudinary URL with its Cloudflare equivalent from the [mapping table](#transformation-mapping): the loader in `app/loader.js`, the two fetches in `app/_components/hosted-image.tsx` (formerly `CloudinaryImage` with a `publicId` prop, now `HostedImage` with `src`), and the `res.cloudinary.com` entry in `next.config.js`. Done when `rg -i 'cloudinary|publicId' app content` finds nothing, and `vp run check`, `vp test run`, and `vp run build` pass.
5. **Verify the rendered pages.** Run the site and inspect `/about`, `/projects`, and a post that uses `<Image>`. Every image loads from `img.tifan.me`, has the same layout as before, and shows a blur placeholder while loading. Done when screenshots of all three pages match production.
6. **Cut over.** Ship through the normal deploy. Done when production pages load no request from `res.cloudinary.com`.
7. **Retire Cloudinary.** Skipped: Tifan chose to keep the Cloudinary account. The site no longer uses it. See [Cloudinary account access](#cloudinary-account-access).

## Current Cloudinary usage

The site uses Cloudinary only for delivery, on cloud `tifan`. It has no SDK, upload code, or environment variables. Public IDs in use:

- `projects/crumpled-paper`, `projects/byebyesick`, `projects/puri` (project covers, 16:10)
- `blog/potrait-shrimp-pond`, `blog/potrait-presentation` (about page; the first also in the `_lorem` draft)

Find any new ones with `rg -n 'HostedImage|<Image src|image:' app content`.

## Transformation mapping

The named transformations were checked against live responses on 2026-12-17:

| Cloudinary URL                   | What it returns                                                | Cloudflare equivalent                                            |
| -------------------------------- | -------------------------------------------------------------- | ---------------------------------------------------------------- |
| `$w_<width>/t_auto/<id>`         | Image resized to `<width>`, best format for the browser        | `/cdn-cgi/image/width=<width>,format=auto,onerror=redirect/<id>` |
| `$w_<width>/t_1/fl_getinfo/<id>` | JSON with `output.height` after resizing to `<width>`          | `/cdn-cgi/image/width=<width>,format=json/<id>`                  |
| `t_placeholder/<id>`             | WebP about 100 px wide, under 100 bytes, used as `blurDataURL` | `/cdn-cgi/image/width=100,blur=50/<id>`                          |

`format=json` returns `{"width":768,"height":480,"original":{...}}`, with `height` at the top level instead of under `output`. The placeholder comes back in the source format (a PNG of a few hundred bytes for a PNG source), which works as `blurDataURL`.

`onerror=redirect` in the loader URL makes Cloudflare answer a failed transformation with a 307 to the original file. `img.tifan.me` accepts any width from anyone, so someone can use up the monthly free limit; after that, new sizes return error `9422`, and the redirect keeps browser images showing (at full size) until the month resets. The component's height and placeholder fetches have no such fallback: a page built after the limit is reached renders a new image as nothing.

## Adding an image

Upload the original to the `tifan-me-images` bucket with the key you will pass as `src` (for example `blog/my-photo`), without an extension, and with its `Content-Type`. Then use `<Image src="blog/my-photo" alt="..." />` in MDX.

## Free plan limits

From the [Images pricing page](https://developers.cloudflare.com/images/pricing/), dated 2026-12-08:

- 5,000 unique transformations per calendar month. One source image with one set of options counts once per month, however many visitors see it. `format` and `quality` do not make a transformation unique.
- Past 5,000, cached transformations keep working and new ones return error `9422`. The Free plan never bills.
- Storing images in Cloudflare Images itself needs the Paid plan. R2 storage avoids that: 10 GB free, then $0.0185 per GB-month from 2027-01-01.

Each image costs about 4 transformations a month: the 1x and 2x widths, the placeholder, and the JSON height lookup. The `events.imagesTransformations` analytics dataset records `format=json` requests as transformations. Because `format` is ignored for uniqueness, the lookup is free only when the page also loads that exact width, and Next.js loads 828 and 1920 for a 768 px image. The site's 5 images use about 20 to 25. The cost depends on how many images and sizes are viewed each month, not on traffic.

## Cloudinary account access

The Cloudinary owner login is linked to GitHub, and Cloudinary locks the email of a linked user. GitHub login works only while the matching address is the GitHub primary email. Tifan added a second Master Admin user with an email and password to get around this. Use that user to sign in. Leave the account alone unless Tifan asks to close it.
