import test from "node:test";
import assert from "node:assert/strict";
import { renderPlayerSvg } from "../src/svg";

test("renders animated visualizer in README SVG output", () => {
  const svg = renderPlayerSvg({
    title: "Birds of a Feather",
    artist: "Billie Eilish"
  });

  assert.match(svg, /<animate attributeName="height"/);
  assert.match(svg, /<animate attributeName="y"/);
  assert.equal(svg.match(/<animate attributeName="height"/g)?.length, 5);
});

test("renders clean liquid glass filter primitives in README SVG output", () => {
  const svg = renderPlayerSvg({
    title: "Birds of a Feather",
    artist: "Billie Eilish"
  });

  assert.match(svg, /id="liquidGlassDisplacement"/);
  assert.match(svg, /<feTurbulence/);
  assert.match(svg, /<feDisplacementMap/);
  assert.match(svg, /id="glassGlowTop"/);
  assert.match(svg, /id="glassGlowBottom"/);
  assert.match(svg, /filter="url\(#liquidGlassDisplacement\)"/);
  assert.doesNotMatch(svg, /<feSpecularLighting/);
  assert.doesNotMatch(svg, /id="liquidGlassChromatic"/);
});

// XML 1.0 forbids these even when escaped; one of them breaks the whole image.
const XML_FORBIDDEN = /[^\t\n\r\u{20}-\u{D7FF}\u{E000}-\u{FFFD}\u{10000}-\u{10FFFF}]/u;

test("drops characters that XML 1.0 forbids", () => {
  const svg = renderPlayerSvg({ title: "a\u0000b\u0001c\uFFFFd", artist: "x\u001By" });

  assert.doesNotMatch(svg, XML_FORBIDDEN);
  assert.match(svg, /class="title">abcd</);
  assert.match(svg, /class="artist">xy</);
});

test("does not leave half an emoji when truncating", () => {
  const svg = renderPlayerSvg({ title: `${"a".repeat(90)}😀bbbb`, artist: "x" });

  assert.doesNotMatch(svg, XML_FORBIDDEN);
});

test("escapes markup in title and artist", () => {
  const svg = renderPlayerSvg({ title: '"><script>x</script>', artist: "A & B" });

  assert.doesNotMatch(svg, /<script/);
  assert.match(svg, /A &amp; B/);
});

test("draws the built-in cover when the thumbnail could not be embedded", () => {
  const metadata = { title: "x", artist: "y", thumbnail: "", videoId: "dQw4w9WgXcQ" };
  const svg = renderPlayerSvg(metadata);

  assert.doesNotMatch(svg, /href="https?:/);
  assert.match(svg, /fill="#7b5731"/);
});

test("embeds the thumbnail when one is provided", () => {
  const svg = renderPlayerSvg({ title: "x", artist: "y", thumbnail: "data:image/jpeg;base64,AAAA" });

  assert.match(svg, /href="data:image\/jpeg;base64,AAAA"/);
  assert.doesNotMatch(svg, /fill="#7b5731"/);
});

test("paints a dark base under the glass so white text reads on light READMEs", () => {
  const svg = renderPlayerSvg({ title: "x", artist: "y" });
  const base = svg.indexOf('id="cardBase"');

  assert.notEqual(base, -1);
  assert.ok(base < svg.indexOf('filter="url(#liquidGlassDisplacement)"'));
});

test("uses the cover as the glass backdrop without embedding it twice in the backdrop", () => {
  const cover = "data:image/jpeg;base64,AAAA";
  const svg = renderPlayerSvg({ title: "x", artist: "y", thumbnail: cover });

  // Once as the shared backdrop source, once as the album art.
  assert.equal(svg.split(cover).length - 1, 2);
  assert.equal(svg.match(/<use href="#backdropSource"/g)?.length, 2);
});

test("resolves every internal reference and keeps ids unique", () => {
  const svg = renderPlayerSvg({ title: "x", artist: "y" });
  const ids = [...svg.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
  const refs = [...svg.matchAll(/(?:url\(#|href="#)([^)"]+)/g)].map((match) => match[1]);

  assert.equal(new Set(ids).size, ids.length);
  for (const ref of refs) assert.ok(ids.includes(ref), `missing #${ref}`);
});

test("stops the drifting light for reduced motion", () => {
  const svg = renderPlayerSvg({ title: "x", artist: "y" });

  assert.match(svg, /prefers-reduced-motion: reduce\) \{ \.sheen \{ animation: none/);
});

const shownArtist = (artist: string) => renderPlayerSvg({ title: "x", artist }).match(/class="artist">([^<]*)/)![1];

test("shortens a wide artist name so it stays on the card", () => {
  assert.match(shownArtist("가".repeat(28)), /^가{12,16}\.\.\.$/);
  assert.equal(shownArtist("Billie Eilish"), "Billie Eilish");
});

test("keeps truncated text within the stated limit", () => {
  const title = renderPlayerSvg({ title: "a".repeat(120), artist: "x" }).match(/class="title">([^<]*)/)![1];

  assert.equal(title.length, 92);
  assert.ok(shownArtist("i".repeat(60)).length <= 28);
});

test("scrolls titles that are wider than the title area", () => {
  assert.match(renderPlayerSvg({ title: "O".repeat(21), artist: "x" }), /<animateTransform/);
  assert.match(renderPlayerSvg({ title: "Never Gonna Give You Up", artist: "x" }), /<animateTransform/);
  assert.doesNotMatch(renderPlayerSvg({ title: "Birds of a Feather", artist: "x" }), /<animateTransform/);
});

test("falls back to the default text when nothing printable is left", () => {
  assert.match(renderPlayerSvg({ title: "\u0000\u0001", artist: "x" }), /class="title">Birds of a Feather</);
});

test("never cuts a flag emoji in half", () => {
  const artist = shownArtist(`${"W".repeat(13)}🇰🇷${"W".repeat(9)}`);
  assert.doesNotMatch(artist.replaceAll("🇰🇷", ""), /[\u{1F1E6}-\u{1F1FF}]/u);
});

test("bounds text built from stacked combining marks", () => {
  const artist = shownArtist(`a${"\u0301".repeat(5000)}`);
  assert.ok(artist.length <= 240);
});

test("draws the controls bare, without glass shapes behind them", () => {
  const svg = renderPlayerSvg({ title: "x", artist: "y" });

  assert.doesNotMatch(svg, /class="lens"/);
  assert.equal(svg.match(/filter="url\(#iconShadow\)"/g)?.length, 5);
});
