import { initDataHeader } from "./tg";

const BACKEND = import.meta.env.VITE_BACKEND_URL;

async function request(path, options = {}) {
  const headers = {
    ...(options.headers || {}),
    ...initDataHeader(),
    "Content-Type": "application/json"
  };

  const res = await fetch(`${BACKEND}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok && data.ok !== false, status: res.status, data };
}

export const api = {
  state: () => request("/api/state", { method: "GET" }),
  join: () => request("/api/join", { method: "POST", body: "{}" }),
  checkSubscription: () => request("/api/check-subscription", { method: "POST", body: "{}" })
};
