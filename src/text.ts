// Everything outside the XML 1.0 Char production, including lone surrogates.
// These are illegal even when escaped, so one of them breaks the whole SVG.
const XML_FORBIDDEN_CHARS = /[^\t\n\r\u{20}-\u{D7FF}\u{E000}-\u{FFFD}\u{10000}-\u{10FFFF}]/gu;

export function stripXmlForbiddenChars(value: string): string {
  return value.replace(XML_FORBIDDEN_CHARS, "");
}

export function xmlText(value: string): string {
  return stripXmlForbiddenChars(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export function xmlAttr(value: string): string {
  return xmlText(value).replaceAll('"', "&quot;");
}
