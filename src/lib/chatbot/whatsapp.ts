// env vars should be read inside the function to ensure they pick up values at runtime correctly.

export type ProviderType = 'gowa' | 'waba';

/**
 * Base generic function to send messages via GoWa API
 */
async function sendGoWaMessage(to: string, message: string) {
  const GOWA_URL = process.env.GOWA_URL;
  const GOWA_USERNAME = process.env.GOWA_USERNAME;
  const GOWA_PASSWORD = process.env.GOWA_PASSWORD;

  if (!GOWA_URL || !GOWA_USERNAME || !GOWA_PASSWORD) {
    console.warn('Missing GoWa API credentials. Message not sent.');
    return null;
  }

  const authHeader = 'Basic ' + Buffer.from(`${GOWA_USERNAME}:${GOWA_PASSWORD}`).toString('base64');

  try {
    const response = await fetch(`${GOWA_URL}/send/message`, {
      method: 'POST',
      headers: {
        'Authorization': authHeader,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        phone: to,
        message: message
      }),
    });
    
    const json = await response.json();
    if (!response.ok) {
      console.error('GoWa API Error:', json);
    }
    return json;
  } catch (error) {
    console.error('Failed to send GoWa message:', error);
    return null;
  }
}

/**
 * Base generic function to send messages via Meta WhatsApp Cloud API
 */
async function sendWABAMessage(to: string, message: string) {
  const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN;
  const WHATSAPP_PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;

  if (!WHATSAPP_TOKEN || !WHATSAPP_PHONE_NUMBER_ID) {
    console.warn('Missing WABA credentials. Message not sent.');
    return null;
  }

  try {
    const response = await fetch(`https://graph.facebook.com/v19.0/${WHATSAPP_PHONE_NUMBER_ID}/messages`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${WHATSAPP_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: to,
        type: "text",
        text: {
          preview_url: false,
          body: message
        }
      }),
    });
    
    const json = await response.json();
    if (!response.ok) {
      console.error('WABA API Error:', json);
    }
    return json;
  } catch (error) {
    console.error('Failed to send WABA message:', error);
    return null;
  }
}

/**
 * Sends a standard text message using the specified provider.
 */
export async function sendWhatsAppText(to: string, text: string, provider: ProviderType = 'gowa') {
  if (provider === 'waba') {
    return sendWABAMessage(to, text);
  }
  return sendGoWaMessage(to, text);
}

/**
 * Sends an interactive list message.
 * Fallbacks to numbered text for both providers since WABA interactive messages require specific approved templates or strict structure which may not map 1:1 easily dynamically.
 */
export async function sendWhatsAppList(
  to: string, 
  bodyText: string, 
  buttonText: string, 
  sections: Array<{ title: string, rows: Array<{ id: string, title: string, description?: string }> }>,
  provider: ProviderType = 'gowa'
) {
  let textPayload = bodyText + '\n\n';
  
  let menuCounter = 1;
  for (const section of sections) {
    textPayload += `*${section.title}*\n`;
    for (const row of section.rows) {
      textPayload += `${menuCounter}. ${row.title}\n`;
      if (row.description) {
        textPayload += `   _${row.description}_\n`;
      }
      menuCounter++;
    }
    textPayload += '\n';
  }
  
  textPayload += `\n_(Ketik angka pilihan Anda di atas. Cth: 1)_`;
  
  if (provider === 'waba') {
    return sendWABAMessage(to, textPayload.trim());
  }
  return sendGoWaMessage(to, textPayload.trim());
}

/**
 * Sends an interactive button message.
 * Fallbacks to numbered text.
 */
export async function sendWhatsAppButtons(
  to: string, 
  bodyText: string, 
  buttons: Array<{ id: string, title: string }>,
  provider: ProviderType = 'gowa'
) {
  let textPayload = bodyText + '\n\n';
  
  let menuCounter = 1;
  for (const btn of buttons) {
    textPayload += `${menuCounter}. ${btn.title}\n`;
    menuCounter++;
  }
  
  textPayload += `\n_(Balas dengan angka. Cth: 1)_`;

  if (provider === 'waba') {
    return sendWABAMessage(to, textPayload.trim());
  }
  return sendGoWaMessage(to, textPayload.trim());
}
