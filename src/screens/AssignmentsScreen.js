import React, { useEffect, useState } from "react";
import { ScrollView, View, Text, TouchableOpacity, Switch, Alert } from "react-native";
import { listenPeople } from "../services/peopleService";
import { listenSupervisorRecords, deleteAssignment } from "../services/recordService";
import { needOnline } from "../offline";
import Dropdown from "../components/Dropdown";
import AssignmentForm from "../components/AssignmentForm";
import { s } from "../styles";
import { money } from "../utils/pay";

// Admin: set or correct any supervisor's day (site, workers, pay)
export default function AssignmentsScreen() {
  const [sups, setSups] = useState([]);
  const [recs, setRecs] = useState([]);
  const [supId, setSupId] = useState(null);
  const [showResigned, setShowResigned] = useState(false);

  useEffect(() => listenPeople("supervisors", true, setSups), []);
  useEffect(() => listenSupervisorRecords(setRecs), []);

  const active = sups.filter((x) => x.status === "active");
  const activeIds = new Set(active.map((x) => x.id));
  const sup = active.find((x) => x.id === supId);
  const visible = showResigned ? recs : recs.filter((r) => activeIds.has(r.supervisorId));

  const del = (r) =>
    Alert.alert("Delete this record?", `${r.supervisorName} on ${r.date}`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: async () => { if (await needOnline()) deleteAssignment(r); } },
    ]);

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad}>
      <Text style={s.h}>Supervisor day</Text>
      <Dropdown
        label="Supervisor"
        options={active.map((x) => ({ id: x.id, label: x.name, sub: x.job }))}
        value={supId}
        onChange={setSupId}
        placeholder="Choose a supervisor"
      />
      {sup && <AssignmentForm key={sup.id} supervisor={sup} allowPayEdit />}

      <View style={[s.between, { marginTop: 10 }]}>
        <Text style={s.h}>Records</Text>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Text style={{ marginRight: 6 }}>Show resigned</Text>
          <Switch value={showResigned} onValueChange={setShowResigned} />
        </View>
      </View>
      {!visible.length && <Text style={s.empty}>No records yet.</Text>}
      {visible.slice(0, 100).map((r) => (
        <TouchableOpacity key={r.id} onLongPress={() => del(r)} style={[s.row, !activeIds.has(r.supervisorId) && s.rowResigned]}>
          <View style={s.between}>
            <Text style={s.title}>{r.supervisorName}{r.job ? ` · ${r.job}` : ""}</Text>
            <Text style={s.title}>{money(r.pay)}</Text>
          </View>
          <Text style={s.sub}>{r.date} · {r.locationInCharge}</Text>
          <Text style={s.sub}>In charge of: {(r.workerNames || []).join(", ") || "nobody"}</Text>
        </TouchableOpacity>
      ))}
      {!!visible.length && <Text style={s.sub}>Long-press a record to delete it.</Text>}
    </ScrollView>
  );
}
