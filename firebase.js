import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { initializeAuth, getReactNativePersistence } from "firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";

const firebaseConfig = {
  apiKey: "AIzaSyCiSgMM98pYXoFkucG3bb8LQXW4_dCsN50",
  authDomain: "productivitytracker-5c6f6.firebaseapp.com",
  projectId: "productivitytracker-5c6f6",
  storageBucket: "productivitytracker-5c6f6.firebasestorage.app",
  messagingSenderId: "656861734235",
  appId: "1:656861734235:web:70f3acd3ca756fea7d267e",
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

export const secondaryAuth = () => {
  const second =
    getApps().find((a) => a.name === "secondary") || initializeApp(firebaseConfig, "secondary");
  return getAuth(second);
};
