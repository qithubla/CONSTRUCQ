import React from "react";
import { View, ScrollView, Text } from "react-native";
import { MenuButton, SignOutButton } from "../components/Menu";
import SyncBanner from "../components/SyncBanner";
import { useProfile } from "../ProfileContext";
import { s } from "../styles";

export default function AdminHome({ navigation }) {
  const { profile } = useProfile();
  const go = (n) => () => navigation.navigate(n);
  return (
    <View style={s.screen}>
      <SyncBanner />
      <ScrollView contentContainerStyle={s.pad}>
        <Text style={s.h}>Admin · {profile.name}</Text>
        <MenuButton label="Workers" onPress={go("Workers")} />
        <MenuButton label="Supervisors" onPress={go("Supervisors")} />
        <MenuButton label="Supervisor days (site and workers)" onPress={go("Assignments")} />
        <MenuButton label="Work logs" onPress={go("WorkLogs")} />
        <MenuButton label="Site map" onPress={go("Map")} />
        <MenuButton label="Reports" onPress={go("Reports")} />
        <MenuButton label="Dropdown options (roles, sites)" onPress={go("Options")} />
        <MenuButton label="Accounts and logins" onPress={go("Accounts")} />
        <SignOutButton />
      </ScrollView>
    </View>
  );
}
