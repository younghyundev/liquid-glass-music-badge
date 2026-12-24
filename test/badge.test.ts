import test from "node:test";
import assert from "node:assert/strict";
import { CACHE_COMPLETE, CACHE_INCOMPLETE, createBadge } from "../src/badge";
import { badgePath } from "../src/badge-url";
import { SHOWCASE_TRACKS, buildPlayerSvgUrl } from "../src/showcase-tracks";

const ID = "dQw4w9WgXcQ";
const oembed = () => Response.json({ title: "Real Title", author_name: "Real Artist" });
const cover = () => new Response(new Uint8Array([1, 2, 3]), { headers: { "content-type": "image/jpeg" } });
const status = (code: number) => () => new Response("", { status: code });
const offline = () => {
  throw new TypeError("fetch failed");
};

function fakeYouTube(onOembed: () => Response, onCover: () => Response) {
  const calls: string[] = [];
  const fetchImpl = (async (input: string | URL | Request) => {
    calls.push(String(input));
    return String(input).includes("/oembed") ? onOembed() : onCover();
  }) as typeof fetch;
  return { calls, fetchImpl };
}

const badge = (onOembed: () => Response, onCover: () => Response, extra = {}) =>
  createBadge(new URLSearchParams({ url: ID, ...extra }), fakeYouTube(onOembed, onCover).fetchImpl);

test("caches a complete badge for the normal time", async () => {
  const { svg, cacheControl } = await badge(oembed, cover);

  assert.match(svg, /Real Title/);
  assert.match(svg, /data:image\/jpeg;base64,AQID/);
  assert.equal(cacheControl, CACHE_COMPLETE);
});

test("caches a fallback badge only briefly while YouTube is failing", async () => {
  for (const failure of [offline, status(500), status(429)]) {
    const noMetadata = await badge(failure, cover);
    assert.match(noMetadata.svg, /YouTube Track/);
    assert.equal(noMetadata.cacheControl, CACHE_INCOMPLETE);
    assert.equal((await badge(oembed, failure)).cacheControl, CACHE_INCOMPLETE);
  }
});

test("caches a badge only briefly when YouTube answers without a title or artist", async () => {
  for (const body of [{}, { title: "Real Title" }, { author_name: "Real Artist" }]) {
    assert.equal((await badge(() => Response.json(body), cover)).cacheControl, CACHE_INCOMPLETE);
  }
});

test("keeps the normal cache time when the video is missing or the link is invalid", async () => {
  assert.equal((await badge(status(404), status(404))).cacheControl, CACHE_COMPLETE);
  assert.equal((await badge(status(401), cover)).cacheControl, CACHE_COMPLETE);
  assert.equal((await badge(offline, offline, { url: "nope" })).cacheControl, CACHE_COMPLETE);
});

test("requests the metadata and the cover at the same time", async () => {
  const calls: string[] = [];
  const release: Array<() => void> = [];
  const pending = createBadge(new URLSearchParams({ url: ID }), (async (input: string) => {
    calls.push(input);
    await new Promise<void>((resolve) => release.push(resolve));
    return input.includes("/oembed") ? oembed() : cover();
  }) as typeof fetch);

  await new Promise((resolve) => setImmediate(resolve));
  const startedTogether = calls.length;
  while (release.length) {
    release.shift()!();
    await new Promise((resolve) => setImmediate(resolve));
  }
  await pending;
  assert.equal(startedTogether, 2);
});

test("skips the metadata lookup when title and artist are both given", async () => {
  const { calls, fetchImpl } = fakeYouTube(offline, cover);
  const params = new URLSearchParams({ url: ID, title: "Mine", artist: "Me" });
  const { svg, cacheControl } = await createBadge(params, fetchImpl);

  assert.equal(calls.length, 1);
  assert.match(svg, /Mine/);
  assert.equal(cacheControl, CACHE_COMPLETE);
});

test("builds a badge path only for YouTube videos", () => {
  const link = encodeURIComponent(`https://youtu.be/${ID}`);
  assert.equal(badgePath({ url: ` ${ID} `, title: "", artist: " " }), `/player.svg?url=${link}`);
  assert.equal(badgePath({ url: ID, title: "A & B", artist: "C" }), `/player.svg?url=${link}&title=A+%26+B&artist=C`);
  assert.equal(badgePath({ url: "https://example.com/watch", title: "", artist: "" }), null);
  assert.equal(badgePath({ url: "", title: "", artist: "" }), null);
});

test("gives every form of a link the same badge path, so caches can share it", () => {
  const paths = [`https://youtu.be/${ID}?si=abc`, `https://www.youtube.com/watch?v=${ID}&t=42`, `https://music.youtube.com/watch?v=${ID}`, ID].map(
    (url) => badgePath({ url, title: "", artist: "" })
  );
  assert.equal(new Set(paths).size, 1);
});

test("showcases tracks through the same badge paths as the generator", () => {
  for (const track of SHOWCASE_TRACKS) assert.equal(buildPlayerSvgUrl(track), badgePath(track));
});
