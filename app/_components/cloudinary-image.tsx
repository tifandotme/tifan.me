import "server-only"
import Image, { type ImageProps } from "next/image"

export type CloudinaryImageProps = Omit<
  ImageProps,
  "src" | "height" | "placeholder" | "blurDataURL"
> & {
  publicId: string
  width: number
}

export async function CloudinaryImage({ publicId, width, ...props }: CloudinaryImageProps) {
  try {
    const imageResponse = await fetch(
      `https://img.tifan.me/cdn-cgi/image/width=${width},format=json/${publicId}`,
      { cache: "force-cache" },
    )
    if (!imageResponse.ok) {
      throw new Error(`Failed to fetch image metadata: ${imageResponse.status}`)
    }

    const imageInfo: unknown = await imageResponse.json()
    if (
      typeof imageInfo !== "object" ||
      imageInfo === null ||
      !("height" in imageInfo) ||
      typeof imageInfo.height !== "number" ||
      !Number.isSafeInteger(imageInfo.height) ||
      imageInfo.height < 1
    ) {
      throw new Error("Cloudflare returned invalid image dimensions")
    }
    const { height } = imageInfo

    const placeholderResponse = await fetch(
      `https://img.tifan.me/cdn-cgi/image/width=100,blur=50,format=webp/${publicId}`,
      { cache: "force-cache" },
    )
    if (!placeholderResponse.ok) {
      throw new Error(`Failed to fetch image placeholder: ${placeholderResponse.status}`)
    }
    const contentType = placeholderResponse.headers.get("content-type")
    if (!contentType?.startsWith("image/")) {
      throw new Error("Cloudflare returned an invalid image placeholder")
    }
    const placeholder = Buffer.from(await placeholderResponse.arrayBuffer())
    const blurDataURL = `data:${contentType};base64,${placeholder.toString("base64")}`

    return (
      // eslint-disable-next-line jsx-a11y/alt-text
      <Image
        src={publicId}
        width={width}
        height={height}
        placeholder="blur"
        blurDataURL={blurDataURL}
        {...props}
      />
    )
  } catch (err) {
    console.error(err instanceof Error ? err.message : "An error occured")
    return null
  }
}
