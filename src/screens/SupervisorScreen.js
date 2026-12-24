import React from "react";
import PeopleManager from "../components/PeopleManager";
export default function SupervisorScreen() {
  return <PeopleManager col="supervisors" isWorker={false} />;
}
