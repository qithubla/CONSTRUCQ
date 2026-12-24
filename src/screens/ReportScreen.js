import React, { useEffect, useMemo, useState } from "react";
import { ScrollView, View, Text, Switch } from "react-native";
import { listenPeople } from "../services/peopleService";
import { listenWorkLogs, listenSupervisorRecords } from "../services/recordService";
import PickerField from "../components/PickerField";
import SyncBanner from "../components/SyncBanner";
import { s } from "../styles";
import { ymd, money } from "../utils/pay";

// Read-only. Admin and manager only.
export default function ReportScreen() {
  const [workers, setWorkers] = useState([]);
  const [sups, setSups] = useState([]);
  const [logs, setLogs] = useState([]);
  const [recs, setRecs] = useState([]);
  const [showResigned, setShowResigned] = useState(false);
  const [from, setFrom] = useState(new Date(new Date().setDate(1)));
  const [to, setTo] = useState(new Date());

  useEffect(() => listenPeople("workers", true, setWorkers), []);
  useEffect(() => listenPeople("supervisors", true, setSups), []);
  useEffect(() => listenWorkLogs(setLogs), []);
  useEffect(() => listenSupervisorRecords(setRecs), []);

  const f = ymd(from), t = ymd(to);

  const { workerRows, siteRows } = useMemo(() => {
    const ok = new Set(workers.filter((w) => showResigned || w.status === "active").map((w) => w.id));
    const wm = {}, sm = {};
    logs.filter((l) => l.endTime && l.date >= f && l.date <= t && ok.has(l.workerId)).forEach((l) => {
      const m = (wm[l.workerId] ||= { name: l.workerName, job: l.job, days: new Set(), hours: 0, pay: 0 });
      m.days.add(l.date); m.hours += l.hoursWorked || 0; m.pay += l.pay || 0;
      const x = (sm[l.workLocation] ||= { name: l.workLocation, hours: 0, workers: new Set() });
      x.hours += l.hoursWorked || 0; x.workers.add(l.workerId);
    });
    return {
      workerRows: Object.values(wm).sort((a, b) => b.hours - a.hours),
      siteRows: Object.values(sm).sort((a, b) => b.hours - a.hours),
    };
  }, [workers, logs, f, t, showResigned]);

  const supRows = useMemo(() => {
    const ok = new Set(sups.filter((x) => showResigned || x.status === "active").map((x) => x.id));
    const map = {};
    recs.filter((r) => r.date >= f && r.date <= t && ok.has(r.supervisorId)).forEach((r) => {
      const m = (map[r.supervisorId] ||= { name: r.supervisorName, days: 0, pay: 0, team: 0 });
      m.days += 1; m.pay += r.pay || 0; m.team += (r.workerIds || []).length;
    });
    return Object.values(map);
  }, [sups, recs, f, t, showResigned]);

  const total = [...workerRows, ...supRows].reduce((a, r) => a + r.pay, 0);

  return (
    <View style={s.screen}>
      <SyncBanner />
      <ScrollView contentContainerStyle={s.pad}>
        <PickerField label="From" mode="date" value={from} onChange={setFrom} />
        <PickerField label="To" mode="date" value={to} onChange={setTo} />
        <View style={[s.between, { marginBottom: 10 }]}>
          <Text>Include resigned</Text>
          <Switch value={showResigned} onValueChange={setShowResigned} />
        </View>

        <Text style={s.h}>Total payroll: {money(total)}</Text>

        <Text style={s.h}>Worker productivity</Text>
        {!workerRows.length && <Text style={s.empty}>No completed shifts in this period.</Text>}
        {workerRows.map((r) => (
          <View key={r.name + r.job} style={s.row}>
            <View style={s.between}>
              <Text style={s.title}>{r.name} · {r.job}</Text>
              <Text style={s.title}>{money(r.pay)}</Text>
            </View>
            <Text style={s.sub}>{r.days.size} days · {r.hours.toFixed(1)} h · {(r.hours / r.days.size).toFixed(1)} h/day</Text>
          </View>
        ))}

        <Text style={s.h}>Hours by site</Text>
        {siteRows.map((r) => (
          <View key={r.name} style={s.row}>
            <View style={s.between}>
              <Text style={s.title}>{r.name}</Text>
              <Text style={s.title}>{r.hours.toFixed(1)} h</Text>
            </View>
            <Text style={s.sub}>{r.workers.size} different workers</Text>
          </View>
        ))}

        <Text style={s.h}>Supervisors</Text>
        {!supRows.length && <Text style={s.empty}>No supervisor records in this period.</Text>}
        {supRows.map((r) => (
          <View key={r.name} style={s.row}>
            <View style={s.between}>
              <Text style={s.title}>{r.name}</Text>
              <Text style={s.title}>{money(r.pay)}</Text>
            </View>
            <Text style={s.sub}>{r.days} days · avg team {(r.team / r.days).toFixed(1)} workers</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
