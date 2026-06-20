// Test langsung ke Google AI Studio - Gemma 4 31B
const API_KEY = "AIzaSyCEuPrT57NqAu7862PZUyCGwpMrQ4d_oUY";
const BASE_URL = "https://generativelanguage.googleapis.com/v1beta/openai";
const MODEL = "gemma-4-31b-it";

console.log(`[TEST] Menguji koneksi ke Google AI Studio...`);
console.log(`[TEST] Model: ${MODEL}`);
console.log(`[TEST] Base URL: ${BASE_URL}`);
console.log('---');

const response = await fetch(`${BASE_URL}/chat/completions`, {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${API_KEY}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    model: MODEL,
    messages: [
      { role: 'user', content: 'Jawab singkat saja: Siapa kamu dan model AI apa kamu?' }
    ],
    max_tokens: 200,
    temperature: 0.7,
  }),
});

console.log(`[TEST] Status HTTP: ${response.status} ${response.statusText}`);

const data = await response.json();

if (!response.ok) {
  console.error('[TEST] GAGAL! Error dari API:');
  console.error(JSON.stringify(data, null, 2));
  process.exit(1);
}

const reply = data.choices?.[0]?.message?.content;
const model_used = data.model;
const usage = data.usage;

console.log(`[TEST] ✅ BERHASIL!`);
console.log(`[TEST] Model yang digunakan: ${model_used}`);
console.log(`[TEST] Token usage: prompt=${usage?.prompt_tokens}, completion=${usage?.completion_tokens}`);
console.log(`[TEST] Jawaban AI:`);
console.log(`---`);
console.log(reply);
