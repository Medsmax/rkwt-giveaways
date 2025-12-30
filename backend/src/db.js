import { PrismaClient } from "@prisma/client";
export const prisma = new PrismaClient();

export async function getConfig() {
  const cfg = await prisma.giveawayConfig.findUnique({ where: { id: 1 } });
  if (cfg) return cfg;
  return prisma.giveawayConfig.create({ data: { id: 1 } });
}
