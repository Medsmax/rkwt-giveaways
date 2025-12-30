import express from "express";
import { prisma, getConfig } from "../db.js";
import { drawWinnerWeightedByTickets } from "../utils/drawWinner.js";
import { notifyAll } from "../bot.js";

export const adminRouter = express.Router();

function adminAuth(req, res, next) {
  const secret = req.headers["x-admin-secret"] || req.query.secret;
  if (!secret || secret !== process.env.ADMIN_SECRET) {
    return res.status(401).send("Unauthorized");
  }
  next();
}

adminRouter.get("/", (req, res) => {
  res.type("html").send(`<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>Розыгрыши РКВТ — Админка</title>
<style>
  body{font-family:system-ui,-apple-system,Segoe UI,Roboto; background:#0b0b12; color:#fff; margin:0; padding:24px;}
  .box{max-width:1100px;margin:0 auto;background:#121225;border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:16px}
  input,textarea,button{font:inherit}
  input,textarea{width:100%;padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,.12);background:#0f0f1e;color:#fff}
  button{padding:10px 14px;border-radius:10px;border:0;background:#5b7cff;color:#fff;cursor:pointer}
  .row{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  table{width:100%;border-collapse:collapse;margin-top:12px}
  th,td{border-bottom:1px solid rgba(255,255,255,.08);padding:10px;text-align:left;font-size:14px}
  .muted{opacity:.8}
  .actions{display:flex; gap:10px; flex-wrap:wrap; margin-top:10px}
  .danger{background:#d34b4b}
</style>
</head>
<body>
<div class="box">
  <h2>Розыгрыши РКВТ — Панель администратора</h2>
  <p class="muted">Введите ADMIN_SECRET:</p>
  <input id="secret" placeholder="ADMIN_SECRET" />
  <div class="row" style="margin-top:12px">
    <div>
      <label>Дата начала (ISO, напр. 2025-12-31T10:00:00Z)</label>
      <input id="startAt" />
    </div>
    <div>
      <label>Дата завершения (ISO)</label>
      <input id="endAt" />
    </div>
  </div>

  <div style="margin-top:12px">
    <label>Каналы (JSON массив: [{ "id":"@channel", "title":"...", "url":"https://t.me/..." }])</label>
    <textarea id="channels" rows="4">[]</textarea>
  </div>

  <div class="actions">
    <button onclick="save()">Сохранить</button>
    <button onclick="startRun()">Запустить</button>
    <button class="danger" onclick="draw()">Провести розыгрыш</button>
    <button onclick="refresh()">Обновить</button>
  </div>

  <div id="stats" style="margin-top:14px"></div>
  <div id="winner" style="margin-top:14px"></div>

  <h3 style="margin-top:18px">Участники</h3>
  <div id="table"></div>
</div>

<script>
async function api(path, method="GET", body){
  const secret = document.getElementById("secret").value;
  const res = await fetch("/admin/api" + path, {
    method,
    headers: {
      "Content-Type":"application/json",
      "X-Admin-Secret": secret
    },
    body: body ? JSON.stringify(body) : undefined
  });
  if(!res.ok){ alert("Ошибка: " + await res.text()); throw new Error("HTTP "+res.status); }
  return res.json();
}

async function refresh(){
  const data = await api("/state");
  document.getElementById("startAt").value = data.config.startAt || "";
  document.getElementById("endAt").value = data.config.endAt || "";
  document.getElementById("channels").value = JSON.stringify(data.config.channels, null, 2);

  document.getElementById("stats").innerHTML =
    "<b>Статус:</b> " + (data.config.isRunning ? "Запущен" : "Остановлен") +
    " · <b>Участников:</b> " + data.countParticipants +
    " · <b>Всего билетов:</b> " + data.totalTickets;

  document.getElementById("winner").innerHTML =
    data.config.winnerTgId ? ("<b>Победитель:</b> " + data.config.winnerTgId + " · " + (data.config.winnerAt || "")) : "<b>Победитель:</b> —";

  const rows = data.participants.map(p => \`
    <tr>
      <td>\${p.tgId}</td>
      <td>\${p.username || ""}</td>
      <td>\${(p.firstName||"") + " " + (p.lastName||"")}</td>
      <td>\${p.tickets}</td>
      <td>\${p.invitedByTgId || ""}</td>
      <td>\${p.joinedAt}</td>
    </tr>\`).join("");

  document.getElementById("table").innerHTML = \`
    <table>
      <thead><tr>
        <th>TG ID</th><th>username</th><th>Имя</th><th>Билеты</th><th>Пригласил</th><th>Дата</th>
      </tr></thead>
      <tbody>\${rows}</tbody>
    </table>\`;
}

async function save(){
  const startAt = document.getElementById("startAt").value || null;
  const endAt = document.getElementById("endAt").value || null;
  let channels = [];
  try{ channels = JSON.parse(document.getElementById("channels").value || "[]"); }catch(e){ alert("Неверный JSON каналов"); return; }
  await api("/config", "POST", { startAt, endAt, channels });
  await refresh();
}

async function startRun(){
  await api("/run", "POST", {});
  await refresh();
}

async function draw(){
  const data = await api("/draw", "POST", {});
  alert(data.winner ? ("Победитель: " + data.winner.tgId) : "Нет участников");
  await refresh();
}

refresh();
</script>
</body>
</html>`);
});

adminRouter.get("/api/state", adminAuth, async (req, res) => {
  const cfg = await getConfig();
  const participants = await prisma.participant.findMany({ orderBy: { joinedAt: "desc" } });
  const countParticipants = await prisma.participant.count();
  const totalTicketsAgg = await prisma.participant.aggregate({ _sum: { tickets: true } });

  res.json({
    ok: true,
    config: {
      startAt: cfg.startAt?.toISOString() || null,
      endAt: cfg.endAt?.toISOString() || null,
      isRunning: cfg.isRunning,
      channels: JSON.parse(cfg.channelsJson || "[]"),
      winnerTgId: cfg.winnerTgId || null,
      winnerAt: cfg.winnerAt?.toISOString() || null
    },
    countParticipants,
    totalTickets: totalTicketsAgg._sum.tickets || 0,
    participants: participants.map((p) => ({ ...p, joinedAt: p.joinedAt.toISOString() }))
  });
});

adminRouter.post("/api/config", adminAuth, express.json(), async (req, res) => {
  const { startAt, endAt, channels } = req.body || {};
  const cfg = await getConfig();
  await prisma.giveawayConfig.update({
    where: { id: cfg.id },
    data: {
      startAt: startAt ? new Date(startAt) : null,
      endAt: endAt ? new Date(endAt) : null,
      channelsJson: JSON.stringify(Array.isArray(channels) ? channels : [])
    }
  });
  res.json({ ok: true });
});

adminRouter.post("/api/run", adminAuth, async (req, res) => {
  const cfg = await getConfig();
  await prisma.giveawayConfig.update({
    where: { id: cfg.id },
    data: { isRunning: true, winnerTgId: null, winnerAt: null }
  });
  res.json({ ok: true });
});

adminRouter.post("/api/draw", adminAuth, async (req, res) => {
  const cfg = await getConfig();
  const winner = await drawWinnerWeightedByTickets();
  if (!winner) return res.json({ ok: true, winner: null });

  await prisma.giveawayConfig.update({
    where: { id: cfg.id },
    data: { winnerTgId: winner.tgId, winnerAt: new Date() }
  });

  const winnerName = winner.username ? `@${winner.username}` : (winner.firstName || winner.tgId);

  await notifyAll(`🎉 Розыгрыш завершён!\n\nПобедитель: ${winnerName}\n\nСпасибо за участие!`);
  res.json({ ok: true, winner });
});
