const p = (n) => String(n).padStart(2, "0");

export const ymd = (d) => `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
export const hm = (d) => `${p(d.getHours())}:${p(d.getMinutes())}`;
export const hmFromIso = (iso) => (iso ? hm(new Date(iso)) : "--:--");
export const monthKey = (d = new Date()) => ymd(d).slice(0, 7);

// Put the chosen time-of-day onto the chosen date
export const merge = (date, time) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate(), time.getHours(), time.getMinutes());

export const calcHours = (start, end) => Math.max(0, (end - start) / 36e5);
export const calcPay = (hours, rate) => +(hours * Number(rate || 0)).toFixed(2);
export const money = (n) => `RM ${Number(n || 0).toFixed(2)}`;

export const distanceM = (a, b) => {
  const R = 6371000, t = (x) => (x * Math.PI) / 180;
  const dLat = t(b.lat - a.lat), dLng = t(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(t(a.lat)) * Math.cos(t(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

export const ago = (ms) => {
  if (!ms) return "never";
  const m = Math.round((Date.now() - ms) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h} h ago` : `${Math.round(h / 24)} d ago`;
};
