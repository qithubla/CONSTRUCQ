import React, { useEffect, useState } from "react";
import { ActivityIndicator, View, Text, TouchableOpacity } from "react-native";
import NetInfo from "@react-native-community/netinfo";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "./firebase";
import { colors, s } from "./src/styles";
import { ProfileContext } from "./src/ProfileContext";
import { listenProfile } from "./src/services/userService";
import { registerHandlers, flushQueue } from "./src/offline";
import { handlers } from "./src/services/syncHandlers";

import LoginScreen from "./src/screens/LoginScreen";
import AdminHome from "./src/screens/AdminHome";
import ManagerHome from "./src/screens/ManagerHome";
import SupervisorHome from "./src/screens/SupervisorHome";
import WorkerHome from "./src/screens/WorkerHome";
import WorkerListScreen from "./src/screens/WorkerListScreen";
import SupervisorScreen from "./src/screens/SupervisorScreen";
import AssignmentsScreen from "./src/screens/AssignmentsScreen";
import WorkLogScreen from "./src/screens/WorkLogScreen";
import OptionsScreen from "./src/screens/OptionsScreen";
import AccountsScreen from "./src/screens/AccountsScreen";
import MapScreen from "./src/screens/MapScreen";
import ReportScreen from "./src/screens/ReportScreen";

const Stack = createNativeStackNavigator();
const header = { headerStyle: { backgroundColor: colors.steel }, headerTintColor: "#fff" };

const Spinner = () => (
  <View style={{ flex: 1, justifyContent: "center" }}><ActivityIndicator size="large" /></View>
);

// Which screens each role can open (Firestore rules enforce the same limits on the server)
const roleScreens = (role) => {
  switch (role) {
    case "admin":
      return (
        <>
          <Stack.Screen name="Home" component={AdminHome} options={{ title: "Admin" }} />
          <Stack.Screen name="Workers" component={WorkerListScreen} />
          <Stack.Screen name="Supervisors" component={SupervisorScreen} />
          <Stack.Screen name="Assignments" component={AssignmentsScreen} options={{ title: "Supervisor days" }} />
          <Stack.Screen name="WorkLogs" component={WorkLogScreen} options={{ title: "Work logs" }} />
          <Stack.Screen name="Options" component={OptionsScreen} options={{ title: "Dropdown options" }} />
          <Stack.Screen name="Accounts" component={AccountsScreen} />
          <Stack.Screen name="Map" component={MapScreen} options={{ title: "Site map" }} />
          <Stack.Screen name="Reports" component={ReportScreen} />
        </>
      );
    case "manager":
      return (
        <>
          <Stack.Screen name="Home" component={ManagerHome} options={{ title: "Site overview" }} />
          <Stack.Screen name="Map" component={MapScreen} options={{ title: "Site map" }} />
          <Stack.Screen name="Reports" component={ReportScreen} />
        </>
      );
    case "supervisor":
      return (
        <>
          <Stack.Screen name="Home" component={SupervisorHome} options={{ title: "Supervisor" }} />
          <Stack.Screen name="Map" component={MapScreen} options={{ title: "Site map" }} />
        </>
      );
    case "worker":
      return <Stack.Screen name="Home" component={WorkerHome} options={{ title: "My work" }} />;
    default:
      return null;
  }
};

const NoRole = () => (
  <View style={[s.screen, s.pad]}>
    <Text style={s.h}>No role assigned</Text>
    <Text style={s.sub}>Your login exists but the admin has not given it a role yet. Ask your admin, then sign in again.</Text>
    <TouchableOpacity style={[s.btnDark, { marginTop: 20 }]} onPress={() => signOut(auth)}>
      <Text style={s.btnDarkText}>Sign out</Text>
    </TouchableOpacity>
  </View>
);

export default function App() {
  const [user, setUser] = useState(undefined);      // undefined = still checking
  const [profile, setProfile] = useState(undefined); // null = signed in but no role

  useEffect(() => onAuthStateChanged(auth, (u) => { setUser(u); if (!u) setProfile(undefined); }), []);
  useEffect(() => { if (user) return listenProfile(user.uid, setProfile); }, [user]);

  // Send anything saved while offline as soon as the phone is online again
  useEffect(() => {
    if (!user) return;
    registerHandlers(handlers);
    flushQueue();
    return NetInfo.addEventListener((st) => { if (st.isConnected) flushQueue(); });
  }, [user]);

  if (user === undefined) return <Spinner />;
  if (user && profile === undefined) return <Spinner />;

  return (
    <ProfileContext.Provider value={{ profile }}>
      <NavigationContainer>
        <Stack.Navigator screenOptions={header}>
          {!user ? (
            <Stack.Screen name="Login" component={LoginScreen} options={{ title: "Sign in" }} />
          ) : profile ? (
            roleScreens(profile.role)
          ) : (
            <Stack.Screen name="NoRole" component={NoRole} options={{ title: "Site Tracker" }} />
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </ProfileContext.Provider>
  );
}
