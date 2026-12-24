import React, { useEffect, useState } from "react";
import { ScrollView, View, Text, TouchableOpacity, Switch, Alert } from "react-native";
import { listenPeople } from "../services/peopleService";
import { listenOptions } from "../services/optionsService";
import { addManualLog, listenWorkLogs, deleteLog } from "../services/recordService";
import { needOnline } from "../offline";
import PickerField from "../components/PickerField";
import Dropdown from "../components/Dropdown";
import { s } from "../styles";
import { merge, calcHours, calcPay, hmFromIso, money } from "../utils/pay";

// Admin: enter or review work logs by hand (workers also create logs by clocking in).
export default function WorkLogScreen() {
  const [workers, setWorkers] = useState([]);
  const [sites, setSites] = useState([]);
  const [logs, setLogs] = useState([]);
  const [showResigned, setShowResigned] = useState(false);
  const [workerId, setWorkerId] = useState(null);
  const [siteId, setSiteId] = useState(null);
  const [date, setDate] = useState(new Date());
  const [start, setStart] = useState(new Date(new Date().setHours(8, 0, 0, 0)));
  const [end, setEnd] = useState(new Date(new Date().setHours(17, 0, 0, 0)));

  useEffect(() => listenPeople("workers", true, setWorkers), []);
  useEffect(() => listenOptions("sites", setSites), []);
  useEffect(() => listenWorkLogs(setLogs), []);

  const active = workers.filter((w) => w.status === "active");
  const activeIds = new Set(active.map((w) => w.id));
  const visible = showResigned ? logs : logs.filter((l) => activeIds.has(l.workerId));
  const worker = active.find((w) => w.id === workerId);
  const hours = calcHours(merge(date, start), merge(date, end));

  const save = async () => {
    const site = sites.find((x) => x.id === siteId);
    if (!worker) return alert("Choose a worker.");
    if (!site) return alert("Choose a location.");
    if (hours <= 0) return alert("End time must be after start time.");
    if (!(await needOnline())) return;
    try { await addManualLog(worker, site, date, start, end); alert("Log saved."); }
    catch (e) { alert(e.message); }
  };

  const del = (l) =>
    Alert.alert("Delete this log?", `${l.workerName} on ${l.date}`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: async () => { if (await needOnline()) deleteLog(l.id); } },
    ]);

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad}>
      <Text style={s.h}>New work log</Text>
      <Dropdown
        label="Worker"
        options={active.map((w) => ({ id: w.id, label: w.name, sub: w.job }))}
        value={workerId}
        onChange={setWorkerId}
        placeholder="Choose a worker"
      />
      <Dropdown
        label="Work location"
        options={sites.map((x) => ({ id: x.id, label: x.name }))}
        value={siteId}
        onChange={setSiteId}
        placeholder="Choose a site"
      />
      <PickerField label="Date" mode="date" value={date} onChange={setDate} />
      <PickerField label="Start time" mode="time" value={start} onChange={setStart} />
      <PickerField label="End time" mode="time" value={end} onChange={setEnd} />
      <Text style={[s.title, { marginBottom: 10 }]}>
        {hours.toFixed(2)} hours · Pay {money(worker ? calcPay(hours, worker.hourlyRate) : 0)}
      </Text>
      <TouchableOpacity style={s.btn} onPress={save}>
        <Text style={s.btnText}>Save work log</Text>
      </TouchableOpacity>

      <View style={[s.between, { marginTop: 10 }]}>
        <Text style={s.h}>Logs</Text>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Text style={{ marginRight: 6 }}>Show resigned</Text>
          <Switch value={showResigned} onValueChange={setShowResigned} />
        </View>
      </View>
      {!visible.length && <Text style={s.empty}>No logs yet.</Text>}
      {visible.slice(0, 100).map((l) => (
        <TouchableOpacity key={l.id} onLongPress={() => del(l)} style={[s.row, !activeIds.has(l.workerId) && s.rowResigned]}>
          <View style={s.between}>
            <Text style={s.title}>{l.workerName} · {l.job}</Text>
            <Text style={s.title}>{l.endTime ? money(l.pay) : "On shift"}</Text>
          </View>
          <Text style={s.sub}>
            {l.date} · {hmFromIso(l.startTime)}–{l.endTime ? hmFromIso(l.endTime) : "…"} ({(l.hoursWorked || 0).toFixed(2)} h)
          </Text>
          <Text style={s.sub}>{l.workLocation}{l.source === "attendance" ? " · clocked in by worker" : ""}</Text>
        </TouchableOpacity>
      ))}
      {!!visible.length && <Text style={s.sub}>Long-press a log to delete it. Showing the latest 100.</Text>}
    </ScrollView>
  );
}
