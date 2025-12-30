import express from "express";
import { prisma, getConfig } from "../db.js";
import { verifyTelegram } from "../middleware/verifyTelegram.js";
import { checkSubscription } from "../bot.js";

export const webappRouter = express.Router();

webappRouter.get("/state", verifyTelegram, async (req, res) => {
  const cfg = await getConfig();
  const tgUser = req.tg.user;

  const participant = tgUser
    ? await prisma.participant.findUnique({ where: { tgId: String(tgUser.id) } })
    : null;

  const channels = JSON.parse(cfg.channelsJson || "[]");

  res.json({
    ok: true,
    config: {
      startAt: cfg.startAt,
      endAt: cfg.endAt,
      isRunning: cfg.isRunning,
      channels
    },
    participant: participant ? { tgId: participant.tgId, tickets: participant.tickets } : null,
    startParam: req.tg.start_param || ""
  });
});

webappRouter.post("/check-subscription", verifyTelegram, async (req, res) => {
  const cfg = await getConfig();
  const channels = JSON.parse(cfg.channelsJson || "[]");
  const tgId = String(req.tg.user?.id);

  if (!tgId) return res.status(400).json({ ok: false, error: "NO_USER" });

  const results = [];
  for (const ch of channels) {
    const isSub = await checkSubscription(tgId, ch.id);
    results.push({ id: ch.id, ok: isSub });
  }
  const allOk = results.every((r) => r.ok);

  res.json({ ok: true, allOk, results });
});

webappRouter.post("/join", verifyTelegram, async (req, res) => {
  const cfg = await getConfig();
  const now = new Date();

  if (!cfg.isRunning) return res.status(400).json({ ok: false, error: "NOT_RUNNING" });
  if (!cfg.startAt || !cfg.endAt) return res.status(400).json({ ok: false, error: "NO_DATES" });
  if (now < cfg.startAt) return res.status(400).json({ ok: false, error: "NOT_STARTED" });
  if (now > cfg.endAt) return res.status(400).json({ ok: false, error: "ENDED" });

  const channels = JSON.parse(cfg.channelsJson || "[]");
  const tgUser = req.tg.user;
  if (!tgUser) return res.status(400).json({ ok: false, error: "NO_USER" });

  const tgId = String(tgUser.id);

  for (const ch of channels) {
    const ok = await checkSubscription(tgId, ch.id);
    if (!ok) return res.json({ ok: false, error: "NOT_SUBSCRIBED" });
  }

  const existing = await prisma.participant.findUnique({ where: { tgId } });
  if (existing && existing.tickets > 0) {
    return res.json({ ok: true, joined: false, tickets: existing.tickets });
  }

  const sp = req.tg.start_param || "";
  const refMatch = sp.match(/^ref_(\d+)$/);
  const invitedByTgId = refMatch ? refMatch[1] : null;

  const participant = await prisma.participant.upsert({
    where: { tgId },
    create: {
      tgId,
      username: tgUser.username || null,
      firstName: tgUser.first_name || null,
      lastName: tgUser.last_name || null,
      tickets: 1,
      invitedByTgId: invitedByTgId && invitedByTgId !== tgId ? invitedByTgId : null
    },
    update: {
      username: tgUser.username || null,
      firstName: tgUser.first_name || null,
      lastName: tgUser.last_name || null,
      tickets: 1,
      invitedByTgId: invitedByTgId && invitedByTgId !== tgId ? invitedByTgId : null
    }
  });

  if (invitedByTgId && invitedByTgId !== tgId) {
    await prisma.participant.update({
      where: { tgId },
      data: { referralCredited: true }
    });

    const inviter = await prisma.participant.findUnique({ where: { tgId: invitedByTgId } });
    if (inviter) {
      await prisma.participant.update({
        where: { tgId: invitedByTgId },
        data: { tickets: { increment: 1 } }
      });
    }
  }

  res.json({ ok: true, joined: true, tickets: participant.tickets });
});
