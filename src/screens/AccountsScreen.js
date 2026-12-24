import React, { useEffect, useState } from "react";
import { ScrollView, View, Text, TextInput, TouchableOpacity, Alert } from "react-native";
import { listenUsers, createAccount, removeAccessDoc } from "../services/userService";
import { listenPeople } from "../services/peopleService";
import { needOnline } from "../offline";
import Dropdown from "../components/Dropdown";
import { s } from "../styles";

const ROLES = [
  { id: "admin", label: "Admin" },
  { id: "manager", label: "Project / construction manager" },
  { id: "supervisor", label: "Supervisor" },
  { id: "worker", label: "Worker" },
];

export default function AccountsScreen() {
  const [users, setUsers] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [sups, setSups] = useState([]);
  const [role, setRole] = useState(null);
  const [personId, setPersonId] = useState(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => listenUsers(setUsers), []);
  useEffect(() => listenPeople("workers", false, setWorkers), []);
  useEffect(() => listenPeople("supervisors", false, setSups), []);

  const needsPerson = role === "worker" || role === "supervisor";
  const pool = role === "worker" ? workers : sups;

  const create = async () => {
    if (!role) return alert("Choose a role.");
    if (needsPerson && !personId) return alert(`Choose which ${role} this login belongs to.`);
    const person = pool.find((p) => p.id === personId);
    const finalName = needsPerson ? person?.name : name.trim();
    if (!finalName) return alert("Enter a name.");
    if (!email.trim() || password.length < 6) return alert("Enter an email and a password of 6+ characters.");
    if (!(await needOnline())) return;
    try {
      await createAccount({ name: finalName, email: email.trim(), password, role, personId: needsPerson ? personId : null });
      setName(""); setEmail(""); setPassword(""); setPersonId(null);
      alert("Account created. Share the email and password with the person.");
    } catch (e) { alert(e.message); }
  };

  const remove = (u) =>
    Alert.alert("Remove access?", `${u.name} will no longer be able to use the app (their login email stays in Firebase).`, [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: async () => { if (await needOnline()) removeAccessDoc(u.id); } },
    ]);

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad}>
      <Text style={s.h}>Create a login</Text>
      <Dropdown label="Role" options={ROLES} value={role} onChange={(r) => { setRole(r); setPersonId(null); }} />
      {needsPerson ? (
        <Dropdown
          label={role === "worker" ? "Which worker?" : "Which supervisor?"}
          options={pool.map((p) => ({ id: p.id, label: p.name, sub: p.job }))}
          value={personId}
          onChange={setPersonId}
          placeholder="Add them under Workers / Supervisors first"
        />
      ) : (
        <>
          <Text style={s.label}>Name</Text>
          <TextInput style={s.input} value={name} onChangeText={setName} />
        </>
      )}
      <Text style={s.label}>Email</Text>
      <TextInput style={s.input} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
      <Text style={s.label}>Password</Text>
      <TextInput style={s.input} value={password} onChangeText={setPassword} secureTextEntry />
      <TouchableOpacity style={s.btn} onPress={create}>
        <Text style={s.btnText}>Create login</Text>
      </TouchableOpacity>

      <Text style={s.h}>Accounts</Text>
      {users.map((u) => (
        <View key={u.id} style={s.row}>
          <View style={s.between}>
            <View style={{ flex: 1 }}>
              <Text style={s.title}>{u.name}</Text>
              <Text style={s.sub}>{u.role} · {u.email}</Text>
            </View>
            <TouchableOpacity onPress={() => remove(u)}><Text style={s.link}>Remove</Text></TouchableOpacity>
          </View>
        </View>
      ))}
    </ScrollView>
  );
}
