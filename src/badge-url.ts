import { parseYouTubeVideoId } from "./youtube";

export type BadgeFields = { url: string; title: string; artist: string };

/** The badge path for these fields, or null when the link is not a YouTube video. */
export function badgePath({ url, title, artist }: BadgeFields): string | null {
  const id = parseYouTubeVideoId(url);
  if (!id) return null;

  // One spelling per video, whatever link was pasted, so caches can share the badge.
  const params = new URLSearchParams({ url: `https://youtu.be/${id}` });
  if (title.trim()) params.set("title", title.trim());
  if (artist.trim()) params.set("artist", artist.trim());
  return `/player.svg?${params}`;
}
