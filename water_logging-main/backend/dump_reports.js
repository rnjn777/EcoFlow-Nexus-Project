import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  const reports = await prisma.report.findMany({
    include: {
      user: {
        select: { id: true, name: true, email: true, trust_score: true }
      }
    }
  });
  console.log(JSON.stringify(reports, null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());
