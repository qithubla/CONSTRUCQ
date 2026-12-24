import React from "react";
import { ScrollView } from "react-native";
import OptionEditor from "../components/OptionEditor";
import { s } from "../styles";

export default function OptionsScreen() {
  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad}>
      <OptionEditor col="jobRoles" title="Job roles" />
      <OptionEditor col="sites" title="Construction sites / locations" withCoords />
    </ScrollView>
  );
}
