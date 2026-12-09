import Image, { type StaticImageData } from "next/image";

/** One screenshot of the app, taken in both themes. */
export type Shot = { light: StaticImageData; dark: StaticImageData };

// The text column is 640px wide from the md breakpoint up.
const SIZES = "(min-width: 768px) 640px, 100vw";

/** The image for the theme in use. Only that one is loaded. */
export function ThemedImage({
  shot,
  alt,
  sizes = SIZES,
  className = "",
}: {
  shot: Shot;
  alt: string;
  sizes?: string;
  className?: string;
}) {
  return (
    <>
      <Image
        src={shot.light}
        alt={alt}
        sizes={sizes}
        quality={90}
        className={`dark:hidden ${className}`}
      />
      <Image
        src={shot.dark}
        alt={alt}
        sizes={sizes}
        quality={90}
        className={`hidden dark:block ${className}`}
      />
    </>
  );
}

/**
 * A screenshot in a guide, with a line under it saying what it shows. It
 * is never drawn larger than it was taken (the files are at 2x).
 */
export function Screenshot({
  shot,
  caption,
  alt = caption,
}: {
  shot: Shot;
  caption: string;
  /** For screen readers, when the caption doesn't describe the picture. */
  alt?: string;
}) {
  return (
    <figure className="not-prose my-6">
      <div
        className="overflow-hidden rounded-lg border"
        style={{ maxWidth: shot.light.width / 2 }}
      >
        <ThemedImage
          shot={shot}
          alt={alt}
          className="h-auto w-full"
        />
      </div>
      <figcaption className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
        {caption}
      </figcaption>
    </figure>
  );
}
