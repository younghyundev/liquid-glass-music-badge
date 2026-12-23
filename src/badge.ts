import { renderPlayerSvg } from "./svg";
import { fetchYouTubeMetadata, isTemporaryStatus, metadataFromQuery, thumbnailUrl } from "./youtube";

const COVER_TIMEOUT_MS = 2500;
const MAX_COVER_BYTES = 2_000_000;

export const CACHE_COMPLETE = "public, max-age=300, stale-while-revalidate=3600";
// Long enough to shield YouTube during an outage, short enough to recover soon after it.
export const CACHE_INCOMPLETE = "public, max-age=30";

type Cover = { dataUri: string; temporary: boolean };

export async function createBadge(searchParams: URLSearchParams, fetchImpl: typeof fetch = globalThis.fetch) {
  const query = metadataFromQuery(searchParams);
  const needsMetadata = !query.title || !query.artist;
  const [remote, cover] = await Promise.all([
    needsMetadata ? fetchYouTubeMetadata(query.url, fetchImpl) : null,
    fetchCover(thumbnailUrl(query.videoId), fetchImpl)
  ]);

  const svg = renderPlayerSvg({
    title: query.title || remote?.title,
    artist: query.artist || remote?.artist,
    thumbnail: cover.dataUri
  });
  const incomplete = Boolean(remote?.temporary) || cover.temporary;
  return { svg, cacheControl: incomplete ? CACHE_INCOMPLETE : CACHE_COMPLETE };
}

async function fetchCover(url: string | null, fetchImpl: typeof fetch): Promise<Cover> {
  if (!url) return { dataUri: "", temporary: false };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), COVER_TIMEOUT_MS);

  try {
    const response = await fetchImpl(url, { signal: controller.signal });
    if (!response.ok) return { dataUri: "", temporary: isTemporaryStatus(response.status) };

    const contentType = response.headers.get("content-type")?.split(";")[0] || "image/jpeg";
    if (!contentType.startsWith("image/")) return { dataUri: "", temporary: true };

    const data = await response.arrayBuffer();
    if (data.byteLength === 0) return { dataUri: "", temporary: true };
    if (data.byteLength > MAX_COVER_BYTES) return { dataUri: "", temporary: false };

    return { dataUri: `data:${contentType};base64,${Buffer.from(data).toString("base64")}`, temporary: false };
  } catch {
    // Timed out or the network failed; the built-in cover stands in for now.
    return { dataUri: "", temporary: true };
  } finally {
    clearTimeout(timeout);
  }
}
