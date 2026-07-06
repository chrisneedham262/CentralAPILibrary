import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isLocalSyncEnabled } from "@/lib/local-sync";

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;
  const isAuthPage = pathname === "/login" || pathname === "/signup";
  const isLocalSyncLiveRequest =
    isLocalSyncEnabled() &&
    /^\/api\/applications\/[^/]+\/sync-live$/.test(pathname);
  const isPublicApi =
    pathname.match(/^\/api\/applications\/[^/]+\/instructions$/) ||
    pathname.match(/^\/api\/applications\/[^/]+\/results$/) ||
    pathname.startsWith("/api/proxy/") ||
    isLocalSyncLiveRequest;
  const isProtectedPage =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/applications") ||
    pathname.startsWith("/settings");
  const isProtectedApi =
    pathname.startsWith("/api/applications") ||
    pathname.startsWith("/api/settings");

  if (!user && (isProtectedPage || isProtectedApi)) {
    if (isProtectedApi && !isPublicApi) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (isProtectedPage) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      return NextResponse.redirect(url);
    }
  }

  if (user && isAuthPage) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/applications/:path*",
    "/settings/:path*",
    "/api/applications/:path*",
    "/api/proxy/:path*",
    "/api/settings/:path*",
    "/login",
    "/signup",
  ],
};
