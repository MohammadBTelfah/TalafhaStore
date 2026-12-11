/* Ask the image CDN for a right-sized, modern-format copy (WebP/AVIF via f_auto).
   Other URLs are returned unchanged. */
export function optimizeImg(url, width = 800) {
  if (!url) return url;
  const s = String(url);
  // Cloudinary: .../image/upload/<transforms>/v123/folder/file.png
  const m = s.match(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.*)$/);
  if (m) {
    const rest = m[2];
    // already has a transformation segment (e.g. "w_400,..."): leave it alone
    if (/^[a-z]{1,3}_[^/]*\//.test(rest)) return s;
    return `${m[1]}f_auto,q_auto,c_limit,w_${width}/${rest}`;
  }
  // Unsplash supports the same via query params
  if (s.startsWith("https://images.unsplash.com/")) {
    const u = new URL(s);
    u.searchParams.set("auto", "format");
    u.searchParams.set("w", String(width));
    if (!u.searchParams.has("q")) u.searchParams.set("q", "75");
    return u.toString();
  }
  return s;
}
