import React, { useEffect, useState } from "react";
import { View, Text, TextInput, TouchableOpacity, Switch } from "react-native";
import { listenPeople } from "../services/peopleService";
import { listenOptions } from "../services/optionsService";
import { listenMyRecords, saveAssignment } from "../services/recordService";
import Dropdown from "./Dropdown";
import PickerField from "./PickerField";
import { s } from "../styles";
import { ymd } from "../utils/pay";

// A supervisor picks (1) the site they are in charge of and (2) the workers, for one day.
export default function AssignmentForm({ supervisor, allowPayEdit }) {
  const [sites, setSites] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [records, setRecords] = useState([]);
  const [date, setDate] = useState(new Date());
  const [siteId, setSiteId] = useState(null);
  const [ids, setIds] = useState([]);
  const [prevIds, setPrevIds] = useState([]);
  const [onlyMyRole, setOnlyMyRole] = useState(true);
  const [pay, setPay] = useState(String(supervisor.dailyPay ?? 0));

  useEffect(() => listenOptions("sites", setSites), []);
  useEffect(() => listenPeople("workers", false, setWorkers), []);
  useEffect(() => listenMyRecords(supervisor.id, setRecords), [supervisor.id]);

  // Load what was already saved for the chosen day
  useEffect(() => {
    const rec = records.find((r) => r.id === `${ymd(date)}_${supervisor.id}`);
    setSiteId(rec?.siteId || null);
    setIds(rec?.workerIds || []);
    setPrevIds(rec?.workerIds || []);
    if (rec && allowPayEdit) setPay(String(rec.pay));
  }, [records, date, supervisor.id]);

  const roleFilter = onlyMyRole && !!supervisor.job;
  const options = workers
    .filter((w) => !roleFilter || w.job === supervisor.job || ids.includes(w.id))
    .map((w) => ({ id: w.id, label: w.name, sub: w.job }));

  const save = async () => {
    const site = sites.find((x) => x.id === siteId);
    if (!site) return alert("Choose the location you are in charge of.");
    if (!ids.length) return alert("Choose at least one worker.");
    await saveAssignment({
      supervisor, site, date: ymd(date),
      workers: workers.filter((w) => ids.includes(w.id)),
      pay: allowPayEdit ? Number(pay) : supervisor.dailyPay, prevIds,
    });
    alert("Saved. Your workers can now see you as their supervisor.");
  };

  return (
    <View>
      <PickerField label="Date" mode="date" value={date} onChange={setDate} />
      <Dropdown
        label="Location in charge"
        options={sites.map((x) => ({ id: x.id, label: x.name }))}
        value={siteId}
        onChange={setSiteId}
        placeholder="Choose a site"
      />
      <View style={[s.between, { marginBottom: 8 }]}>
        <Text style={{ flex: 1 }}>Only show workers with my role{supervisor.job ? ` (${supervisor.job})` : ""}</Text>
        <Switch value={onlyMyRole} onValueChange={setOnlyMyRole} />
      </View>
      <Dropdown
        multi
        label="Workers in charge"
        options={options}
        value={ids}
        onChange={setIds}
        placeholder="Choose workers"
      />
      {allowPayEdit && (
        <>
          <Text style={s.label}>Pay for this day (RM)</Text>
          <TextInput style={s.input} value={pay} onChangeText={setPay} keyboardType="decimal-pad" />
        </>
      )}
      <TouchableOpacity style={s.btn} onPress={save}>
        <Text style={s.btnText}>Save for {ymd(date)}</Text>
      </TouchableOpacity>
    </View>
  );
}
