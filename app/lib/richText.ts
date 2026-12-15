import sanitizeHtml from "sanitize-html";

const HTML_TAG_REGEX = /<[a-z][\s\S]*>/i;

// Keep this limited to formatting supported by the editor and existing notes.
// In particular, no styles, event handlers, images, SVG, or embedded content.
export const RICH_TEXT_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    "p",
    "br",
    "h3",
    "strong",
    "b",
    "em",
    "i",
    "u",
    "s",
    "ul",
    "ol",
    "li",
    "blockquote",
    "a",
  ],
  allowedAttributes: { a: ["href"] },
  allowedSchemes: ["http", "https", "mailto"],
  allowProtocolRelative: false,
};

export function isHtmlContent(content: string): boolean {
  return HTML_TAG_REGEX.test(content);
}

export function sanitizeRichText(content: string): string {
  return sanitizeHtml(content, RICH_TEXT_OPTIONS);
}
