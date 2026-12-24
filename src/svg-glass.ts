import { PLAYER_STYLE } from "./player-style";
import { xmlAttr } from "./text";

// YouTube's hqdefault.jpg is 480x360.
export const COVER_SOURCE = { width: 480, height: 360 };

// An SVG shown through <img> cannot see the page behind it, so the card brings
// its own backdrop: the cover art, blurred. The glass then has something to
// show through, and the badge looks the same on light and dark READMEs.

export function renderGlassDefs(cover: string): string {
  const { card, svgGlass } = PLAYER_STYLE;
  const wide = `x="-80" y="-80" width="${card.width + 160}" height="${card.height + 160}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"`;

  return `${renderCoverSource(cover)}<g id="backdropSource">${renderBackdropSource(cover)}</g>
    <filter id="backdropBlur" ${wide}>
      <feGaussianBlur stdDeviation="${svgGlass.backdropBlur}"/>
      <feColorMatrix type="saturate" values="${svgGlass.backdropSaturation}"/>
    </filter>
    <linearGradient id="edgeLight" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.42"/>
      <stop offset="28%" stop-color="#ffffff" stop-opacity="0.16"/>
      <stop offset="62%" stop-color="#ffffff" stop-opacity="0.1"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0.3"/>
    </linearGradient>
    <linearGradient id="sheen" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
      <stop offset="50%" stop-color="#ffffff" stop-opacity="0.13"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="glassGlowTop" cx="16%" cy="0%" r="70%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glassGlowBottom" cx="90%" cy="100%" r="60%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.1"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>`;
}

/**
 * Drifting light, switched off for viewers who prefer reduced motion. Safari can
 * paint the card before its embedded font and images are ready, and only a
 * repaint fills them in. The light does that as it moves; without it, a change
 * too faint to see repaints the whole card for the first few seconds.
 */
export const GLASS_CSS = `.sheen { animation: sheen 12s ease-in-out infinite alternate; }
      @keyframes sheen { from { transform: translateX(-120px); } to { transform: translateX(620px); } }
      @media (prefers-reduced-motion: reduce) { .sheen { animation: none; } .settle { animation: settle 4s linear; } }
      @keyframes settle { from { opacity: 0.96; } to { opacity: 1; } }`;

export function renderCardGlass(): string {
  const { card, colors, svgGlass } = PLAYER_STYLE;
  const full = `width="${card.width}" height="${card.height}"`;

  return `<rect id="cardBase" ${full} fill="${colors.cardBase}"/>
      <use href="#backdropSource" filter="url(#backdropBlur)"/>
      <rect ${full} fill="${colors.cardBase}" opacity="${svgGlass.scrimOpacity}"/>
      <rect class="settle" ${full} fill="url(#glassGlowTop)"/>
      <rect ${full} fill="url(#glassGlowBottom)"/>
      <g transform="skewX(-22)"><rect class="sheen" x="120" y="0" width="220" height="${card.height}" fill="url(#sheen)"/></g>
      <rect x="0.75" y="0.75" width="${card.width - 1.5}" height="${card.height - 1.5}" rx="${card.radius - 0.75}" fill="none" stroke="url(#edgeLight)" stroke-width="1.5"/>`;
}

/** The cover is most of the file, so it is embedded once and drawn by reference. */
function renderCoverSource(cover: string): string {
  if (!cover) return "";
  return `<image id="cover" href="${xmlAttr(cover)}" width="${COVER_SOURCE.width}" height="${COVER_SOURCE.height}" preserveAspectRatio="none"/>
    `;
}

function renderBackdropSource(cover: string): string {
  const { card } = PLAYER_STYLE;

  if (cover) {
    // Wider than the card so the blur never pulls in transparent edges. The 4:3
    // thumbnail keeps its ratio; its letterbox bars land outside the card.
    const width = card.width + 160;
    const scale = width / COVER_SOURCE.width;
    const y = (card.height - COVER_SOURCE.height * scale) / 2;
    return `<use href="#cover" transform="translate(-80 ${y}) scale(${scale})"/>`;
  }

  return `<rect x="-80" y="-80" width="${card.width + 160}" height="${card.height + 160}" fill="#3a2a4d"/>
      <circle cx="120" cy="80" r="260" fill="#c08a52"/>
      <circle cx="820" cy="60" r="240" fill="#6d5bd0"/>
      <circle cx="620" cy="440" r="240" fill="#2f7f9e"/>`;
}
