import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  isRecoverableAuthSessionError,
  isSupabaseAuthCookieName,
} from "@/lib/supabase/auth-session";
import { getSupabaseEnv } from "@/lib/supabase/env";

export async function proxy(request: NextRequest) {
  const { url, publishableKey } = getSupabaseEnv();
  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  const invalidSession = isRecoverableAuthSessionError(error);

  if (
    error &&
    error.name !== "AuthSessionMissingError" &&
    !invalidSession
  ) {
    throw error;
  }

  if (!user || invalidSession) {
    const loginUrl = new URL("/login", request.url);
    const redirectResponse = NextResponse.redirect(loginUrl);
    response.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie);
    });

    if (invalidSession) {
      request.cookies
        .getAll()
        .filter(({ name }) => isSupabaseAuthCookieName(name))
        .forEach(({ name }) => {
          redirectResponse.cookies.set(name, "", { path: "/", maxAge: 0 });
        });
    }

    return redirectResponse;
  }

  return response;
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
