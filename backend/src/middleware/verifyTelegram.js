import crypto from "crypto";

function parseInitData(initData) {
  const params = new URLSearchParams(initData);
  const data = {};
  for (const [k, v] of params.entries()) data[k] = v;
  return data;
}

export function verifyTelegram(req, res, next) {
  const initData = req.headers["x-telegram-init-data"];
  if (!initData) return res.status(401).json({ ok: false, error: "NO_INIT_DATA" });

  const data = parseInitData(initData);
  const hash = data.hash;
  delete data.hash;

  const keys = Object.keys(data).sort();
  const dataCheckString = keys.map((k) => `${k}=${data[k]}`).join("\n");

  const secretKey = crypto
    .createHmac("sha256", "WebAppData")
    .update(process.env.BOT_TOKEN)
    .digest();

  const computedHash = crypto
    .createHmac("sha256", secretKey)
    .update(dataCheckString)
    .digest("hex");

  if (computedHash !== hash) {
    return res.status(401).json({ ok: false, error: "BAD_HASH" });
  }

  req.tg = {
    user: data.user ? JSON.parse(data.user) : null,
    start_param: data.start_param || ""
  };

  next();
}
