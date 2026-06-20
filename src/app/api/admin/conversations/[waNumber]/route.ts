import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/conversations/[waNumber]
 * Returns all messages for a specific contact, plus their lead and session info.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ waNumber: string }> }
) {
  const { waNumber } = await params;

  try {
    const messages = await prisma.conversationLog.findMany({
      where: { waNumber },
      orderBy: { createdAt: 'asc' },
    });

    const lead = await prisma.lead.findUnique({ where: { waNumber } });
    const session = await prisma.sessionState.findUnique({ where: { waNumber } });

    return NextResponse.json({
      messages: messages.map(m => ({
        id: m.id,
        direction: m.direction,
        message: m.message,
        messageType: m.messageType,
        createdAt: m.createdAt,
        metadata: m.metadata,
      })),
      lead: lead ? {
        nama: lead.nama,
        kota: lead.kota,
        produk: lead.produk,
        pekerjaan: lead.pekerjaan,
        statusProses: lead.statusProses,
        statusHasil: lead.statusHasil,
        isPotensial: lead.isPotensial,
        catatan: lead.catatan,
        sumberLead: lead.sumberLead,
      } : null,
      session: session ? {
        flowStep: session.flowStep,
        product: session.product,
        kota: session.kota,
        lastMessageAt: session.lastMessageAt,
      } : null,
    });
  } catch (error: any) {
    console.error('[Conversation Detail API]', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
