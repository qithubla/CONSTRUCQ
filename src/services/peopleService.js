import { db } from "../../firebase";
import {
  collection, addDoc, updateDoc, doc, query, where, onSnapshot,
} from "firebase/firestore";
import { cached, snapList } from "../offline";

// col = "workers" or "supervisors"
export const addPerson = (col, data) =>
  addDoc(collection(db, col), { ...data, status: "active", createdAt: Date.now() });

export const updatePerson = (col, id, data) => updateDoc(doc(db, col, id), data);

export const listenPeople = (col, includeResigned, cb) => {
  const ref = collection(db, col);
  const q = includeResigned ? ref : query(ref, where("status", "==", "active"));
  return cached(`${col}:${includeResigned ? "all" : "active"}`, (emit) =>
    onSnapshot(q, (snap) => {
      const l = snapList(snap);
      if (l) emit(l.sort((a, b) => a.name.localeCompare(b.name)));
    }, (e) => console.warn(e.message)), cb);
};

export const listenPerson = (col, id, cb) =>
  cached(`${col}:${id}`, (emit) =>
    onSnapshot(doc(db, col, id), (snap) => {
      if (snap.exists()) emit({ id: snap.id, ...snap.data() });
      else if (!snap.metadata.fromCache) emit(null);
    }, (e) => console.warn(e.message)), cb);

// Resign = soft delete. History stays in the database.
export const resignPerson = (col, id) =>
  updateDoc(doc(db, col, id), { status: "resigned", resignedAt: Date.now() });

export const reactivatePerson = (col, id) =>
  updateDoc(doc(db, col, id), { status: "active", resignedAt: null });
