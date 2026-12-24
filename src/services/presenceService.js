import { db } from "../../firebase";
import { collection, onSnapshot } from "firebase/firestore";
import { cached, snapList, safeWrite } from "../offline";

// kind = "worker" | "supervisor". Queued, so it also works offline.
export const sendPresence = (person, kind, coords, extra = {}) => {
  const data = {
    personId: person.id, name: person.name, kind, job: person.job || "",
    updatedAt: Date.now(), ...extra,
  };
  if (coords) { data.lat = coords.latitude; data.lng = coords.longitude; }
  return safeWrite("presence", { id: person.id, data }, `presence:${person.id}`);
};

export const listenPresence = (cb) =>
  cached("presence", (emit) =>
    onSnapshot(collection(db, "locations"), (snap) => {
      const l = snapList(snap);
      if (l) emit(l);
    }, (e) => console.warn(e.message)), cb);
