import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type");
  const next = request.nextUrl.searchParams.get("next");
  const destination = next === "/update-password" ? next : "/dashboard";

  const supabase = await createClient();
  const result = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : tokenHash && (type === "invite" || type === "recovery")
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
      : { error: new Error("Missing or unsupported authentication callback parameters.") };

  if (result.error) {
    console.error("Unable to complete the admin authentication callback.", result.error);
    return NextResponse.redirect(new URL("/forgot-password?error=callback", request.url));
  }

  return NextResponse.redirect(new URL(destination, request.url));
}
