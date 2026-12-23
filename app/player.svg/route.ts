import { NextRequest } from "next/server";
import { createBadge } from "../../src/badge";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const { svg, cacheControl } = await createBadge(request.nextUrl.searchParams);

  return new Response(svg, {
    status: 200,
    headers: {
      "content-type": "image/svg+xml; charset=utf-8",
      "cache-control": cacheControl
    }
  });
}
