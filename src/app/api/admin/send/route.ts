import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { sendWhatsAppText } from '@/lib/chatbot/whatsapp';
import { logConversation } from '@/lib/chatbot/session';

const prisma = new PrismaClient();

/**
 * POST /api/admin/send
 * Admin sends a message to a WhatsApp contact directly (bypassing the AI bot).
 * Also logs the message and marks the session as admin-takeover.
 */
export async function POST(req: Request) {
  try {
    const { waNumber, message } = await req.json();

    if (!waNumber || !message) {
      return NextResponse.json({ error: 'Missing waNumber or message' }, { status: 400 });
    }

    // Send the message via GoWa
    const result = await sendWhatsAppText(waNumber, message);

    // Log the outbound message as admin (not bot)
    await logConversation(waNumber, 'outbound', message, 'text', {
      sentBy: 'admin',
      isManual: true,
    });

    // Update session to indicate admin takeover 
    // (so the bot doesn't auto-reply to the next inbound from this number)
    try {
      await prisma.sessionState.update({
        where: { waNumber },
        data: { flowStep: 'admin_takeover' },
      });
    } catch {
      // Session might not exist — that's fine
    }

    // Update lead status
    try {
      await prisma.lead.update({
        where: { waNumber },
        data: { statusProses: 'handoff_admin' },
      });
    } catch {
      // Lead might not exist — that's fine
    }

    return NextResponse.json({ success: true, result });
  } catch (error: any) {
    console.error('[Admin Send API]', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
