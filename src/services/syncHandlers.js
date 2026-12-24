import { db } from "../../firebase";
import { doc, setDoc, writeBatch } from "firebase/firestore";

// Each handler is idempotent (fixed document ids), so a retry never creates duplicates.
export const handlers = {
  logUpsert: (d) => setDoc(doc(db, "workLogs", d.id), d.data, { merge: true }),

  presence: (d) => setDoc(doc(db, "locations", d.id), d.data, { merge: true }),

  assignment: async (d) => {
    const b = writeBatch(db);
    b.set(doc(db, "supervisorRecords", d.id), d.record);
    d.assigns.forEach((a) => b.set(doc(db, "assignments", a.id), a.data));
    d.removedIds.forEach((id) => b.delete(doc(db, "assignments", id)));
    await b.commit();
  },
};
