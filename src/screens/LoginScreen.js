import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity } from "react-native";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../../firebase";
import { setupFirstAdmin } from "../services/userService";
import { s } from "../styles";

export default function LoginScreen() {
  const [setup, setSetup] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const submit = async () => {
    if (!email || !password || (setup && !name.trim())) return alert("Fill in all fields.");
    try {
      if (setup) await setupFirstAdmin(name.trim(), email.trim(), password);
      else await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (e) {
      alert(setup ? `${e.message}\n\nIf setup was already done, ask your admin for an account.` : e.message);
    }
  };

  return (
    <View style={[s.screen, s.pad]}>
      <Text style={s.h}>{setup ? "First-time setup: create admin" : "Construction Site Tracker"}</Text>
      {setup && (
        <>
          <Text style={s.label}>Your name</Text>
          <TextInput style={s.input} value={name} onChangeText={setName} />
        </>
      )}
      <Text style={s.label}>Email</Text>
      <TextInput style={s.input} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
      <Text style={s.label}>Password (6+ characters)</Text>
      <TextInput style={s.input} value={password} onChangeText={setPassword} secureTextEntry />
      <TouchableOpacity style={s.btn} onPress={submit}>
        <Text style={s.btnText}>{setup ? "Create admin account" : "Sign in"}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => setSetup(!setup)}>
        <Text style={[s.sub, { textAlign: "center" }]}>
          {setup ? "Back to sign in" : "First time using the app? Set up the admin account"}
        </Text>
      </TouchableOpacity>
    </View>
  );
}
