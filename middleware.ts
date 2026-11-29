import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // api/places is public and hit on every keystroke, so skip the session refresh there.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/places|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
