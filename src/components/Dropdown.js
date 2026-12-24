import React, { useState } from "react";
import { View, Text, TouchableOpacity, Modal, FlatList } from "react-native";
import { s, colors } from "../styles";

// options: [{ id, label, sub? }]
// single: value = id, onChange(id)      multi: value = [ids], onChange([ids])
export default function Dropdown({ label, options, value, onChange, multi, placeholder = "Select…" }) {
  const [open, setOpen] = useState(false);
  const selected = multi ? options.filter((o) => value.includes(o.id)) : options.filter((o) => o.id === value);
  const text = selected.length
    ? (multi ? `${selected.length} selected: ` : "") + selected.map((o) => o.label).join(", ")
    : placeholder;

  const pick = (id) => {
    if (multi) onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);
    else { onChange(id); setOpen(false); }
  };

  return (
    <View>
      {!!label && <Text style={s.label}>{label}</Text>}
      <TouchableOpacity style={[s.input, s.between]} onPress={() => setOpen(true)}>
        <Text style={{ flex: 1, fontSize: 16, color: selected.length ? colors.steel : colors.muted }} numberOfLines={2}>
          {text}
        </Text>
        <Text>▾</Text>
      </TouchableOpacity>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={s.modalBack}>
          <View style={s.modalCard}>
            <Text style={s.h}>{label || "Select"}</Text>
            <FlatList
              data={options}
              keyExtractor={(o) => o.id}
              ListEmptyComponent={<Text style={s.empty}>No options yet.</Text>}
              renderItem={({ item }) => {
                const on = multi ? value.includes(item.id) : value === item.id;
                return (
                  <TouchableOpacity style={[s.optRow, on && s.optOn]} onPress={() => pick(item.id)}>
                    <Text style={s.title}>{multi ? (on ? "☑ " : "☐ ") : ""}{item.label}</Text>
                    {!!item.sub && <Text style={s.sub}>{item.sub}</Text>}
                  </TouchableOpacity>
                );
              }}
            />
            <TouchableOpacity style={[s.btn, { marginTop: 12 }]} onPress={() => setOpen(false)}>
              <Text style={s.btnText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
