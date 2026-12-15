import { apiRequest } from '../../../shared/api/client.js';
import { useState, useEffect } from 'react';
export const money = (n) => Number(n).toLocaleString('vi-VN') + ' ₫';
export const date = (d) =>
  new Date(d).toLocaleString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    dateStyle: 'short',
    timeStyle: 'short',
  });

export async function api(path, body, key) {
  const { data } = await apiRequest(path, {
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
  return data;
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
