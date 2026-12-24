import React, { useEffect, useState } from "react";
import { View, ScrollView, Text } from "react-native";
import { listenWorkLogs, listenSupervisorRecords } from "../services/recordService";
import { listenPresence } from "../services/presenceService";
import SyncBanner from "../components/SyncBanner";
import { MenuButton, SignOutButton } from "../components/Menu";
import { useProfile } from "../ProfileContext";
import { s } from "../styles";
import { ymd, calcHours, ago } from "../utils/pay";

// Read-only overview of today's activity and productivity
export default function ManagerHome({ navigation }) {
  const { profile } = useProfile();
  const today = ymd(new Date());
  const [logs, setLogs] = useState([]);
  const [recs, setRecs] = useState([]);
  const [presence, setPresence] = useState([]);

  useEffect(() => listenWorkLogs(setLogs), []);
  useEffect(() => listenSupervisorRecords(setRecs), []);
  useEffect(() => listenPresence(setPresence), []);

  const todayLogs = logs.filter((l) => l.date === today);
  const recsToday = recs.filter((r) => r.date === today);
  const onSite = presence.filter((p) => p.kind === "worker" && p.clockedIn);
  const hoursToday = todayLogs.reduce(
    (a, l) => a + (l.endTime ? l.hoursWorked || 0 : calcHours(new Date(l.startTime), new Date())), 0);

  const assigned = new Set(recsToday.flatMap((r) => r.workerIds || []));
  const unassigned = [...new Map(todayLogs.map((l) => [l.workerId, l.workerName])).entries()]
    .filter(([id]) => !assigned.has(id));

  return (
    <View style={s.screen}>
      <SyncBanner />
      <ScrollView contentContainerStyle={s.pad}>
        <Text style={s.h}>Manager · {profile.name}</Text>
        <View style={s.stats}>
          <View style={s.stat}><Text style={s.statNum}>{onSite.length}</Text><Text style={s.sub}>Workers on site</Text></View>
          <View style={s.stat}><Text style={s.statNum}>{hoursToday.toFixed(1)}</Text><Text style={s.sub}>Hours today</Text></View>
          <View style={s.stat}><Text style={s.statNum}>{recsToday.length}</Text><Text style={s.sub}>Supervisors on duty</Text></View>
        </View>

        <Text style={s.h}>Supervisor activity today</Text>
        {!recsToday.length && <Text style={s.empty}>No supervisor has registered a team today.</Text>}
        {recsToday.map((r) => (
          <View key={r.id} style={s.row}>
            <Text style={s.title}>{r.supervisorName}{r.job ? ` · ${r.job}` : ""}</Text>
            <Text style={s.sub}>{r.locationInCharge} · {(r.workerIds || []).length} workers</Text>
            <Text style={s.sub}>{(r.workerNames || []).join(", ")}</Text>
          </View>
        ))}

        <Text style={s.h}>Workers on site</Text>
        {!onSite.length && <Text style={s.empty}>Nobody is clocked in.</Text>}
        {onSite.map((p) => (
          <View key={p.personId} style={s.row}>
            <Text style={s.title}>{p.name}{p.job ? ` · ${p.job}` : ""}</Text>
            <Text style={s.sub}>{p.siteName} · seen {ago(p.updatedAt)}</Text>
          </View>
        ))}

        {!!unassigned.length && (
          <>
            <Text style={s.h}>Working without a supervisor today</Text>
            {unassigned.map(([id, name]) => (
              <View key={id} style={s.row}><Text style={s.title}>{name}</Text></View>
            ))}
          </>
        )}

        <MenuButton label="Productivity reports" onPress={() => navigation.navigate("Reports")} />
        <MenuButton label="Site map" onPress={() => navigation.navigate("Map")} />
        <SignOutButton />
      </ScrollView>
    </View>
  );
}
