import { PLAYER_STYLE } from "./player-style";
import { xmlAttr } from "./text";

// An SVG shown through <img> cannot see the page behind it, so the card brings
// its own backdrop: the cover art, blurred. The glass then has something to
// refract, and the badge looks the same on light and dark READMEs.

type GlassShape = { x: number; y: number; width: number; height: number; radius: number };

export function renderGlassDefs(cover: string): string {
  const { card, svgGlass } = PLAYER_STYLE;
  const { rimWidth } = svgGlass;
  const wide = `x="-80" y="-80" width="${card.width + 160}" height="${card.height + 160}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"`;

  return `<g id="backdropSource">${renderBackdropSource(cover)}</g>
    <filter id="backdropBlur" ${wide}>
      <feGaussianBlur stdDeviation="${svgGlass.backdropBlur}"/>
      <feColorMatrix type="saturate" values="${svgGlass.backdropSaturation}"/>
    </filter>
    <filter id="liquidGlassDisplacement" ${wide}>
      <feGaussianBlur in="SourceGraphic" stdDeviation="${svgGlass.rimBlur}" result="softBackdrop"/>
      <feTurbulence type="fractalNoise" baseFrequency="${svgGlass.turbulenceBaseFrequency}" numOctaves="${svgGlass.turbulenceOctaves}" seed="${svgGlass.turbulenceSeed}" result="liquidNoise"/>
      <feDisplacementMap in="softBackdrop" in2="liquidNoise" scale="${svgGlass.displacementScale}" xChannelSelector="R" yChannelSelector="G"/>
      <feColorMatrix type="saturate" values="${svgGlass.rimSaturation}"/>
    </filter>
    <filter id="rimSoften" ${wide}><feGaussianBlur stdDeviation="${rimWidth / 8}"/></filter>
    <mask id="rimMask" maskUnits="userSpaceOnUse" x="0" y="0" width="${card.width}" height="${card.height}">
      <rect width="${card.width}" height="${card.height}" rx="${card.radius}" fill="none" stroke="#ffffff" stroke-width="${rimWidth}" filter="url(#rimSoften)"/>
    </mask>
    <linearGradient id="edgeLight" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.85"/>
      <stop offset="28%" stop-color="#ffffff" stop-opacity="0.2"/>
      <stop offset="62%" stop-color="#ffffff" stop-opacity="0.08"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0.6"/>
    </linearGradient>
    <linearGradient id="lensFill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.2"/>
      <stop offset="45%" stop-color="#ffffff" stop-opacity="0.07"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0.13"/>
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

/** Drifting light, switched off for viewers who prefer reduced motion. */
export const GLASS_CSS = `.sheen { animation: sheen 12s ease-in-out infinite alternate; }
      @keyframes sheen { from { transform: translateX(-120px); } to { transform: translateX(620px); } }
      @media (prefers-reduced-motion: reduce) { .sheen { animation: none; } }`;

export function renderCardGlass(): string {
  const { card, colors, svgGlass } = PLAYER_STYLE;
  const full = `width="${card.width}" height="${card.height}"`;

  return `<rect id="cardBase" ${full} fill="${colors.cardBase}"/>
      <use href="#backdropSource" filter="url(#backdropBlur)"/>
      <rect ${full} fill="${colors.cardBase}" opacity="${svgGlass.scrimOpacity}"/>
      <g mask="url(#rimMask)">
        <g filter="url(#liquidGlassDisplacement)">
          <use href="#backdropSource" transform="translate(${card.width} ${card.height}) scale(-1)"/>
        </g>
        <rect ${full} fill="${colors.cardBase}" opacity="${svgGlass.rimScrimOpacity}"/>
      </g>
      <rect ${full} fill="url(#glassGlowTop)"/>
      <rect ${full} fill="url(#glassGlowBottom)"/>
      <g transform="skewX(-22)"><rect class="sheen" x="120" y="0" width="220" height="${card.height}" fill="url(#sheen)"/></g>
      <rect x="1" y="1" width="${card.width - 2}" height="${card.height - 2}" rx="${card.radius - 1}" fill="none" stroke="url(#edgeLight)" stroke-width="2"/>`;
}

/** A raised piece of glass: lit top edge, clear middle, light pooling below. */
export function renderLens({ x, y, width, height, radius }: GlassShape): string {
  const box = `x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}"`;

  return `<g class="lens">
        <rect ${box} fill="url(#lensFill)"/>
        <rect ${box} fill="none" stroke="url(#edgeLight)" stroke-width="1.5"/>
      </g>`;
}

function renderBackdropSource(cover: string): string {
  const { card } = PLAYER_STYLE;

  if (cover) {
    // Wider than the card so the blur never pulls in transparent edges. The 4:3
    // thumbnail keeps its ratio; its letterbox bars land outside the card.
    const width = card.width + 160;
    const height = width * 0.75;
    return `<image href="${xmlAttr(cover)}" x="-80" y="${(card.height - height) / 2}" width="${width}" height="${height}" preserveAspectRatio="none"/>`;
  }

  return `<rect x="-80" y="-80" width="${card.width + 160}" height="${card.height + 160}" fill="#3a2a4d"/>
      <circle cx="120" cy="80" r="260" fill="#c08a52"/>
      <circle cx="820" cy="60" r="240" fill="#6d5bd0"/>
      <circle cx="620" cy="440" r="240" fill="#2f7f9e"/>`;
}
