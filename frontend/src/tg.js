export function getTg() {
  return window.Telegram?.WebApp;
}

export function initTg() {
  const tg = getTg();
  if (!tg) return null;
  tg.ready();
  tg.expand();
  return tg;
}

export function initDataHeader() {
  const tg = getTg();
  const initData = tg?.initData || "";
  return { "X-Telegram-Init-Data": initData };
}
