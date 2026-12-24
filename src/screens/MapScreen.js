import React, { useEffect, useRef, useState } from "react";
import { View, ScrollView, Text, Switch } from "react-native";
import MapView, { Marker } from "react-native-maps";
import { listenOptions } from "../services/optionsService";
import { listenPresence } from "../services/presenceService";
import { useOnline } from "../offline";
import SitePlan, { typeColor } from "../components/SitePlan";
import SyncBanner from "../components/SyncBanner";
import { s, colors } from "../styles";
import { ago } from "../utils/pay";

const STALE_MS = 30 * 60 * 1000;
const PIN = { site: "orange", worker: "blue", supervisor: "green" };

// Online: real map. Offline (or switch on): scaled site plan that needs no map tiles.
export default function MapScreen({ route }) {
  const { onlyIds } = route.params || {};
  const online = useOnline();
  const mapRef = useRef(null);
  const [forcePlan, setForcePlan] = useState(false);
  const [sites, setSites] = useState([]);
  const [people, setPeople] = useState([]);

  useEffect(() => listenOptions("sites", setSites), []);
  useEffect(() => listenPresence(setPeople), []);

  const points = [
    ...sites.map((x) => ({ key: "s" + x.id, type: "site", name: x.name, lat: x.lat, lng: x.lng })),
    ...people
      .filter((p) => p.lat != null && (!onlyIds || onlyIds.includes(p.personId)))
      .map((p) => ({
        key: "p" + p.personId, type: p.kind, name: p.name, lat: p.lat, lng: p.lng,
        updatedAt: p.updatedAt, clockedIn: p.clockedIn, siteName: p.siteName, job: p.job,
        stale: Date.now() - (p.updatedAt || 0) > STALE_MS,
      })),
  ].filter((p) => p.lat != null && p.lng != null);

  const showMap = online && !forcePlan;

  useEffect(() => {
    if (!showMap || !points.length) return;
    const t = setTimeout(() => mapRef.current?.fitToCoordinates(
      points.map((p) => ({ latitude: p.lat, longitude: p.lng })),
      { edgePadding: { top: 60, right: 60, bottom: 60, left: 60 }, animated: true }
    ), 500);
    return () => clearTimeout(t);
  }, [showMap, points.length]);

  const first = points[0] || { lat: 3.139, lng: 101.6869 };   // Kuala Lumpur if nothing yet

  return (
    <View style={s.screen}>
      <SyncBanner />
      <ScrollView contentContainerStyle={s.pad}>
        <View style={[s.between, { marginBottom: 8 }]}>
          <Text style={s.sub}>{showMap ? "Online map" : "Offline site plan"}</Text>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Text style={{ marginRight: 6 }}>Site plan view</Text>
            <Switch value={forcePlan || !online} disabled={!online} onValueChange={setForcePlan} />
          </View>
        </View>

        {showMap ? (
          <MapView
            ref={mapRef}
            style={{ height: 340, borderRadius: 4 }}
            initialRegion={{ latitude: first.lat, longitude: first.lng, latitudeDelta: 0.01, longitudeDelta: 0.01 }}
          >
            {points.map((p) => (
              <Marker
                key={p.key}
                coordinate={{ latitude: p.lat, longitude: p.lng }}
                title={p.name}
                description={p.type === "site" ? "Construction site" : `${p.job || p.type} · seen ${ago(p.updatedAt)}`}
                pinColor={PIN[p.type]}
                opacity={p.stale ? 0.5 : 1}
              />
            ))}
          </MapView>
        ) : (
          <SitePlan points={points} />
        )}

        <View style={{ flexDirection: "row", marginTop: 8 }}>
          {["site", "worker", "supervisor"].map((t) => (
            <View key={t} style={{ flexDirection: "row", alignItems: "center", marginRight: 16 }}>
              <View style={{ width: 12, height: 12, borderRadius: t === "site" ? 2 : 6, backgroundColor: typeColor(t), marginRight: 4 }} />
              <Text style={{ color: colors.steel }}>{t}</Text>
            </View>
          ))}
        </View>

        <Text style={s.h}>People</Text>
        {!points.some((p) => p.type !== "site") && <Text style={s.empty}>No worker or supervisor locations yet.</Text>}
        {points.filter((p) => p.type !== "site").map((p) => (
          <View key={p.key} style={[s.row, p.stale && s.rowResigned]}>
            <Text style={s.title}>{p.name} · {p.type}{p.job ? ` · ${p.job}` : ""}</Text>
            <Text style={s.sub}>
              {p.clockedIn ? `Clocked in at ${p.siteName || "site"}` : "Not clocked in"} · seen {ago(p.updatedAt)}
            </Text>
          </View>
        ))}
        <Text style={s.sub}>
          Positions are the last ones received. Offline phones send theirs when they get a connection again.
        </Text>
      </ScrollView>
    </View>
  );
}
