import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseAnonKey);

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ platform: string }> }
) {
  const { platform } = await context.params;
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const brand = searchParams.get("brand") || "EPI";

  if (!code) {
    return NextResponse.redirect(new URL("/?error=missing_code", request.url));
  }

  try {
    // Insert into social_accounts table
    const { data, error } = await supabase
      .from("social_accounts")
      .insert([
        {
          platform: platform.toLowerCase(),
          platform_account_id: `mock_${platform.toLowerCase()}_${Date.now()}`,
          account_name: `@${brand.toLowerCase()}_${platform.toLowerCase()}`,
          brand: brand,
          is_active: true
        }
      ])
      .select();

    if (error) {
      console.error("Database error:", error);
      return NextResponse.redirect(new URL(`/?error=${encodeURIComponent(error.message)}`, request.url));
    }

    // Redirect back to dashboard with success
    // Using tab=connect to return to the correct tab
    const redirectUrl = new URL("/", request.url);
    redirectUrl.searchParams.set("success", `${platform}_connected`);
    redirectUrl.searchParams.set("tab", "connect");
    
    return NextResponse.redirect(redirectUrl.toString());
  } catch (err: any) {
    console.error("Callback error:", err);
    return NextResponse.redirect(new URL(`/?error=${encodeURIComponent(err.message)}`, request.url));
  }
}
