import { NextResponse } from 'next/server';
import { processIncomingMessage } from '@/lib/chatbot/flowController';

// Peta penguncian Gembok Konkurensi (Concurrency Locks) untuk menangkis pesan masuk serentak ganda dari nomor sama.
const userMessageQueue = new Map<string, Promise<void>>();

function enqueueMessage(waNumber: string, messageBody: string, messageType: string, interactionId?: string, provider: 'gowa' | 'waba' = 'gowa') {
  const currentTask = userMessageQueue.get(waNumber) || Promise.resolve();
  
  const nextTask = currentTask.then(async () => {
    try {
      await processIncomingMessage(waNumber, messageBody, messageType, interactionId, provider);
    } catch (e) {
      console.error(`[Queue] Error processing message sequentially for ${waNumber}:`, e);
    }
  });

  userMessageQueue.set(waNumber, nextTask);
}

// This is the Verify Token you set in your Meta App Dashboard
const VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN || 'my_secure_verify_token';

/**
 * GET request handler for Webhook verification by Meta
 * As outlined in Section 9.2 of the SOP.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  
  const mode = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');

  // Check if a request is for verification
  if (mode && token) {
    if (mode === 'subscribe' && token === VERIFY_TOKEN) {
      console.log('WEBHOOK_VERIFIED');
      return new NextResponse(challenge, { status: 200 });
    } else {
      // Responds with '403 Forbidden' if verify tokens do not match
      return new NextResponse('Forbidden', { status: 403 });
    }
  }

  return new NextResponse('Bad Request', { status: 400 });
}

/**
 * POST request handler for incoming GoWa messages
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Log for debugging
    console.log('[Webhook] Received:', JSON.stringify(body, null, 2));

    // --- Handle Meta Official WhatsApp Cloud API (WABA) ---
    if (body.object === 'whatsapp_business_account' && body.entry) {
      for (const entry of body.entry) {
        for (const change of entry.changes) {
          if (change.field === 'messages' && change.value.messages) {
            for (const message of change.value.messages) {
              const from = message.from;
              
              let msgBody = '';
              let messageType = message.type;
              
              if (message.type === 'text' && message.text) {
                msgBody = message.text.body;
              } else if (message.type === 'interactive' && message.interactive) {
                if (message.interactive.type === 'button_reply') {
                  msgBody = message.interactive.button_reply.title;
                } else if (message.interactive.type === 'list_reply') {
                  msgBody = message.interactive.list_reply.title;
                }
              }

              console.log(`[WABA] Queuing message from ${from}: ${msgBody} (Type: ${messageType})`);

              if (msgBody) {
                enqueueMessage(from, msgBody, messageType, undefined, 'waba');
              }
            }
          }
        }
      }
      return new NextResponse('EVENT_RECEIVED', { status: 200 });
    }

    // --- Handle GoWa Webhook Payload ---
    if (body.event === 'message' && body.payload) {
      const payload = body.payload;
      
      // Ignore outgoing messages sent by the bot itself
      if (payload.is_from_me) {
        return new NextResponse('IGNORED_OUTGOING', { status: 200 });
      }

      // Ignore group messages (Group IDs end with '@g.us' or contain '-')
      const chatId = payload.chat_id || payload.from || '';
      if (chatId.endsWith('@g.us') || chatId.includes('-')) {
        console.log(`[GoWa Webhook] Ignored group message from chat_id: ${chatId}`);
        return new NextResponse('IGNORED_GROUP', { status: 200 });
      }

      // WhatsApp format: 628xxxx@s.whatsapp.net
      let from = payload.from; 
      // Clean '@s.whatsapp.net' for our internal storage compatibility if preferred,
      // but assuming flowController expects the bare string or handles format natively.
      from = from.replace('@s.whatsapp.net', '');

      let msgBody = payload.body || ''; 
      
      // GoWa marks everything primarily as text, but might have image/video keys.
      let messageType = 'text';
      if (payload.image) messageType = 'image';
      else if (payload.video) messageType = 'video';
      else if (payload.audio) messageType = 'audio';
      else if (payload.document) messageType = 'document';

      // We no longer have interactionId because buttons are sent as text strings.
      let interactionId = undefined;

      console.log(`[GoWa] Queuing message from ${from}: ${msgBody} (Type: ${messageType})`);

      // Integrate with generic chatbot logic core synchronously behind queue
      if (msgBody) {
        enqueueMessage(from, msgBody, messageType, undefined, 'gowa');
      }

      return new NextResponse('EVENT_RECEIVED', { status: 200 });
    }

    // Acknowledge other events (like message.ack, chat_presence) without processing
    return new NextResponse('EVENT_IGNORED', { status: 200 });
  } catch (error) {
    console.error('Error handling GoWa webhook POST:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
