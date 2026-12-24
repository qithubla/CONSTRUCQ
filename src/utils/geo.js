import * as Location from "expo-location";
import { Alert } from "react-native";

// Returns coords or null (permission denied / no GPS). Never throws.
export const getCoords = async () => {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") return null;
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    return pos.coords;
  } catch {
    return null;
  }
};

export const confirmFar = (meters) =>
  new Promise((resolve) =>
    Alert.alert("Far from site", `You are about ${Math.round(meters)} m from this site. Clock in anyway?`, [
      { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
      { text: "Clock in", onPress: () => resolve(true) },
    ])
  );
