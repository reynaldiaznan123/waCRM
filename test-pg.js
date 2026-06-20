const { Client } = require('pg');
const fs = require('fs');

let logContent = "";

async function testConnection(url) {
  const client = new Client({ connectionString: url });
  try {
    await client.connect();
    logContent += "SUCCESS connected to " + url.replace(/:.+@/, ':***@') + "\n";
    await client.end();
  } catch (err) {
    logContent += "FAILED connecting to " + url.replace(/:.+@/, ':***@') + " - " + err.message + "\n";
  }
}

async function testAll() {
  await testConnection("postgresql://postgres.yxoerefexcgqqzauiflm:pepsodentherbal@aws-1-ap-northeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true");
  await testConnection("postgresql://postgres.yxoerefexcgqqzauiflm:pepsodentherbal@aws-1-ap-northeast-1.pooler.supabase.com:5432/postgres");
  await testConnection("postgresql://postgres.yxoerefexcgqqzauiflm:pepsodentherbal@aws-0-ap-northeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true");
  await testConnection("postgresql://postgres.yxoerefexcgqqzauiflm:pepsodentherbal@aws-0-ap-northeast-1.pooler.supabase.com:5432/postgres");
  fs.writeFileSync('pg-result.txt', logContent);
}

testAll();
