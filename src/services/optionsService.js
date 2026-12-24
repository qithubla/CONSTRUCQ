import { db } from "../../firebase";
import { collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot } from "firebase/firestore";
import { cached, snapList } from "../offline";

// col = "jobRoles" or "sites"
export const listenOptions = (col, cb) =>
  cached(col, (emit) =>
    onSnapshot(collection(db, col), (snap) => {
      const l = snapList(snap);
      if (l) emit(l.sort((a, b) => a.name.localeCompare(b.name)));
    }, (e) => console.warn(e.message)), cb);

export const addOption = (col, data) => addDoc(collection(db, col), data);
export const updateOption = (col, id, data) => updateDoc(doc(db, col, id), data);
export const deleteOption = (col, id) => deleteDoc(doc(db, col, id));
