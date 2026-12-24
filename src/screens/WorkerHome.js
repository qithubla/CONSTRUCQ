import React, { useEffect, useState } from "react";
import { View, ScrollView, Text, TouchableOpacity } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { listenPerson } from "../services/peopleService";
import { listenOptions } from "../services/optionsService";
import { listenMyLogs, listenAssignment, startShift, endShift } from "../services/recordService";
import { getCoords, confirmFar } from "../utils/geo";
import Dropdown from "../components/Dropdown";
import TrackingToggle from "../components/TrackingToggle";
import SyncBanner from "../components/SyncBanner";
import { SignOutButton } from "../components/Menu";
import { useProfile } from "../ProfileContext";
import { s } from "../styles";
import { ymd, monthKey, money, hmFromIso, distanceM } from "../utils/pay";

export default function WorkerHome() {
  const { profile } = useProfile();
  const pid = profile.personId;
  const today = ymd(new Date());
  const OPEN_KEY = `openLog:${pid}`;

  const [worker, setWorker] = useState(null);
  const [sites, setSites] = useState([]);
  const [logs, setLogs] = useState([]);
  const [assign, setAssign] = useState(null);
  const [open, setOpen] = useState(null);     // current shift (stored on the phone so it works offline)
  const [siteId, setSiteId] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (pid) return listenPerson("workers", pid, setWorker); }, [pid]);
  useEffect(() => listenOptions("sites", setSites), []);
  useEffect(() => { if (pid) return listenMyLogs(pid, setLogs); }, [pid]);
  useEffect(() => { if (pid) return listenAssignment(pid, today, setAssign); }, [pid, today]);
  useEffect(() => {
    AsyncStorage.getItem(OPEN_KEY).then((v) => v && setOpen(JSON.parse(v)));
  }, [OPEN_KEY]);
  useEffect(() => { if (!siteId && assign?.siteId) setSiteId(assign.siteId); }, [assign]);

  if (!pid) return <Text style={s.empty}>Your login is not linked to a worker record yet. Ask your admin.</Text>;
  if (!worker) return <Text style={s.empty}>Loading your record…</Text>;
  if (worker.status === "resigned") return <Text style={s.empty}>Your record is marked as resigned.</Text>;

  const mk = monthKey();
  const month = logs.filter((l) => l.date.startsWith(mk) && l.endTime);
  const gross = month.reduce((a, l) => a + (l.pay || 0), 0);
  const hours = month.reduce((a, l) => a + (l.hoursWorked || 0), 0);
  const days = new Set(month.map((l) => l.date)).size;

  const clockIn = async () => {
    const site = sites.find((x) => x.id === siteId);
    if (!site) return alert("Choose the site you are working at.");
    setBusy(true);
    try {
      const c = await getCoords();
      if (c && site.lat != null) {
        const d = distanceM({ lat: c.latitude, lng: c.longitude }, { lat: site.lat, lng: site.lng });
        if (d > 500 && !(await confirmFar(d))) return;
      }
      const o = await startShift(worker, site, c);
      await AsyncStorage.setItem(OPEN_KEY, JSON.stringify(o));
      setOpen(o);
    } finally { setBusy(false); }
  };

  const clockOut = async () => {
    setBusy(true);
    try {
      const c = await getCoords();
      await endShift(open, worker, c);
      await AsyncStorage.removeItem(OPEN_KEY);
      setOpen(null);
    } finally { setBusy(false); }
  };

  return (
    <View style={s.screen}>
      <SyncBanner />
      <ScrollView contentContainerStyle={s.pad}>
        <Text style={s.h}>Hello, {worker.name}</Text>
        <Text style={s.sub}>{worker.job} · {money(worker.hourlyRate)}/hr</Text>

        <Text style={s.h}>This month</Text>
        <View style={s.stats}>
          <View style={s.stat}><Text style={s.statNum}>{money(gross)}</Text><Text style={s.sub}>Gross pay</Text></View>
          <View style={s.stat}><Text style={s.statNum}>{hours.toFixed(1)}</Text><Text style={s.sub}>Hours · {days} days</Text></View>
        </View>

        <Text style={s.h}>Your supervisor today</Text>
        <View style={s.row}>
          {assign ? (
            <>
              <Text style={s.title}>{assign.supervisorName}</Text>
              <Text style={s.sub}>{assign.supervisorJob || "Supervisor"} · {assign.siteName}</Text>
            </>
          ) : (
            <Text style={s.sub}>Not assigned yet. Your supervisor will register who they are in charge of.</Text>
          )}
        </View>

        <Text style={s.h}>Attendance</Text>
        {open ? (
          <>
            <View style={s.row}>
              <Text style={s.title}>On shift since {hmFromIso(open.startTime)}</Text>
              <Text style={s.sub}>{open.siteName}</Text>
            </View>
            <TouchableOpacity style={s.btnDark} disabled={busy} onPress={clockOut}>
              <Text style={s.btnDarkText}>{busy ? "Please wait…" : "Clock out"}</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Dropdown
              label="Site"
              options={sites.map((x) => ({ id: x.id, label: x.name }))}
              value={siteId}
              onChange={setSiteId}
              placeholder="Choose your site"
            />
            <TouchableOpacity style={s.btn} disabled={busy} onPress={clockIn}>
              <Text style={s.btnText}>{busy ? "Please wait…" : "Clock in"}</Text>
            </TouchableOpacity>
          </>
        )}

        <TrackingToggle person={worker} kind="worker" clockedIn={!!open} siteName={open?.siteName} />

        <Text style={s.h}>Recent shifts</Text>
        {!logs.length && <Text style={s.empty}>No shifts yet.</Text>}
        {logs.slice(0, 10).map((l) => (
          <View key={l.id} style={s.row}>
            <View style={s.between}>
              <Text style={s.title}>{l.date}</Text>
              <Text style={s.title}>{l.endTime ? money(l.pay) : "On shift"}</Text>
            </View>
            <Text style={s.sub}>
              {hmFromIso(l.startTime)}–{l.endTime ? hmFromIso(l.endTime) : "…"} ({(l.hoursWorked || 0).toFixed(2)} h) · {l.workLocation}
            </Text>
          </View>
        ))}
        <SignOutButton />
      </ScrollView>
    </View>
  );
}
