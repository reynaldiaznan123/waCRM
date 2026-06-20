import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { GoogleGenerativeAI } from "@google/generative-ai";
import { createClient } from "@supabase/supabase-js";

// Initialize Supabase Client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Initialize Google AI Studio (using Sosmed specific key if available)
const apiKey = process.env.GOOGLE_AI_STUDIO_API_KEY_SOSMED || process.env.GOOGLE_AI_STUDIO_API_KEY!;
const genAI = new GoogleGenerativeAI(apiKey);

export interface CommentAnalysisResult {
  language: string;
  sentiment: "positive" | "neutral" | "negative";
  intent: "purchase_intent" | "faq" | "complaint" | "general_consultation" | "spam";
  detected_city?: string;
  is_covered?: boolean;
  suggested_reply: string;
  whatsapp_link?: string;
}

function extractJSON(text: string): any {
  try {
    return JSON.parse(text);
  } catch (e) {}

  const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
  try {
    return JSON.parse(cleanText);
  } catch (e) {}

  const lastOpen = text.lastIndexOf('{');
  const lastClose = text.lastIndexOf('}');
  if (lastOpen !== -1 && lastClose !== -1 && lastOpen < lastClose) {
    const candidate = text.substring(lastOpen, lastClose + 1);
    try {
      return JSON.parse(candidate);
    } catch (e) {}
  }

  const firstOpen = text.indexOf('{');
  if (firstOpen !== -1 && lastClose !== -1 && firstOpen < lastClose) {
    const nonGreedyRegex = /\{[\s\S]*?\}/g;
    let match;
    while ((match = nonGreedyRegex.exec(text)) !== null) {
      try {
        return JSON.parse(match[0]);
      } catch (e) {}
    }
  }

  throw new Error("Could not extract valid JSON from text: " + text);
}

/**
 * Validates city coverage from the database.
 */
async function checkCoverage(city: string, brand: string): Promise<{ isCovered: boolean; details?: string }> {
  // Fuzzy match city
  const { data: areas, error } = await supabase
    .from("wilayah_coverage")
    .select("*")
    .ilike("kota", `%${city}%`);

  if (error || !areas || areas.length === 0) {
    // Jabodetabek exception
    const isJabodetabek = ['jakarta', 'bogor', 'depok', 'tangerang', 'bekasi', 'jabodetabek'].some(c => city.toLowerCase().includes(c));
    if (isJabodetabek) {
      return { isCovered: true, details: "Tersedia untuk semua produk di wilayah Jabodetabek." };
    }
    return { isCovered: false };
  }

  const area = areas[0];
  const products = [];
  if (area.motor_baru) products.push('Motor Baru');
  if (area.motor_listrik) products.push('Motor Listrik');
  if (area.mobil_bekas) products.push('Mobil Bekas');
  if (area.mobil_baru) products.push('Mobil Baru');
  if (area.rumah_ruko) products.push('Rumah / Ruko');
  if (area.tanah) products.push('Tanah');

  return { 
    isCovered: products.length > 0, 
    details: `Tersedia di ${area.kota} untuk: ${products.join(', ')}.` 
  };
}

/**
 * Analyzes a social media comment and generates an automated reply.
 */
export async function analyzeComment(
  commentText: string,
  brand: "EPI" | "EMI",
  platform: string,
  messageType: 'comment' | 'chat' = 'comment'
): Promise<CommentAnalysisResult> {
  // Fetch Brand Config
  const { data: config } = await supabase
    .from("brand_configs")
    .select("*")
    .eq("brand", brand)
    .single();

  const waNumber = config?.whatsapp_number || (brand === "EPI" ? "628111111111" : "628222222222");
  const persona = config?.persona || "Asisten Customer Service.";
  const brandVoice = config?.brand_voice || "Sopan dan ramah.";

  // Use Sosmed specific Gemma 4 via Gemini API
  const modelName = process.env.SOSMED_AI_MODEL || "gemma-4-31b-it";
  const model = genAI.getGenerativeModel({
    model: modelName,
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.7,
      maxOutputTokens: 512,
    },
  });

  // Step 1: Detect Intent & City
  const initialPrompt = `
  Analisis komentar media sosial berikut:
  "${commentText}"

  Berikan output dalam format JSON dengan struktur:
  {
    "language": "id/en/dll",
    "sentiment": "positive/neutral/negative",
    "intent": "purchase_intent/faq/complaint/general_consultation/spam",
    "detected_city": "nama kota jika disebutkan, kosongkan jika tidak ada"
  }
  `;

  let analysis: any = { intent: "general_consultation", detected_city: "" };
  try {
    const result = await model.generateContent(initialPrompt);
    const text = result.response.text();
    console.log("Raw Initial Analysis Response:", text);
    analysis = extractJSON(text);
  } catch (e) {
    console.error("Failed to parse initial AI analysis:", e);
  }

  // Step 2: Coverage Check if city detected
  let coverageInfo = "";
  let isCovered = false;
  if (analysis.detected_city) {
    const coverage = await checkCoverage(analysis.detected_city, brand);
    isCovered = coverage.isCovered;
    coverageInfo = coverage.isCovered 
      ? `Konfirmasi wilayah: ${coverage.details}` 
      : `Konfirmasi wilayah: Saat ini ${analysis.detected_city} belum masuk dalam cakupan layanan kami.`;
  }

  // Step 3: Generate Final Reply with WA Link
  // Step 3: Generate Final Reply with WA Link customization
  const isComment = messageType === 'comment';
  const cleanPlatform = platform.toLowerCase();
  
  let useLink = true;
  if (isComment && (cleanPlatform.includes('instagram') || cleanPlatform.includes('tiktok'))) {
    useLink = false;
  }

  const waLink = `https://wa.me/${waNumber}`;
  
  const linkInstructions = useLink 
    ? `Sertakan ajakan untuk menghubungi via WhatsApp melalui tautan ini: ${waLink}. JANGAN gunakan teks tambahan selain nomor di link.`
    : `JANGAN sertakan tautan URL (wa.me) karena platform ini tidak mendukungnya di komentar. Sebagai gantinya, berikan nomor WhatsApp manual untuk dihubungi: +${waNumber} atau format mudah dibaca.`;

  const replyPrompt = `
  Kamu adalah ${persona}
  Gaya bicara: ${brandVoice}

  Tugasmu adalah membalas ${isComment ? 'komentar' : 'pesan DM/chat'} media sosial: "${commentText}"
  Platform: ${platform}
  Intent terdeteksi: ${analysis.intent}
  ${coverageInfo ? `${coverageInfo}` : "Cakupan wilayah: Informasikan bahwa cakupan wilayah dapat dicek melalui admin."}

  Aturan Balasan:
  1. Jika intent adalah 'purchase_intent' atau 'general_consultation', arahkan mereka untuk melanjutkan konsultasi via WhatsApp.
  2. ${linkInstructions}
  3. Balas dengan bahasa yang sama dengan komentar, singkat, padat, dan human-like (jangan kaku).

  Berikan output JSON:
  {
    "suggested_reply": "teks balasan Anda"
  }
  `;

  let suggestedReply = "Terima kasih atas komentarnya. Silakan hubungi kami via WhatsApp untuk informasi lebih lanjut.";
  try {
    const replyResult = await model.generateContent(replyPrompt);
    const replyText = replyResult.response.text();
    console.log("Raw Reply Response:", replyText);
    const replyJson = extractJSON(replyText);
    suggestedReply = replyJson.suggested_reply;
  } catch (e) {
    console.error("Failed to parse reply generation:", e);
  }

  return {
    language: analysis.language || "id",
    sentiment: analysis.sentiment || "neutral",
    intent: analysis.intent || "general_consultation",
    detected_city: analysis.detected_city,
    is_covered: isCovered,
    suggested_reply: suggestedReply,
    whatsapp_link: waLink
  };
}
