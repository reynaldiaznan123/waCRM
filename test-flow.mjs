// Simple test script for the chatbot simulator
const API = 'http://localhost:3000/api/chat/simulate';

async function test() {
  const waNumber = '628999TEST002';
  
  // Step 0: Reset session
  console.log('\n=== RESET SESSION ===');
  let res = await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ waNumber, action: 'reset' }),
  });
  let data = await res.json();
  console.log('Reset:', data.message);

  // Step 1: First message (greeting)
  console.log('\n=== STEP 1: GREETING ===');
  res = await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ waNumber, message: 'Assalamualaikum' }),
  });
  data = await res.json();
  console.log('Reply:', data.aiResponse?.reply?.substring(0, 200));
  console.log('Interactive:', JSON.stringify(data.aiResponse?.interactive?.buttons || data.aiResponse?.interactive?.sections));
  console.log('Action:', JSON.stringify(data.aiResponse?.action));
  console.log('Flow Step:', data.session?.flowStep);

  // Step 2: Choose "Kredit"
  console.log('\n=== STEP 2: PILIH KREDIT ===');
  res = await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ waNumber, message: 'Ingin mengajukan kredit syariah', interactionId: 'kredit_syariah' }),
  });
  data = await res.json();
  console.log('Reply:', data.aiResponse?.reply?.substring(0, 200));
  console.log('Flow Step:', data.session?.flowStep);

  // Step 3: Provide city
  console.log('\n=== STEP 3: KOTA ===');
  res = await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ waNumber, message: 'Pekanbaru' }),
  });
  data = await res.json();
  console.log('Reply:', data.aiResponse?.reply?.substring(0, 300));
  console.log('Interactive:', JSON.stringify(data.aiResponse?.interactive));
  console.log('Flow Step:', data.session?.flowStep);
  console.log('Kota:', data.session?.kota);

  // Step 4: Choose product
  console.log('\n=== STEP 4: PILIH PRODUK ===');
  res = await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ waNumber, message: 'Motor Baru', interactionId: 'motor_baru' }),
  });
  data = await res.json();
  console.log('Reply:', data.aiResponse?.reply?.substring(0, 300));
  console.log('Flow Step:', data.session?.flowStep);
  console.log('Product:', data.session?.product);

  // Step 5: Motor type
  console.log('\n=== STEP 5: TIPE MOTOR ===');
  res = await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ waNumber, message: 'Honda Beat, harga 18 juta' }),
  });
  data = await res.json();
  console.log('Reply:', data.aiResponse?.reply?.substring(0, 400));
  console.log('Flow Step:', data.session?.flowStep);

  console.log('\n=== TEST COMPLETE ===');
}

test().catch(console.error);
