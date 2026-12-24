import React, { useEffect, useState } from "react";
import { View, Text, TextInput, TouchableOpacity, Alert } from "react-native";
import * as Location from "expo-location";
import { listenOptions, addOption, updateOption, deleteOption } from "../services/optionsService";
import { needOnline } from "../offline";
import { s } from "../styles";

// Admin-managed dropdown list. withCoords=true is used for construction sites.
export default function OptionEditor({ col, title, withCoords }) {
  const [items, setItems] = useState([]);
  const [editId, setEditId] = useState(null);
  const [name, setName] = useState("");
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");

  useEffect(() => listenOptions(col, setItems), [col]);

  const reset = () => { setEditId(null); setName(""); setLat(""); setLng(""); };

  const useHere = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") return alert("Location permission denied.");
    const p = await Location.getCurrentPositionAsync({});
    setLat(String(p.coords.latitude));
    setLng(String(p.coords.longitude));
  };

  const save = async () => {
    if (!name.trim()) return alert("Enter a name.");
    if (withCoords && (isNaN(parseFloat(lat)) || isNaN(parseFloat(lng))))
      return alert("Enter a valid latitude and longitude, or tap 'Use my current location'.");
    if (!(await needOnline())) return;
    const data = withCoords
      ? { name: name.trim(), lat: parseFloat(lat), lng: parseFloat(lng) }
      : { name: name.trim() };
    try {
      if (editId) await updateOption(col, editId, data);
      else await addOption(col, data);
      reset();
    } catch (e) { alert(e.message); }
  };

  const edit = (o) => {
    setEditId(o.id); setName(o.name);
    setLat(o.lat != null ? String(o.lat) : ""); setLng(o.lng != null ? String(o.lng) : "");
  };

  const del = (o) =>
    Alert.alert(`Delete "${o.name}"?`, "Records that already use it keep the old text.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: async () => { if (await needOnline()) deleteOption(col, o.id); } },
    ]);

  return (
    <View style={{ marginBottom: 24 }}>
      <Text style={s.h}>{title}</Text>
      <TextInput style={s.input} placeholder="Name" value={name} onChangeText={setName} />
      {withCoords && (
        <>
          <TextInput style={s.input} placeholder="Latitude (e.g. 3.1390)" value={lat} onChangeText={setLat} keyboardType="numbers-and-punctuation" />
          <TextInput style={s.input} placeholder="Longitude (e.g. 101.6869)" value={lng} onChangeText={setLng} keyboardType="numbers-and-punctuation" />
          <TouchableOpacity style={s.btnDark} onPress={useHere}>
            <Text style={s.btnDarkText}>Use my current location</Text>
          </TouchableOpacity>
        </>
      )}
      <TouchableOpacity style={s.btn} onPress={save}>
        <Text style={s.btnText}>{editId ? "Update" : "Add"}</Text>
      </TouchableOpacity>
      {editId && (
        <TouchableOpacity style={s.btnDark} onPress={reset}>
          <Text style={s.btnDarkText}>Cancel edit</Text>
        </TouchableOpacity>
      )}
      {!items.length && <Text style={s.empty}>Nothing added yet.</Text>}
      {items.map((o) => (
        <View key={o.id} style={s.row}>
          <View style={s.between}>
            <View style={{ flex: 1 }}>
              <Text style={s.title}>{o.name}</Text>
              {withCoords && <Text style={s.sub}>{o.lat?.toFixed(5)}, {o.lng?.toFixed(5)}</Text>}
            </View>
            <TouchableOpacity onPress={() => edit(o)}><Text style={s.linkBlue}>Edit</Text></TouchableOpacity>
            <TouchableOpacity style={{ marginLeft: 14 }} onPress={() => del(o)}><Text style={s.link}>Delete</Text></TouchableOpacity>
          </View>
        </View>
      ))}
    </View>
  );
}
