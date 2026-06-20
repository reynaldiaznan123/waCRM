import { analyzeComment } from "./lib/ai-analysis.service";
import * as dotenv from "dotenv";
dotenv.config();

async function runTests() {
  console.log("=== STARTING AI ANALYSIS TESTS ===\n");

  const testCases = [
    {
      comment: "Min, ready motor Beat di Medan ga?",
      brand: "EPI" as const,
      platform: "Instagram"
    },
    {
      comment: "Bisa cicil mobil seken di Bandung?",
      brand: "EMI" as const,
      platform: "TikTok"
    },
    {
      comment: "Berapa harganya ini min?",
      brand: "EPI" as const,
      platform: "Facebook"
    }
  ];

  for (const test of testCases) {
    console.log(`[TEST] Comment: "${test.comment}" | Brand: ${test.brand} | Platform: ${test.platform}`);
    try {
      const result = await analyzeComment(test.comment, test.brand, test.platform);
      console.log("Result:", JSON.stringify(result, null, 2));
      console.log("-----------------------------------\n");
    } catch (error) {
      console.error("Test failed:", error);
    }
  }

  console.log("=== TESTS COMPLETED ===");
}

runTests();
