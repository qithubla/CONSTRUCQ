import React, { useEffect, useRef, useState } from "react";
import { View, Text, Switch } from "react-native";
import * as Location from "expo-location";
import { sendPresence } from "../services/presenceService";
import { s } from "../styles";

// Shares the person's position every minute while the app is open. Works offline (queued).
export default function TrackingToggle({ person, kind, clockedIn, siteName }) {
  const [on, setOn] = useState(false);
  const sub = useRef(null);
  const meta = useRef({});
  meta.current = { person, kind, clockedIn, siteName };

  const stop = () => { sub.current?.remove(); sub.current = null; };

  const start = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") { alert("Location permission is needed for tracking."); return false; }
    sub.current = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.Balanced, timeInterval: 60000, distanceInterval: 25 },
      (loc) => {
        const m = meta.current;
        sendPresence(m.person, m.kind, loc.coords, { clockedIn: !!m.clockedIn, siteName: m.siteName || "" });
      }
    );
    return true;
  };

  const toggle = async (v) => {
    if (v) { if (await start()) setOn(true); }
    else { stop(); setOn(false); }
  };

  useEffect(() => stop, []);

  return (
    <View style={[s.row, { marginTop: 8 }]}>
      <View style={s.between}>
        <Text style={s.title}>Share my live location</Text>
        <Switch value={on} onValueChange={toggle} />
      </View>
      <Text style={s.sub}>Sent every minute while the app is open. Saved and sent later if you are offline.</Text>
    </View>
  );
}
