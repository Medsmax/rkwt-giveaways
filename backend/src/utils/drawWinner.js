import { prisma } from "../db.js";

export async function drawWinnerWeightedByTickets() {
  const participants = await prisma.participant.findMany({
    where: { tickets: { gt: 0 } },
    select: { tgId: true, tickets: true, username: true, firstName: true, lastName: true }
  });

  const pool = [];
  for (const p of participants) {
    for (let i = 0; i < p.tickets; i++) pool.push(p);
  }
  if (pool.length === 0) return null;

  const winner = pool[Math.floor(Math.random() * pool.length)];
  return winner;
}
