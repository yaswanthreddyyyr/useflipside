import { NextResponse, type NextRequest } from "next/server";
import { searchPlaces } from "@/lib/place-index";

export function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").slice(0, 80);
  return NextResponse.json(searchPlaces(q), {
    // Results only change when the dataset is rebuilt.
    headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" },
  });
}
