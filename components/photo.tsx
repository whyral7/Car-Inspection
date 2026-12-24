/**
 * A photograph from public/photos, made ahead of time by brand/scripts/build-photos.mjs as AVIF and WebP, so
 * a phone on 4G gets a small file and the image service is never used. `wide` swaps in another crop from
 * 768px up. Fills its box; pass "" as `alt` where the words beside it already say what it shows.
 */
export function Photo({ name, wide, alt, width, height, eager = false, className = "" }: { name: string; wide?: string; alt: string; width: number; height: number; eager?: boolean; className?: string }) {
  return (
    <picture>
      {wide && <source media="(min-width: 768px)" type="image/avif" srcSet={`/photos/${wide}.avif`} />}
      {wide && <source media="(min-width: 768px)" type="image/webp" srcSet={`/photos/${wide}.webp`} />}
      <source type="image/avif" srcSet={`/photos/${name}.avif`} />
      {/* Already compressed and cropped, see above. */}
      <img src={`/photos/${name}.webp`} alt={alt} width={width} height={height} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} decoding="async" className={`bg-highlight object-cover ${className}`} />
    </picture>
  );
}
