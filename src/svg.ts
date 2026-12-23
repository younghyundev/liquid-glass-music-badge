import { CONTROL_ICON_DATA_URIS } from "./control-icons";
import { INTER_LATIN_WOFF2_DATA_URI } from "./embedded-fonts";
import { PLAYER_DEFAULTS, PLAYER_STYLE, type ControlBox, type ControlName } from "./player-style";
import { GLASS_CSS, renderCardGlass, renderGlassDefs } from "./svg-glass";
import { stripXmlForbiddenChars, xmlAttr, xmlText } from "./text";

type PlayerSvgMetadata = {
  title?: string | null;
  artist?: string | null;
  /** Data URI only: an SVG shown through <img> cannot load external images. */
  thumbnail?: string | null;
};

type SvgText = {
  title: string;
  artist: string;
};

export function renderPlayerSvg(metadata: PlayerSvgMetadata): string {
  const cover = metadata.thumbnail || "";
  const text = {
    title: truncate(clean(metadata.title) || PLAYER_DEFAULTS.title, 92),
    artist: fitArtist(clean(metadata.artist) || PLAYER_DEFAULTS.artist)
  };
  const { card } = PLAYER_STYLE;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${card.width}" height="${card.height}" viewBox="0 0 ${card.width} ${card.height}" role="img" aria-label="${xmlAttr(text.title)} by ${xmlAttr(text.artist)}">
  ${renderDefs(cover)}

  <g clip-path="url(#cardClip)">
      ${renderCardGlass()}
      ${renderArtwork(cover)}
      ${renderMetadata(text)}
      ${renderProgress()}
      ${renderControls()}
  </g>
</svg>`;
}

function renderDefs(cover: string): string {
  const { card, colors, art, typography } = PLAYER_STYLE;

  return `<defs>
    ${renderGlassDefs(cover)}
    <linearGradient id="progressFill" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${colors.progressFillStart}" stop-opacity="0.96"/>
      <stop offset="100%" stop-color="${colors.progressFillEnd}" stop-opacity="0.94"/>
    </linearGradient>
    <filter id="iconShadow" x="-30%" y="-30%" width="160%" height="160%">
      <feDropShadow dx="0" dy="8" stdDeviation="6" flood-color="#000000" flood-opacity="0.18"/>
    </filter>
    <clipPath id="cardClip">
      <rect x="0" y="0" width="${card.width}" height="${card.height}" rx="${card.radius}"/>
    </clipPath>
    <clipPath id="coverClip">
      <rect x="${art.x}" y="${art.y}" width="${art.size}" height="${art.size}" rx="${art.radius}"/>
    </clipPath>
    <clipPath id="titleClip">
      <rect x="${typography.title.clipX}" y="${typography.title.clipY}" width="${typography.title.clipWidth}" height="${typography.title.clipHeight}"/>
    </clipPath>
    <style>
      @font-face { font-family: "Inter"; font-style: normal; font-weight: 100 900; font-display: block; src: url("${INTER_LATIN_WOFF2_DATA_URI}") format("woff2"); }
      .title { font: ${typography.title.weight} ${typography.title.size}px ${typography.fontStack}; fill: ${colors.text}; letter-spacing: 0; }
      .artist { font: ${typography.artist.weight} ${typography.artist.size}px ${typography.fontStack}; fill: ${colors.muted}; letter-spacing: 0; }
      .time { font: ${typography.time.weight} ${typography.time.size}px ${typography.fontStack}; fill: ${colors.text}; letter-spacing: 0; }
      ${GLASS_CSS}
      ${MOTION_CSS}
    </style>
  </defs>`;
}

function renderArtwork(cover: string): string {
  const { art } = PLAYER_STYLE;

  if (!cover) {
    return `<g clip-path="url(#coverClip)">
        ${renderFallbackCover()}
        <rect x="${art.x}" y="${art.y}" width="${art.size}" height="${art.size}" fill="#ffffff" opacity=".05"/>
      </g>`;
  }

  // YouTube's hqdefault.jpg is 480x360 (4:3). For 16:9 videos it places the
  // actual frame at y=45..315 with 45px black letterboxes top and bottom.
  // Scale the image so the 480x270 video band fills the square album slot and
  // the letterboxes fall outside the clip path.
  const SOURCE_W = 480;
  const SOURCE_H = 360;
  const LETTERBOX_TOP = 45;
  const VIDEO_HEIGHT = 270;
  const scale = art.size / VIDEO_HEIGHT;
  const renderedW = SOURCE_W * scale;
  const renderedH = SOURCE_H * scale;
  const imageX = art.x - (renderedW - art.size) / 2;
  const imageY = art.y - LETTERBOX_TOP * scale;

  return `<g clip-path="url(#coverClip)">
        <image href="${xmlAttr(cover)}" x="${imageX.toFixed(2)}" y="${imageY.toFixed(2)}" width="${renderedW.toFixed(2)}" height="${renderedH.toFixed(2)}" preserveAspectRatio="none"/>
        <rect x="${art.x}" y="${art.y}" width="${art.size}" height="${art.size}" fill="#ffffff" opacity=".05"/>
      </g>`;
}

function renderMetadata(text: SvgText): string {
  const { typography } = PLAYER_STYLE;

  return `${renderTitle(text.title)}
      ${renderVisualizer()}
      <text x="${typography.artist.x}" y="${typography.artist.y}" class="artist">${xmlText(text.artist)}</text>`;
}

// SMIL ignores media queries, so everything that moves is drawn twice and
// viewers who prefer reduced motion get the still copy instead.
const MOTION_CSS = `.still { display: none; }
      @media (prefers-reduced-motion: reduce) { .moving { display: none; } .still { display: inline; } }`;

function withStillCopy(moving: string, still: string): string {
  return `<g class="moving">${moving}</g><g class="still">${still}</g>`;
}

function renderVisualizer(): string {
  const { visualizer } = PLAYER_STYLE;
  const bars = visualizer.heights.map((height, index) => {
    const x = visualizer.x + index * (visualizer.barWidth + visualizer.gap);
    const y = visualizer.y + (visualizer.height - height) / 2;
    const centerY = visualizer.y + visualizer.height / 2;
    const minHeight = Math.max(6, Math.round(height * 0.38));
    const minY = centerY - minHeight / 2;
    const duration = visualizer.durations[index];
    const delay = visualizer.delays[index];

    const bar = `<rect x="${x}" y="${y}" width="${visualizer.barWidth}" height="${height}" rx="${visualizer.radius}" fill="#ffffff" opacity=".92"`;
    const moving = `${bar}>
        <animate attributeName="height" values="${minHeight};${height};${Math.max(8, height * 0.72)};${height};${minHeight}" dur="${duration}s" begin="${delay}s" repeatCount="indefinite"/>
        <animate attributeName="y" values="${minY};${y};${centerY - Math.max(8, height * 0.72) / 2};${y};${minY}" dur="${duration}s" begin="${delay}s" repeatCount="indefinite"/>
      </rect>`;
    return { moving, still: `${bar}/>` };
  });

  const moving = bars.map((bar) => bar.moving).join("");
  const still = bars.map((bar) => bar.still).join("");
  return `<g aria-hidden="true">${withStillCopy(moving, still)}</g>`;
}

function renderProgress(): string {
  const { progress } = PLAYER_STYLE;

  return `<text x="${progress.currentTimeX}" y="${progress.timeY}" class="time">${PLAYER_DEFAULTS.currentTime}</text>
      <rect x="${progress.x}" y="${progress.y}" width="${progress.width}" height="${progress.height}" rx="${progress.radius}" fill="#ffffff" opacity=".22"/>
      <rect x="${progress.x}" y="${progress.y}" width="${progress.fillWidth}" height="${progress.height}" rx="${progress.radius}" fill="url(#progressFill)"/>
      <text x="${progress.remainingTimeX}" y="${progress.timeY}" class="time">${PLAYER_DEFAULTS.remainingTime}</text>`;
}

function renderControls(): string {
  const { controls } = PLAYER_STYLE;

  return `<g opacity=".98">
        ${renderControlIcon("shuffle", controls.shuffle)}
        ${renderControlIcon("previous", controls.previous)}
        ${renderControlIcon("pause", controls.pause)}
        ${renderControlIcon("next", controls.next)}
        ${renderControlIcon("repeat", controls.repeat)}
      </g>`;
}

function renderControlIcon(name: ControlName, box: ControlBox): string {
  const href = CONTROL_ICON_DATA_URIS[name];

  return `<image href="${href}" x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}" preserveAspectRatio="xMidYMid meet" filter="url(#iconShadow)" aria-hidden="true"/>`;
}

function renderTitle(title: string): string {
  const { x, y, clipWidth } = PLAYER_STYLE.typography.title;
  const estimatedWidth = estimateTitleWidth(title);

  if (estimatedWidth <= clipWidth) {
    return `<g clip-path="url(#titleClip)"><text x="${x}" y="${y}" class="title">${xmlText(title)}</text></g>`;
  }

  // iOS-style infinite one-direction marquee: two copies separated by a gap.
  // When the first copy scrolls fully off-screen left, the second copy lands
  // exactly where the first one started, so the reset to 0 is invisible.
  const PX_PER_SECOND = 38;
  const GAP = 80;
  const loopDistance = estimatedWidth + GAP;
  const duration = (loopDistance / PX_PER_SECOND).toFixed(2);
  const secondCopyX = x + loopDistance;
  const escaped = xmlText(title);

  const moving = `<g>
          <text x="${x}" y="${y}" class="title">${escaped}</text>
          <text x="${secondCopyX}" y="${y}" class="title">${escaped}</text>
          <animateTransform attributeName="transform" type="translate" from="0 0" to="-${loopDistance} 0" dur="${duration}s" begin="1.5s" repeatCount="indefinite"/>
        </g>`;
  const still = `<text x="${x}" y="${y}" class="title">${xmlText(shorten(title, clipWidth))}</text>`;
  return `<g clip-path="url(#titleClip)">${withStillCopy(moving, still)}</g>`;
}

// Upper bounds for Inter at the title size. Guessing high only starts the
// marquee early; guessing low cuts the end of the title off for good.
function estimateTitleWidth(value: string): number {
  return graphemes(value).reduce((width, char) => width + estimateCharWidth(char), 0);
}

function estimateCharWidth(char: string): number {
  if (char.length > 1) return 60;
  if (char.charCodeAt(0) > 126) return 48;
  if (/[ilI.,'|!:;\s]/.test(char)) return 17;
  if (/[mwMW@%]/.test(char)) return 47;
  if (/[A-Z&#+=<>~]/.test(char)) return 36;
  return 30;
}

function fitArtist(value: string): string {
  const { title, artist } = PLAYER_STYLE.typography;
  const scale = artist.size / title.size;
  return shorten(truncate(value, 28), artist.maxWidth / scale);
}

/** Cuts text to a width measured at the title size. */
function shorten(value: string, maxWidth: number): string {
  if (estimateTitleWidth(value) <= maxWidth) return value;

  const chars = graphemes(value.replace(/\.\.\.$/, ""));
  while (chars.length > 1 && estimateTitleWidth(`${chars.join("")}...`) > maxWidth) chars.pop();
  return `${chars.join("").trimEnd()}...`;
}

function renderFallbackCover(): string {
  const { art } = PLAYER_STYLE;

  return `
        <rect x="${art.x}" y="${art.y}" width="${art.size}" height="${art.size}" fill="#7b5731"/>
        <circle cx="142" cy="83" r="42" fill="#f6dfb6" opacity=".88"/>
        <path d="M78 216c12-58 36-92 73-101 30-7 49 26 42 101Z" fill="#ead0a7" opacity=".9"/>
        <path d="M42 56h164v168H42z" fill="#20170f" opacity=".18"/>`;
}

const MAX_INPUT_LENGTH = 240;
const segmenter = new Intl.Segmenter();

/** User-visible characters, so flags and joined emoji are never cut apart. */
function graphemes(value: string): string[] {
  return [...segmenter.segment(value)].map(({ segment }) => segment);
}

function clean(value?: string | null): string {
  // Bounded in code units too: one grapheme can carry thousands of combining marks.
  return stripXmlForbiddenChars((value ?? "").slice(0, MAX_INPUT_LENGTH)).trim();
}

function truncate(value: string, max: number): string {
  const chars = graphemes(value);
  return chars.length > max ? `${chars.slice(0, max - 3).join("").trimEnd()}...` : value;
}
