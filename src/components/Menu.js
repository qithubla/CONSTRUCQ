import React from "react";
import { Text, TouchableOpacity } from "react-native";
import { signOut } from "firebase/auth";
import { auth } from "../../firebase";
import { s } from "../styles";

export const MenuButton = ({ label, onPress, dark }) => (
  <TouchableOpacity style={dark ? s.btnDark : s.btn} onPress={onPress}>
    <Text style={dark ? s.btnDarkText : s.btnText}>{label}</Text>
  </TouchableOpacity>
);

export const SignOutButton = () => <MenuButton dark label="Sign out" onPress={() => signOut(auth)} />;
