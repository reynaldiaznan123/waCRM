require('dotenv').config();
const fs = require('fs');

async function testKilo() {
  const model = "kilo-auto/free";
  let logStr = "Model: " + model + "\n";
  
  const response = await fetch('https://api.kilo.ai/api/gateway/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${process.env.KILO_API_KEY}`
    },
    body: JSON.stringify({
      model: model,
      messages: [{ role: 'user', content: 'Halo' }],
      max_tokens: 50
    })
  });
  
  const text = await response.text();
  logStr += "Status: " + response.status + "\n";
  logStr += "Response: " + text.substring(0, 500) + "...\n";
  fs.writeFileSync('kilo-result.txt', logStr);
}

testKilo();
