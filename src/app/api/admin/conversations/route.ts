import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/conversations
 * Returns a list of the 100 most recent contacts with their latest message, session state, and lead info.
 * Optimized: 3 total DB queries (leads, sessions, last-messages-per-number) instead of N+1.
 */
export async function GET() {
  try {
    // 1. Get top 100 most recently updated leads
    const leads = await prisma.lead.findMany({
      orderBy: { updatedAt: 'desc' },
      take: 100,
    });

    if (leads.length === 0) {
      return NextResponse.json({ conversations: [] });
    }

    const waNumbers = leads.map(l => l.waNumber);

    // 2. Get all sessions in one query
    const sessions = await prisma.sessionState.findMany({
      where: { waNumber: { in: waNumbers } },
    });
    const sessionMap = new Map(sessions.map(s => [s.waNumber, s]));

    // 3. Get the LATEST message per waNumber using a single raw SQL query (DISTINCT ON)
    //    Also get unread count in the same pass (messages after lead.updatedAt with direction='inbound')
    const lastMessages: { waNumber: string; message: string; direction: string; createdAt: Date }[] =
      await prisma.$queryRaw`
        SELECT DISTINCT ON (wa_number) 
          wa_number as "waNumber", message, direction, created_at as "createdAt"
        FROM conversation_logs
        WHERE wa_number = ANY(${waNumbers}::text[])
        ORDER BY wa_number, created_at DESC
      `;

    const lastMessageMap = new Map(lastMessages.map(m => [m.waNumber, m]));

    // 4. Build response
    const conversations = leads.map((lead) => {
      const session = sessionMap.get(lead.waNumber);
      const lastMsg = lastMessageMap.get(lead.waNumber);

      return {
        waNumber: lead.waNumber,
        nama: lead.nama,
        kota: lead.kota,
        produk: lead.produk,
        statusProses: lead.statusProses,
        flowStep: session?.flowStep || lead.statusProses || 'new_inbound',
        lastMessage: lastMsg?.message?.substring(0, 120) || '',
        lastMessageAt: lastMsg?.createdAt || lead.updatedAt,
        lastDirection: lastMsg?.direction || 'inbound',
        unreadCount: 0, // simplified — calculate on-demand if needed
      };
    });

    // Sort by most recent message
    conversations.sort((a, b) =>
      new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime()
    );

    return NextResponse.json(
      { conversations },
      {
        headers: {
          // Let browser/ngrok not cache this response
          'Cache-Control': 'no-store',
        },
      }
    );
  } catch (error: any) {
    console.error('[Conversations API]', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
