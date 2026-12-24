import { db, auth, secondaryAuth } from "../../firebase";
import {
  doc, setDoc, deleteDoc, onSnapshot, collection, writeBatch,
} from "firebase/firestore";
import { createUserWithEmailAndPassword, signOut } from "firebase/auth";
import { cached, snapList } from "../offline";

export const listenProfile = (uid, cb) =>
  cached(`profile:${uid}`, (emit) =>
    onSnapshot(doc(db, "users", uid), (snap) => {
      if (snap.exists()) emit({ id: snap.id, ...snap.data() });
      else if (!snap.metadata.fromCache) emit(null);
    }, (e) => console.warn(e.message)), cb);

export const listenUsers = (cb) =>
  cached("users", (emit) =>
    onSnapshot(collection(db, "users"), (snap) => {
      const l = snapList(snap);
      if (l) emit(l.sort((a, b) => (a.name || "").localeCompare(b.name || "")));
    }, (e) => console.warn(e.message)), cb);

// Very first account in the system becomes the admin (rules allow this only once)
export const setupFirstAdmin = async (name, email, password) => {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  const b = writeBatch(db);
  b.set(doc(db, "users", cred.user.uid), { name, email, role: "admin", personId: null, createdAt: Date.now() });
  b.set(doc(db, "meta", "setup"), { done: true, by: cred.user.uid });
  await b.commit();
};

// Admin creates a login for someone else
export const createAccount = async ({ name, email, password, role, personId }) => {
  const sec = secondaryAuth();
  const cred = await createUserWithEmailAndPassword(sec, email, password);
  await signOut(sec);
  await setDoc(doc(db, "users", cred.user.uid), {
    name, email, role, personId: personId || null, createdAt: Date.now(),
  });
};

export const removeAccessDoc = (uid) => deleteDoc(doc(db, "users", uid));
