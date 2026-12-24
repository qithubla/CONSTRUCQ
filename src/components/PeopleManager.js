import React, { useEffect, useRef, useState } from "react";
import { ScrollView, View, Text, TextInput, TouchableOpacity, Switch, Alert } from "react-native";
import {
  addPerson, updatePerson, listenPeople, resignPerson, reactivatePerson,
} from "../services/peopleService";
import { listenOptions } from "../services/optionsService";
import { needOnline } from "../offline";
import Dropdown from "./Dropdown";
import { s } from "../styles";
import { money } from "../utils/pay";

// Admin screen for workers (hourly rate) and supervisors (daily pay). Add, edit, resign.
export default function PeopleManager({ col, isWorker }) {
  const scroller = useRef(null);
  const [people, setPeople] = useState([]);
  const [roles, setRoles] = useState([]);
  const [showResigned, setShowResigned] = useState(false);
  const [editId, setEditId] = useState(null);
  const [name, setName] = useState("");
  const [job, setJob] = useState(null);
  const [pay, setPay] = useState("");
  const noun = isWorker ? "worker" : "supervisor";

  useEffect(() => listenPeople(col, showResigned, setPeople), [col, showResigned]);
  useEffect(() => listenOptions("jobRoles", setRoles), []);

  const reset = () => { setEditId(null); setName(""); setJob(null); setPay(""); };

  const save = async () => {
    if (!name.trim()) return alert("Enter a name.");
    if (!job) return alert("Choose a job role.");
    if (pay === "" || isNaN(Number(pay)) || Number(pay) < 0) return alert("Enter a valid pay amount.");
    if (!(await needOnline())) return;
    const data = isWorker
      ? { name: name.trim(), job, hourlyRate: Number(pay) }
      : { name: name.trim(), job, dailyPay: Number(pay) };
    try {
      if (editId) await updatePerson(col, editId, data);
      else await addPerson(col, data);
      reset();
    } catch (e) { alert(e.message); }
  };

  const edit = (p) => {
    setEditId(p.id); setName(p.name); setJob(p.job || null);
    setPay(String(isWorker ? p.hourlyRate ?? "" : p.dailyPay ?? ""));
    scroller.current?.scrollTo({ y: 0, animated: true });
  };

  const resign = (p) =>
    Alert.alert("Mark as resigned?", `${p.name} will be hidden from lists. Past records are kept.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Mark resigned", style: "destructive", onPress: async () => { if (await needOnline()) resignPerson(col, p.id); } },
    ]);

  return (
    <ScrollView ref={scroller} style={s.screen} contentContainerStyle={s.pad}>
      <Text style={s.h}>{editId ? `Edit ${noun}` : `Add ${noun}`}</Text>
      <TextInput style={s.input} placeholder="Full name" value={name} onChangeText={setName} />
      <Dropdown
        label="Job role"
        options={roles.map((r) => ({ id: r.name, label: r.name }))}
        value={job}
        onChange={setJob}
        placeholder={roles.length ? "Choose a role" : "Add roles under Dropdown options first"}
      />
      <TextInput
        style={s.input}
        placeholder={isWorker ? "Hourly rate (RM)" : "Daily pay (RM)"}
        value={pay}
        onChangeText={setPay}
        keyboardType="decimal-pad"
      />
      <TouchableOpacity style={s.btn} onPress={save}>
        <Text style={s.btnText}>{editId ? `Update ${noun}` : `Save ${noun}`}</Text>
      </TouchableOpacity>
      {editId && (
        <TouchableOpacity style={s.btnDark} onPress={reset}>
          <Text style={s.btnDarkText}>Cancel edit</Text>
        </TouchableOpacity>
      )}

      <View style={[s.between, { marginTop: 10 }]}>
        <Text style={s.h}>{isWorker ? "Workers" : "Supervisors"}</Text>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Text style={{ marginRight: 6 }}>Show resigned</Text>
          <Switch value={showResigned} onValueChange={setShowResigned} />
        </View>
      </View>

      {!people.length && <Text style={s.empty}>Nothing to show yet.</Text>}
      {people.map((p) => {
        const gone = p.status === "resigned";
        return (
          <View key={p.id} style={[s.row, gone && s.rowResigned]}>
            <View style={s.between}>
              <View style={{ flex: 1 }}>
                <Text style={s.title}>{p.name}{gone ? " (resigned)" : ""}</Text>
                <Text style={s.sub}>
                  {p.job || "No role"} · {isWorker ? `${money(p.hourlyRate)}/hr` : `${money(p.dailyPay)}/day`}
                </Text>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <TouchableOpacity onPress={() => edit(p)}><Text style={s.linkBlue}>Edit</Text></TouchableOpacity>
                <TouchableOpacity style={{ marginTop: 8 }} onPress={() => (gone ? reactivatePerson(col, p.id) : resign(p))}>
                  <Text style={gone ? s.linkOk : s.link}>{gone ? "Reactivate" : "Resign"}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}
