import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ platform: string }> }
) {
  const { platform } = await context.params;
  const { searchParams } = new URL(request.url);
  const brand = searchParams.get("brand") || "EPI";

  // Simulate OAuth redirect to callback
  const callbackUrl = new URL(`/api/auth/callback/${platform}`, request.url);
  callbackUrl.searchParams.set("code", `mock_code_${platform.toLowerCase()}_${Date.now()}`);
  callbackUrl.searchParams.set("state", `mock_state_${Date.now()}`);
  callbackUrl.searchParams.set("brand", brand);

  return NextResponse.redirect(callbackUrl.toString());
}
