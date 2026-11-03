/** Mail clients can't show SVG or relative URLs: only pass real raster images through. */
export function emailImageUrl(url: string | undefined): string | null {
  if (!url || !/^https:\/\//i.test(url)) return null;
  return /\.svg(\?|$)/i.test(url) ? null : url;
}
