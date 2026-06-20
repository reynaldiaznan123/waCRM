import { NextResponse } from 'next/server';
import { processIncomingMessage } from '@/lib/chatbot/flowController';
import { getSession, resetSession } from '@/lib/chatbot/session';

/**
 * Chat Simulator API (Enhanced)
 * 
 * Supports:
 * - Standard message simulation
 * - Session reset for fresh testing
 */
export async function POST(req: Request) {
  try {
    const { waNumber, message, type, interactionId, action } = await req.json();

    if (!waNumber) {
      return NextResponse.json({ error: 'Missing waNumber' }, { status: 400 });
    }

    // Handle special actions
    if (action === 'reset') {
      await resetSession(waNumber);
      const session = await getSession(waNumber);
      return NextResponse.json({ 
        success: true, 
        message: 'Session reset to new_inbound',
        session 
      });
    }

    if (!message) {
      return NextResponse.json({ error: 'Missing message' }, { status: 400 });
    }

    // Process the message using the real flow controller
    const aiResponse = await processIncomingMessage(
      waNumber,
      message,
      type || 'text',
      interactionId
    );

    // Fetch the updated session
    const session = await getSession(waNumber);

    return NextResponse.json({ 
      success: true, 
      aiResponse,
      session 
    });
  } catch (error: any) {
    console.error('[Simulator API Error]', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
