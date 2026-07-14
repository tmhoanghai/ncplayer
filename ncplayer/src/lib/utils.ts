/**
 * Decodes HTML entities in a string.
 * Helpful for YouTube titles which often contain &amp;, &#39;, etc.
 */
export function decodeHtml(html: string): string {
  const txt = document.createElement('textarea');
  txt.innerHTML = html;
  return txt.value;
}

/**
 * Cleans a YouTube title by removing common suffixes and decoding entities.
 */
export function cleanTitle(title: string): string {
  if (!title) return '';
  let cleaned = decodeHtml(title);
  cleaned = cleaned.replace(/\(Official Video\)/gi, '');
  cleaned = cleaned.replace(/\(Lyric Video\)/gi, '');
  cleaned = cleaned.replace(/\(Lyrics\)/gi, '');
  cleaned = cleaned.replace(/\[Official Music Video\]/gi, '');
  cleaned = cleaned.replace(/【Official Video】/gi, '');
  cleaned = cleaned.replace(/\| Official Video/gi, '');
  return cleaned.trim();
}
