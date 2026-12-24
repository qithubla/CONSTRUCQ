import React, { useState } from "react";
import { View, Text, TouchableOpacity, Platform } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { s } from "../styles";
import { ymd, hm } from "../utils/pay";

export default function PickerField({ label, value, mode, onChange }) {
  const [show, setShow] = useState(false);
  return (
    <View>
      <Text style={s.label}>{label}</Text>
      <TouchableOpacity style={s.input} onPress={() => setShow(true)}>
        <Text style={{ fontSize: 16 }}>{mode === "date" ? ymd(value) : hm(value)}</Text>
      </TouchableOpacity>
      {show && (
        <DateTimePicker
          value={value}
          mode={mode}
          is24Hour
          onChange={(e, d) => {
            setShow(Platform.OS === "ios");
            if (d) onChange(d);
          }}
        />
      )}
    </View>
  );
}
