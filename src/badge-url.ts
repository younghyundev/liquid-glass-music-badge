import { parseYouTubeVideoId } from "./youtube";

export type BadgeFields = { url: string; title: string; artist: string };

/** The badge path for these fields, or null when the link is not a YouTube video. */
export function badgePath({ url, title, artist }: BadgeFields): string | null {
  if (!parseYouTubeVideoId(url)) return null;

  const params = new URLSearchParams({ url: url.trim() });
  if (title.trim()) params.set("title", title.trim());
  if (artist.trim()) params.set("artist", artist.trim());
  return `/player.svg?${params}`;
}
