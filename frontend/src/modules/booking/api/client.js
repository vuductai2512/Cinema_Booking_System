import { useState, useEffect } from 'react';
export const money = (n) => Number(n).toLocaleString('vi-VN') + ' ₫';
export const date = (d) =>
  new Date(d).toLocaleString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    dateStyle: 'short',
    timeStyle: 'short',
  });
const base = new URL(import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api', window.location.origin);
// Keep session cookies on the same loopback hostname as the Vite page.
const loopback = ['localhost', '127.0.0.1'];
if (import.meta.env.DEV && loopback.includes(base.hostname) && loopback.includes(window.location.hostname)) {
  base.hostname = window.location.hostname;
}
const apiBase = base.href.replace(/\/$/, '');

export async function api(path, body, key) {
  const r = await fetch(apiBase + path, {
    credentials: 'include',
    cache: 'no-store',
    ...(body
      ? {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Cinema-Request': '1',
            'Idempotency-Key': key || crypto.randomUUID(),
          },
          body: JSON.stringify(body),
        }
      : {}),
  });
  const json = await r.json();
  if (!r.ok) throw new Error(json.error?.message || 'Không thể xử lý yêu cầu.');
  return json.data;
}
export function useData(path, poll = false) {
  const [state, set] = useState({});
  const [version, refresh] = useState(0);
  useEffect(() => {
    if (!path) return;
    let active = true,
      running = false;
    async function load() {
      if (running) return;
      running = true;
      try {
        const data = await api(path);
        if (active) set({ path, data, at: Date.now() });
      } catch (e) {
        if (active) set({ path, error: e.message });
      } finally {
        running = false;
      }
    }
    load();
    const timer = poll && setInterval(load, 5000);
    window.addEventListener('focus', load);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener('focus', load);
    };
  }, [path, poll, version]);
  return { ...(state.path === path ? state : {}), reload: () => refresh((n) => n + 1) };
}
