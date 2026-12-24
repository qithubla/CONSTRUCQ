import React, { useEffect, useState } from "react";
import { View, Text } from "react-native";
import { useOnline, pendingCount, flushQueue } from "../offline";
import { s } from "../styles";

export default function SyncBanner() {
  const online = useOnline();
  const [n, setN] = useState(0);

  useEffect(() => {
    const tick = async () => setN(await pendingCount());
    tick();
    const t = setInterval(tick, 3000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => { if (online) flushQueue(); }, [online]);

  if (online && !n) return null;
  return (
    <View style={s.banner}>
      <Text style={s.bannerText}>
        {online ? `Syncing ${n} change(s)…` : `Offline${n ? ` · ${n} change(s) waiting to sync` : ""}`}
      </Text>
    </View>
  );
}
