import React, { useState } from "react";
import { View, Text } from "react-native";
import { colors } from "../styles";

const TYPE_COLORS = { site: "#E8590C", worker: "#1C7ED6", supervisor: "#2B8A3E" };
export const typeColor = (t) => TYPE_COLORS[t] || colors.steel;

// Offline "site plan": no map tiles needed. Plots latitude/longitude on a scaled grid.
export default function SitePlan({ points, height = 320 }) {
  const [w, setW] = useState(0);
  const pts = points.filter((p) => p.lat != null && p.lng != null);
  let body = null;

  if (w && pts.length) {
    const lat0 = pts.reduce((a, p) => a + p.lat, 0) / pts.length;
    const kx = Math.cos((lat0 * Math.PI) / 180);
    const lats = pts.map((p) => p.lat), lngs = pts.map((p) => p.lng);
    const minLat = Math.min(...lats), maxLat = Math.max(...lats), minLng = Math.min(...lngs);
    const spanX = Math.max((Math.max(...lngs) - minLng) * kx, 0.0004);
    const spanY = Math.max(maxLat - minLat, 0.0004);
    const pad = 36;
    const scale = Math.min((w - 2 * pad) / spanX, (height - 2 * pad) / spanY); // px per degree
    const offX = (w - spanX * scale) / 2, offY = (height - spanY * scale) / 2;
    const mPerPx = 111320 / scale;
    const nice = [10, 50, 100, 250, 500, 1000, 5000, 10000].filter((m) => m / mPerPx <= w / 3).pop() || 10;

    body = (
      <>
        {[1, 2, 3].map((i) => (
          <View key={"v" + i} style={{ position: "absolute", left: (w / 4) * i, top: 0, bottom: 0, width: 1, backgroundColor: colors.line }} />
        ))}
        {[1, 2, 3].map((i) => (
          <View key={"h" + i} style={{ position: "absolute", top: (height / 4) * i, left: 0, right: 0, height: 1, backgroundColor: colors.line }} />
        ))}
        {pts.map((p) => {
          const x = offX + (p.lng - minLng) * kx * scale;
          const y = offY + (maxLat - p.lat) * scale;
          const isSite = p.type === "site";
          return (
            <View key={p.key} style={{ position: "absolute", left: x - 45, top: y - 8, width: 90, alignItems: "center" }}>
              <View style={{
                width: isSite ? 16 : 12, height: isSite ? 16 : 12, borderRadius: isSite ? 2 : 8,
                backgroundColor: typeColor(p.type), opacity: p.stale ? 0.4 : 1,
                borderWidth: 2, borderColor: "#fff",
              }} />
              <Text numberOfLines={1} style={{ fontSize: 11, color: colors.steel }}>{p.name}</Text>
            </View>
          );
        })}
        <View style={{ position: "absolute", left: 10, bottom: 8 }}>
          <View style={{ width: nice / mPerPx, height: 4, backgroundColor: colors.steel }} />
          <Text style={{ fontSize: 11 }}>{nice >= 1000 ? `${nice / 1000} km` : `${nice} m`}</Text>
        </View>
        <Text style={{ position: "absolute", right: 8, top: 4, fontSize: 11 }}>N ↑</Text>
      </>
    );
  }

  return (
    <View
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={{ height, backgroundColor: "#F3F2EE", borderWidth: 1, borderColor: colors.line, borderRadius: 4, overflow: "hidden" }}
    >
      {body || <Text style={{ textAlign: "center", marginTop: height / 2 - 10, color: colors.muted }}>No locations recorded yet.</Text>}
    </View>
  );
}
