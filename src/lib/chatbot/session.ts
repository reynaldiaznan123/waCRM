import { PrismaClient, SessionState } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Gets the current session state for a WhatsApp number.
 * If one does not exist, it creates a new one.
 */
export async function getSession(waNumber: string): Promise<SessionState> {
  let session = await prisma.sessionState.findUnique({
    where: { waNumber }
  });

  if (!session) {
    session = await prisma.sessionState.create({
      data: {
        waNumber,
        flowStep: 'new_inbound',
        dataCollected: {},
        conversationHistory: [],
      }
    });
  }

  return session;
}

/**
 * Updates the current session step and collected data.
 */
export async function updateSession(
  waNumber: string,
  updates: { flowStep?: string, product?: string, kota?: string, dataCollected?: any }
): Promise<SessionState> {
  const current = await getSession(waNumber);

  let mergedDataCollected = current.dataCollected as any || {};
  if (updates.dataCollected) {
    mergedDataCollected = { ...mergedDataCollected, ...updates.dataCollected };
  }

  return await prisma.sessionState.update({
    where: { waNumber },
    data: {
      ...updates,
      dataCollected: mergedDataCollected,
      lastMessageAt: new Date()
    }
  });
}

/**
 * Resets the session back to the beginning.
 */
export async function resetSession(waNumber: string): Promise<SessionState> {
  return await prisma.sessionState.update({
    where: { waNumber },
    data: {
      flowStep: 'new_inbound',
      product: null,
      kota: null,
      dataCollected: {},
      conversationHistory: [],
      lastMessageAt: new Date()
    }
  });
}

/**
 * Saves the AI conversation history to the database for persistence.
 */
export async function saveConversationHistory(
  waNumber: string,
  history: Array<{ role: string; content: string }>
): Promise<void> {
  await prisma.sessionState.update({
    where: { waNumber },
    data: { conversationHistory: history as any }
  });
}

/**
 * Retrieves the conversation history from the database.
 */
export async function getConversationHistory(
  waNumber: string
): Promise<Array<{ role: string; content: string }>> {
  const session = await getSession(waNumber);
  return (session.conversationHistory as any) || [];
}

/**
 * Logs a conversation message (inbound or outbound) for audit trail.
 */
export async function logConversation(
  waNumber: string,
  direction: 'inbound' | 'outbound',
  message: string,
  messageType: string = 'text',
  metadata?: any
): Promise<void> {
  try {
    await prisma.conversationLog.create({
      data: {
        waNumber,
        direction,
        message,
        messageType,
        metadata: metadata || undefined,
      }
    });
  } catch (error) {
    // Don't let logging failure break the flow
    console.error('[ConversationLog] Failed to log:', error);
  }
}
