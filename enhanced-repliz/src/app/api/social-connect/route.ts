import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseAnonKey);

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { platform, account_name, brand } = body;

    if (!platform || !brand) {
      return NextResponse.json({ error: "Platform and Brand are required" }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("social_accounts")
      .insert([
        {
          platform,
          platform_account_id: `mock_${platform.toLowerCase()}_${Date.now()}`,
          account_name: account_name || `@${brand.toLowerCase()}_${platform.toLowerCase()}`,
          brand,
          is_active: true
        }
      ])
      .select();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
