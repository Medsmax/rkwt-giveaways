import TelegramBot from "node-telegram-bot-api";
import { prisma } from "./db.js";

export const bot = new TelegramBot(process.env.BOT_TOKEN, { polling: true });

function webAppKeyboard(webAppUrl) {
  return {
    reply_markup: {
      inline_keyboard: [[{ text: "Участвовать", web_app: { url: webAppUrl } }]]
    }
  };
}

bot.onText(/\/start(?:\s+(.+))?/, async (msg) => {
  const webAppUrl = process.env.WEBAPP_URL;
  const text =
    "Мини-приложение «Розыгрыши РКВТ»\n\nНажмите «Участвовать», чтобы открыть розыгрыш.";
  await bot.sendMessage(msg.chat.id, text, webAppKeyboard(webAppUrl));
});

bot.onText(/\/admin/, async (msg) => {
  const text =
    "Админка открывается в браузере по ссылке:\n" +
    `${process.env.BACKEND_PUBLIC_URL}/admin\n\n` +
    "Пароль/секрет задаётся в ADMIN_SECRET (в Render ENV).";
  await bot.sendMessage(msg.chat.id, text);
});

export async function notifyAll(text) {
  const all = await prisma.participant.findMany({ select: { tgId: true } });
  for (const p of all) {
    try {
      await bot.sendMessage(p.tgId, text);
    } catch (e) {}
  }
}

export async function checkSubscription(tgId, channelId) {
  try {
    const member = await bot.getChatMember(channelId, tgId);
    const status = member?.status;
    return ["creator", "administrator", "member"].includes(status);
  } catch (e) {
    return false;
  }
}
