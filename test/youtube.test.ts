import test from "node:test";
import assert from "node:assert/strict";
import { metadataFromQuery, parseYouTubeVideoId, normalizeYouTubeUrl, thumbnailUrl } from "../src/youtube";

test("parses common YouTube URL formats", () => {
  assert.equal(parseYouTubeVideoId("https://www.youtube.com/watch?v=dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(parseYouTubeVideoId("https://youtu.be/dQw4w9WgXcQ?si=abc"), "dQw4w9WgXcQ");
  assert.equal(parseYouTubeVideoId("https://www.youtube.com/embed/dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(parseYouTubeVideoId("https://www.youtube.com/shorts/dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(parseYouTubeVideoId("dQw4w9WgXcQ"), "dQw4w9WgXcQ");
});

test("normalizes and builds thumbnail URLs", () => {
  assert.equal(normalizeYouTubeUrl("https://youtu.be/dQw4w9WgXcQ"), "https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  assert.equal(thumbnailUrl("dQw4w9WgXcQ"), "https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg");
});

test("rejects invalid IDs", () => {
  assert.equal(parseYouTubeVideoId("https://example.com/watch?v=dQw4w9WgXcQ"), null);
  assert.equal(parseYouTubeVideoId("too-short"), null);
});

test("strips control characters from query overrides", () => {
  const query = metadataFromQuery(new URLSearchParams("title=a%01b&artist=%00"));

  assert.equal(query.title, "ab");
  assert.equal(query.artist, "");
});

test("does not leave half an emoji at the length limit", () => {
  const params = new URLSearchParams({ title: `${"a".repeat(119)}😀` });

  assert.equal(metadataFromQuery(params).title, "a".repeat(119));
});
