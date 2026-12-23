/** Page text beyond this is not searched for metadata. */
export const MAX_PREVIEW_HTML_CHARACTERS = 5 * 1024 * 1024;
/** Longest raw value kept. Well above what a stored title, description or image address may hold. */
const MAX_VALUE_CHARACTERS = 16_384;
/** Enough to tell the names we want from longer ones. */
const MAX_NAME_CHARACTERS = 16;
/** Far more than real pages use; past these the rest of the tag, or of the page, is not searched. */
const MAX_META_ATTRIBUTES = 64;
const MAX_META_TAGS = 10_000;
const MAX_TITLE_TAGS = 1_000;

const PROPERTIES = new Set([
  "og:title", "twitter:title", "og:description", "twitter:description", "description", "og:image", "twitter:image",
]);

export type PageMetadata = { properties: Map<string, string>; title: string };

function decodeHtmlEntities(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function cleanValue(raw: string): string {
  return decodeHtmlEntities(raw.slice(0, MAX_VALUE_CHARACTERS).trim());
}

const SPACE = "\\t\\n\\f\\r ";
const ATTRIBUTE_START = new RegExp(`[^${SPACE}/]`, "g");
const NAME_END = new RegExp(`[${SPACE}/>=]`, "g");
const NOT_SPACE = new RegExp(`[^${SPACE}]`, "g");
const UNQUOTED_END = new RegExp(`[${SPACE}>]`, "g");

/** Index of the next single character the pattern matches, or the text's length. */
function find(pattern: RegExp, html: string, from: number): number {
  pattern.lastIndex = from;
  return pattern.test(html) ? pattern.lastIndex - 1 : html.length;
}

type Quote = '"' | "'";
type LastQuotes = Record<Quote, number>;

function isQuote(character: string | undefined): character is Quote {
  return character === '"' || character === "'";
}

/** Whether a quoted value runs past its tag into another <meta>. Its closing quote then belongs to something else. */
function runsIntoNextTag(value: string): boolean {
  const tagEnd = value.indexOf(">");
  return tagEnd !== -1 && /<meta[\s/]/i.test(value.slice(tagEnd));
}

/** Read the attribute that starts at `start`. `end` is where the search goes on. */
function readAttribute(html: string, start: number, lastQuotes: LastQuotes): { name: string; value?: string; end: number } {
  const nameEnd = find(NAME_END, html, start + 1);
  const name = html.slice(start, Math.min(nameEnd, start + MAX_NAME_CHARACTERS)).toLowerCase();
  const equals = find(NOT_SPACE, html, nameEnd);
  if (html[equals] !== "=") return { name, end: nameEnd };

  const at = find(NOT_SPACE, html, equals + 1);
  const quote = html[at];
  if (isQuote(quote) && at < lastQuotes[quote]) {
    const close = html.indexOf(quote, at + 1);
    const value = html.slice(at + 1, close);
    if (!runsIntoNextTag(value)) return { name, value: value.slice(0, MAX_VALUE_CHARACTERS), end: close + 1 };
  }
  const end = find(UNQUOTED_END, html, at);
  // A quote that is never closed starts no value. Skipping it keeps the rest of the page readable.
  return isQuote(quote) ? { name, end } : { name, value: html.slice(at, Math.min(end, at + MAX_VALUE_CHARACTERS)), end };
}

/** Read the attributes of the <meta> tag whose name ends at `from`. `end` is the tag's `>`, or the end of the page. */
function readMetaTag(html: string, from: number, lastQuotes: LastQuotes) {
  const values: { property?: string; name?: string; content?: string } = {};
  let at = find(ATTRIBUTE_START, html, from);
  for (let count = 0; at < html.length && html[at] !== ">"; count += 1) {
    if (count === MAX_META_ATTRIBUTES) return { values, end: find(/>/g, html, at) };
    const { name, value, end } = readAttribute(html, at, lastQuotes);
    if (name === "property" || name === "name" || name === "content") values[name] ??= value;
    at = find(ATTRIBUTE_START, html, end);
  }
  return { values, end: at };
}

/**
 * Collect the wanted <meta> values, first non-empty one per property. The search only moves forward: a tag is read
 * once to its end and the next tag is looked for from there, whether or not the tag was closed.
 */
function readMetaProperties(html: string): Map<string, string> {
  const found = new Map<string, string>();
  const lastQuotes = { '"': html.lastIndexOf('"'), "'": html.lastIndexOf("'") };
  const tagStart = /<meta(?=[\s/])/gi;

  for (let tags = 0; tags < MAX_META_TAGS && found.size < PROPERTIES.size && tagStart.test(html); tags += 1) {
    const { values, end } = readMetaTag(html, tagStart.lastIndex, lastQuotes);
    tagStart.lastIndex = end;
    const value = cleanValue(values.content ?? "");
    if (!value) continue;
    for (const key of [values.property?.toLowerCase(), values.name?.toLowerCase()]) {
      if (key !== undefined && PROPERTIES.has(key) && !found.has(key)) found.set(key, value);
    }
  }
  return found;
}

/** Text of the first <title> that holds only text. */
function readTitle(html: string): string {
  const tagStart = /<title(?=[\s/>])/gi;
  for (let tags = 0; tags < MAX_TITLE_TAGS && tagStart.test(html); tags += 1) {
    const open = html.indexOf(">", tagStart.lastIndex);
    if (open === -1) return "";
    const close = html.indexOf("<", open);
    if (close === -1) return "";
    if (html.slice(close, close + 8).toLowerCase() === "</title>") return cleanValue(html.slice(open + 1, close));
    tagStart.lastIndex = close;
  }
  return "";
}

export function readPageMetadata(page: string): PageMetadata {
  const html = page.slice(0, MAX_PREVIEW_HTML_CHARACTERS);
  return { properties: readMetaProperties(html), title: readTitle(html) };
}
