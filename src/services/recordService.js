import { db } from "../../firebase";
import {
  collection, doc, addDoc, onSnapshot, query, where, writeBatch,
} from "firebase/firestore";
import { cached, snapList, safeWrite } from "../offline";
import { calcHours, calcPay, ymd, merge } from "../utils/pay";
import { sendPresence } from "./presenceService";

const byDateDesc = (a, b) =>
  (b.date + (b.startTime || "")).localeCompare(a.date + (a.startTime || ""));

const listenCol = (key, q, cb) =>
  cached(key, (emit) =>
    onSnapshot(q, (snap) => {
      const l = snapList(snap);
      if (l) emit(l.sort(byDateDesc));
    }, (e) => console.warn(e.message)), cb);

export const listenWorkLogs = (cb) => listenCol("workLogs:all", collection(db, "workLogs"), cb);
export const listenMyLogs = (workerId, cb) =>
  listenCol(`workLogs:${workerId}`, query(collection(db, "workLogs"), where("workerId", "==", workerId)), cb);
export const listenSupervisorRecords = (cb) =>
  listenCol("supRecords:all", collection(db, "supervisorRecords"), cb);
export const listenMyRecords = (supId, cb) =>
  listenCol(`supRecords:${supId}`, query(collection(db, "supervisorRecords"), where("supervisorId", "==", supId)), cb);

export const listenAssignment = (workerId, date, cb) =>
  cached(`assign:${workerId}:${date}`, (emit) =>
    onSnapshot(doc(db, "assignments", `${date}_${workerId}`), (snap) => {
      if (snap.exists()) emit({ id: snap.id, ...snap.data() });
      else if (!snap.metadata.fromCache) emit(null);
    }, (e) => console.warn(e.message)), cb);

/* ---------- admin: manual log ---------- */
export const addManualLog = (worker, site, date, startTime, endTime) => {
  const start = merge(date, startTime), end = merge(date, endTime);
  const hours = calcHours(start, end);
  return addDoc(collection(db, "workLogs"), {
    workerId: worker.id, workerName: worker.name, job: worker.job || "",
    workLocation: site.name, siteId: site.id, date: ymd(date),
    startTime: start.toISOString(), endTime: end.toISOString(),
    hoursWorked: +hours.toFixed(2), pay: calcPay(hours, worker.hourlyRate),
    source: "manual", createdAt: Date.now(),
  });
};

export const deleteLog = (id) => {
  const b = writeBatch(db);
  b.delete(doc(db, "workLogs", id));
  return b.commit();
};

/* ---------- worker: attendance (works offline) ---------- */
export const startShift = async (worker, site, coords) => {
  const now = new Date();
  const id = `${worker.id}_${now.getTime()}`;
  const data = {
    workerId: worker.id, workerName: worker.name, job: worker.job || "",
    workLocation: site.name, siteId: site.id, date: ymd(now),
    startTime: now.toISOString(), endTime: null, hoursWorked: 0, pay: 0,
    inLat: coords?.latitude ?? null, inLng: coords?.longitude ?? null,
    source: "attendance", createdAt: now.getTime(),
  };
  await safeWrite("logUpsert", { id, data });
  sendPresence(worker, "worker", coords, { clockedIn: true, siteName: site.name });
  return { id, startTime: data.startTime, siteName: site.name, siteId: site.id };
};

export const endShift = async (open, worker, coords) => {
  const end = new Date();
  const hours = calcHours(new Date(open.startTime), end);
  await safeWrite("logUpsert", {
    id: open.id,
    data: {
      endTime: end.toISOString(), hoursWorked: +hours.toFixed(2),
      pay: calcPay(hours, worker.hourlyRate),
      outLat: coords?.latitude ?? null, outLng: coords?.longitude ?? null,
    },
  });
  sendPresence(worker, "worker", coords, { clockedIn: false, siteName: open.siteName });
};

/* ---------- supervisor: daily assignment (works offline) ---------- */
export const saveAssignment = ({ supervisor, site, date, workers, pay, prevIds }) => {
  const id = `${date}_${supervisor.id}`;
  const record = {
    supervisorId: supervisor.id, supervisorName: supervisor.name, job: supervisor.job || "",
    locationInCharge: site.name, siteId: site.id, date, pay: Number(pay || 0),
    workerIds: workers.map((w) => w.id), workerNames: workers.map((w) => w.name),
    createdAt: Date.now(),
  };
  const assigns = workers.map((w) => ({
    id: `${date}_${w.id}`,
    data: {
      workerId: w.id, workerName: w.name, supervisorId: supervisor.id,
      supervisorName: supervisor.name, supervisorJob: supervisor.job || "",
      siteId: site.id, siteName: site.name, date,
    },
  }));
  const removedIds = prevIds.filter((x) => !record.workerIds.includes(x)).map((x) => `${date}_${x}`);
  return safeWrite("assignment", { id, record, assigns, removedIds }, id);
};

// admin: delete a day record together with the workers' "my supervisor" documents
export const deleteAssignment = (rec) => {
  const b = writeBatch(db);
  b.delete(doc(db, "supervisorRecords", rec.id));
  (rec.workerIds || []).forEach((w) => b.delete(doc(db, "assignments", `${rec.date}_${w}`)));
  return b.commit();
};
