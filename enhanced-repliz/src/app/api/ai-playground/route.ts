import { NextRequest, NextResponse } from "next/server";
import { analyzeComment } from "@/lib/ai-analysis.service";

export async function POST(request: NextRequest) {
  try {
    const { comment, brand, platform, messageType } = await request.json();
    
    if (!comment || !brand) {
      return NextResponse.json({ error: "Comment and brand are required" }, { status: 400 });
    }

    const result = await analyzeComment(
      comment, 
      brand, 
      platform || "Facebook", 
      messageType || "comment"
    );

    return NextResponse.json({
      success: true,
      intent: result.intent,
      sentiment: result.sentiment,
      city: result.detected_city || "Tidak Terdeteksi",
      covered: result.is_covered,
      reply: result.suggested_reply
    });
  } catch (error: any) {
    console.error("Playground API error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
