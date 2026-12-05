/**
 * Responsive AVIF/WebP variants of a Wix static media URL.
 * The original URL stays the <img> fallback. Widths never exceed the
 * transform already in the URL, so the picture does not upscale.
 */

export type WixPicture = {
  avifSrcSet: string;
  webpSrcSet: string;
  preloadHref: string;
  width: number;
  height: number;
};

const MEDIA =
  /^https:\/\/static\.wixstatic\.com\/media\/([^/?#]+)\/v1\/(fill|fit)\/([^/]+)\/([^/?#]+)$/;

const WIDTHS = [480, 768, 1000];

export function wixPicture(url: string, widths: number[] = WIDTHS): WixPicture | null {
  const match = url.match(MEDIA);
  if (!match) return null;
  const [, id, mode, params, file] = match;
  const width = Number(params.match(/(?:^|,)w_(\d+)/)?.[1]);
  const height = Number(params.match(/(?:^|,)h_(\d+)/)?.[1]);
  if (!width || !height) return null;
  const base = file.replace(/\.(?:png|jpe?g|webp|gif|avif)$/i, '');
  const chosen = [...new Set(widths.filter((item) => item > 0 && item < width).concat(width))].sort(
    (a, b) => a - b,
  );
  const entry = (format: 'avif' | 'webp', pixels: number) => {
    const nextHeight = Math.max(1, Math.round((height * pixels) / width));
    const href =
      `https://static.wixstatic.com/media/${id}/v1/${mode}/` +
      `w_${pixels},h_${nextHeight},al_c,q_75,enc_${format}/${base}.${format}`;
    return { href, descriptor: `${href} ${pixels}w` };
  };
  const avif = chosen.map((pixels) => entry('avif', pixels));
  const webp = chosen.map((pixels) => entry('webp', pixels));
  const preload = avif.find((item) => item.descriptor.endsWith(' 768w')) ?? avif[avif.length - 1];
  return {
    avifSrcSet: avif.map((item) => item.descriptor).join(', '),
    webpSrcSet: webp.map((item) => item.descriptor).join(', '),
    preloadHref: preload.href,
    width,
    height,
  };
}
