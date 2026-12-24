import { useEffect, useState } from "react";
import { Alert } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";

/* ---------- connectivity ---------- */
const online = (s) => !!s.isConnected && s.isInternetReachable !== false;
export const isOnline = async () => online(await NetInfo.fetch());

export const useOnline = () => {
  const [on, setOn] = useState(true);
  useEffect(() => NetInfo.addEventListener((s) => setOn(online(s))), []);
  return on;
};

export const needOnline = async () => {
  if (await isOnline()) return true;
  Alert.alert("You're offline", "This action needs an internet connection.");
  return false;
};

/* ---------- read cache (so screens open offline, even after a restart) ---------- */
export const snapList = (snap) =>
  snap.metadata.fromCache && snap.empty ? null : snap.docs.map((d) => ({ id: d.id, ...d.data() }));

export const cached = (key, subscribe, cb) => {
  let live = false, dead = false;
  AsyncStorage.getItem("c:" + key)
    .then((v) => { if (v && !live && !dead) cb(JSON.parse(v)); })
    .catch(() => {});
  const unsub = subscribe((data) => {
    live = true;
    if (data === null) AsyncStorage.removeItem("c:" + key).catch(() => {});
    else AsyncStorage.setItem("c:" + key, JSON.stringify(data)).catch(() => {});
    cb(data);
  });
  return () => { dead = true; unsub(); };
};

/* ---------- write queue (attendance, pings, assignments survive offline + app restarts) ---------- */
const QKEY = "pendingQueue";
let handlers = {};
let flushing = false;
let lock = Promise.resolve();
const exclusive = (fn) => { const r = lock.then(fn); lock = r.catch(() => {}); return r; };

const readQ = async () => JSON.parse((await AsyncStorage.getItem(QKEY)) || "[]");
const writeQ = (q) => AsyncStorage.setItem(QKEY, JSON.stringify(q));

export const registerHandlers = (h) => { handlers = h; };
export const pendingCount = async () => (await readQ()).length;

// key: a newer item with the same key replaces the older one (e.g. location pings)
export const safeWrite = (type, data, key) =>
  exclusive(async () => {
    let q = await readQ();
    if (key) q = q.filter((x) => x.key !== key);
    q.push({ uid: `${Date.now()}_${Math.random()}`, type, data, key });
    await writeQ(q);
  }).then(() => flushQueue());

const withTimeout = (p, ms = 15000) =>
  Promise.race([p, new Promise((_, rej) => setTimeout(() => rej({ code: "unavailable" }), ms))]);

export const flushQueue = async () => {
  if (flushing) return;
  flushing = true;
  try {
    while (await isOnline()) {
      const item = (await readQ())[0];
      if (!item) break;
      try {
        await withTimeout(handlers[item.type](item.data));
      } catch (e) {
        if (e.code === "unavailable") break;           // still offline: retry later
        console.warn("Dropped queued item:", e.message); // permanent error (e.g. permission)
      }
      await exclusive(async () => writeQ((await readQ()).filter((x) => x.uid !== item.uid)));
    }
  } finally {
    flushing = false;
  }
};
