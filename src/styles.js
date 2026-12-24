import { StyleSheet } from "react-native";

export const colors = {
  concrete: "#E7E6E1",
  steel: "#23282D",
  yellow: "#F2B705",
  line: "#C9C7BF",
  muted: "#6B6F73",
  danger: "#B3261E",
  white: "#FFFFFF",
};

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.concrete },
  pad: { padding: 16, paddingBottom: 48 },
  h: { fontSize: 20, fontWeight: "700", color: colors.steel, marginVertical: 10 },
  label: { fontWeight: "600", color: colors.steel, marginBottom: 4 },
  input: {
    backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line,
    borderRadius: 4, padding: 10, marginBottom: 12, fontSize: 16,
  },
  btn: { backgroundColor: colors.yellow, padding: 14, borderRadius: 4, alignItems: "center", marginBottom: 10 },
  btnText: { fontWeight: "700", color: colors.steel, fontSize: 16 },
  btnDark: { backgroundColor: colors.steel, padding: 14, borderRadius: 4, alignItems: "center", marginBottom: 10 },
  btnDarkText: { fontWeight: "700", color: colors.white, fontSize: 16 },
  row: {
    backgroundColor: colors.white, padding: 12, marginBottom: 8, borderRadius: 4,
    borderLeftWidth: 5, borderLeftColor: colors.yellow,
  },
  rowResigned: { borderLeftColor: colors.line, opacity: 0.6 },
  title: { fontSize: 16, fontWeight: "700", color: colors.steel },
  sub: { color: colors.muted, marginTop: 2 },
  between: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  empty: { color: colors.muted, textAlign: "center", marginVertical: 20 },
  link: { color: colors.danger, fontWeight: "700" },
  linkOk: { color: "#1B6E3C", fontWeight: "700" },
  linkBlue: { color: "#1C7ED6", fontWeight: "700" },
  modalBack: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "center", padding: 20 },
  modalCard: { backgroundColor: colors.concrete, borderRadius: 6, padding: 16, maxHeight: "80%" },
  optRow: { padding: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
  optOn: { backgroundColor: "#F6E7A6" },
  banner: { backgroundColor: colors.steel, padding: 8 },
  bannerText: { color: colors.yellow, textAlign: "center", fontWeight: "600" },
  stats: { flexDirection: "row", marginBottom: 8 },
  stat: { flex: 1, backgroundColor: colors.white, padding: 12, marginRight: 8, borderRadius: 4 },
  statNum: { fontSize: 24, fontWeight: "700", color: colors.steel },
});
