const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const prisma = new PrismaClient();

async function check() {
  const session = await prisma.sessionState.findFirst({
    where: { waNumber: '6281399101200' }
  });
  const lead = await prisma.lead.findFirst({
    where: { waNumber: '6281399101200' }
  });
  
  fs.writeFileSync('session.json', JSON.stringify(session, null, 2));
  fs.writeFileSync('lead.json', JSON.stringify(lead, null, 2));
}

check().catch(console.error).finally(() => prisma.$disconnect());
