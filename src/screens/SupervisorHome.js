import React, { useEffect, useState } from "react";
import { View, ScrollView, Text, TextInput, TouchableOpacity } from "react-native";
import { listenPerson, updatePerson } from "../services/peopleService";
import { listenOptions } from "../services/optionsService";
import { listenMyRecords } from "../services/recordService";
import { listenPresence } from "../services/presenceService";
import { needOnline } from "../offline";
import Dropdown from "../components/Dropdown";
import AssignmentForm from "../components/AssignmentForm";
import TrackingToggle from "../components/TrackingToggle";
import SyncBanner from "../components/SyncBanner";
import { MenuButton, SignOutButton } from "../components/Menu";
import { useProfile } from "../ProfileContext";
import { s } from "../styles";
import { ymd, ago, money } from "../utils/pay";

export default function SupervisorHome({ navigation }) {
  const { profile } = useProfile();
  const pid = profile.personId;
  const today = ymd(new Date());

  const [me, setMe] = useState(null);
  const [roles, setRoles] = useState([]);
  const [records, setRecords] = useState([]);
  const [presence, setPresence] = useState([]);
  const [job, setJob] = useState(null);
  const [pay, setPay] = useState("");

  useEffect(() => { if (pid) return listenPerson("supervisors", pid, setMe); }, [pid]);
  useEffect(() => listenOptions("jobRoles", setRoles), []);
  useEffect(() => { if (pid) return listenMyRecords(pid, setRecords); }, [pid]);
  useEffect(() => listenPresence(setPresence), []);
  useEffect(() => { if (me) { setJob(me.job || null); setPay(String(me.dailyPay ?? "")); } }, [me?.job, me?.dailyPay]);

  if (!pid) return <Text style={s.empty}>Your login is not linked to a supervisor record yet. Ask your admin.</Text>;
  if (!me) return <Text style={s.empty}>Loading your record…</Text>;
  if (me.status === "resigned") return <Text style={s.empty}>Your record is marked as resigned.</Text>;

  const saveProfile = async () => {
    if (!job) return alert("Choose your role.");
    if (pay === "" || isNaN(Number(pay)) || Number(pay) < 0) return alert("Enter a valid pay amount.");
    if (!(await needOnline())) return;
    try { await updatePerson("supervisors", pid, { job, dailyPay: Number(pay) }); alert("Profile saved."); }
    catch (e) { alert(e.message); }
  };

  const todayRec = records.find((r) => r.date === today);
  const byId = Object.fromEntries(presence.map((p) => [p.personId, p]));

  return (
    <View style={s.screen}>
      <SyncBanner />
      <ScrollView contentContainerStyle={s.pad}>
        <Text style={s.h}>Hello, {me.name}</Text>

        <Text style={s.h}>My role and pay</Text>
        <Dropdown label="My role" options={roles.map((r) => ({ id: r.name, label: r.name }))} value={job} onChange={setJob} placeholder="Choose your role" />
        <Text style={s.label}>Daily pay (RM)</Text>
        <TextInput style={s.input} value={pay} onChangeText={setPay} keyboardType="decimal-pad" />
        <TouchableOpacity style={s.btnDark} onPress={saveProfile}>
          <Text style={s.btnDarkText}>Save role and pay</Text>
        </TouchableOpacity>

        <Text style={s.h}>Who I am in charge of</Text>
        <AssignmentForm supervisor={me} />

        <Text style={s.h}>Today's team</Text>
        {todayRec ? (
          <>
            <Text style={s.sub}>{todayRec.locationInCharge} · pay {money(todayRec.pay)}</Text>
            {todayRec.workerIds.map((id, i) => {
              const p = byId[id];
              return (
                <View key={id} style={[s.row, { marginTop: 8 }]}>
                  <Text style={s.title}>{todayRec.workerNames[i]}</Text>
                  <Text style={s.sub}>
                    {p?.clockedIn ? `Clocked in at ${p.siteName || "site"}` : "Not clocked in"}
                    {p ? ` · seen ${ago(p.updatedAt)}` : " · no location yet"}
                  </Text>
                </View>
              );
            })}
            <MenuButton label="See my workers on the map" onPress={() => navigation.navigate("Map", { onlyIds: todayRec.workerIds, title: "My workers" })} />
          </>
        ) : (
          <Text style={s.empty}>You have not registered anyone for today yet.</Text>
        )}

        <TrackingToggle person={me} kind="supervisor" clockedIn siteName={todayRec?.locationInCharge} />
        <MenuButton label="Site map" onPress={() => navigation.navigate("Map")} />
        <SignOutButton />
      </ScrollView>
    </View>
  );
}
