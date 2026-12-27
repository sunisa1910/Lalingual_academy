import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SRC_COOKIE, packSource, sourceFromUrl } from "@/lib/campaign";

// Refreshes the Supabase session cookie and sends signed-out visitors to /login.
// Real authorisation happens in the database (RLS) and in each page.
export async function proxy(request: NextRequest) {
  // Public pages: only remember which campaign link was used.
  if (/^\/($|courses|test|signup)/.test(request.nextUrl.pathname)) {
    const res = NextResponse.next({ request });
    const src = sourceFromUrl(request.nextUrl.searchParams);
    if (src) res.cookies.set(SRC_COOKIE, packSource(src), { maxAge: 30 * 86400, path: "/", sameSite: "lax", secure: request.nextUrl.protocol === "https:" });
    return res;
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(toSet) {
          toSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    }
  );

  const { data } = await supabase.auth.getClaims();
  const signedIn = !!data?.claims;

  if (!signedIn) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: ["/", "/courses/:path*", "/test/:path*", "/signup", "/notifications/:path*", "/notifications", "/dashboard/:path*", "/teacher/:path*", "/student/:path*", "/parent/:path*", "/classroom/:path*", "/vocab/:path*"],
};
