import { makeStyles } from "@material-ui/core/styles";

// Cores da marca Ideia no Bolso
export const BRAND = { night: "#0a1119", blue: "#144bf6", cyan: "#24e9ff" };

// Par validado para daltonismo (claro e escuro)
export const seriesColors = (dark) =>
  dark
    ? { opened: "#4a7dff", resolved: "#d95926" }
    : { opened: "#144bf6", resolved: "#eb6834" };

const isDark = (theme) => (theme.palette.type || theme.palette.mode) === "dark";

export default makeStyles((theme) => {
  const dark = isDark(theme);
  const line = dark ? "rgba(255,255,255,.09)" : "#e6eaf2";
  const muted = theme.palette.text.secondary;

  return {
    page: {
      padding: theme.spacing(2.5),
      display: "flex",
      flexDirection: "column",
      gap: 16,
      width: "100%",
      boxSizing: "border-box",
      "@media (max-width: 600px)": { padding: 10, gap: 12 }
    },

    hero: {
      position: "relative",
      overflow: "hidden",
      borderRadius: 18,
      padding: "22px 24px",
      color: "#fff",
      background: `radial-gradient(700px 260px at 88% -30%, rgba(36,233,255,.28), transparent 70%),
        radial-gradient(520px 280px at 12% 130%, rgba(20,75,246,.55), transparent 70%), ${BRAND.night}`,
      display: "flex",
      flexWrap: "wrap",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 20,
      "@media (max-width: 600px)": { padding: 16 }
    },
    heroTitle: { fontSize: "1.6rem", fontWeight: 800, lineHeight: 1.15 },
    heroSub: { opacity: 0.72, fontSize: ".85rem", marginTop: 4 },
    live: {
      display: "grid",
      gridTemplateColumns: "repeat(4, minmax(104px, 1fr))",
      gap: 8,
      "@media (max-width: 760px)": {
        width: "100%",
        gridTemplateColumns: "repeat(2, 1fr)"
      }
    },
    liveItem: {
      background: "rgba(255,255,255,.07)",
      border: "1px solid rgba(255,255,255,.12)",
      borderRadius: 12,
      padding: "10px 14px",
      color: "inherit",
      textAlign: "left",
      font: "inherit",
      cursor: "pointer",
      transition: "background .2s, border-color .2s",
      "&:hover, &:focus-visible": {
        background: "rgba(255,255,255,.12)",
        borderColor: BRAND.cyan
      }
    },
    liveValue: { fontSize: "1.7rem", fontWeight: 800, lineHeight: 1.1 },
    liveLabel: {
      fontSize: ".72rem",
      opacity: 0.78,
      display: "flex",
      alignItems: "center",
      gap: 6
    },
    pulse: {
      width: 7,
      height: 7,
      borderRadius: "50%",
      background: BRAND.cyan,
      animation: "$pulse 2s infinite"
    },
    "@keyframes pulse": {
      "0%": { boxShadow: "0 0 0 0 rgba(36,233,255,.6)" },
      "70%": { boxShadow: "0 0 0 7px rgba(36,233,255,0)" },
      "100%": { boxShadow: "0 0 0 0 rgba(36,233,255,0)" }
    },

    filters: { display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" },
    segmented: {
      display: "flex",
      padding: 3,
      borderRadius: 11,
      border: `1px solid ${line}`,
      background: theme.palette.background.paper
    },
    segment: {
      border: 0,
      background: "transparent",
      color: muted,
      font: "inherit",
      fontSize: ".82rem",
      fontWeight: 600,
      padding: "7px 14px",
      borderRadius: 8,
      cursor: "pointer",
      "&:focus-visible": { outline: `2px solid ${theme.palette.primary.main}` },
      "@media (max-width: 420px)": { padding: "7px 9px" }
    },
    segmentOn: { background: BRAND.blue, color: "#fff" },
    field: {
      minWidth: 150,
      "& .MuiOutlinedInput-root": {
        borderRadius: 10,
        background: theme.palette.background.paper
      },
      "@media (max-width: 600px)": { flex: "1 1 140px", minWidth: 0 }
    },
    spacer: { flex: 1 },

    kpis: {
      display: "grid",
      gap: 12,
      gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
      "@media (max-width: 1150px)": { gridTemplateColumns: "repeat(2, minmax(0, 1fr))" },
      "@media (max-width: 340px)": { gridTemplateColumns: "1fr" }
    },
    card: {
      background: theme.palette.background.paper,
      border: `1px solid ${line}`,
      borderRadius: 14,
      padding: 16,
      minWidth: 0,
      "@media (max-width: 600px)": { padding: 12 }
    },
    kpiHead: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
      color: muted,
      fontSize: ".8rem",
      fontWeight: 600
    },
    kpiIcon: {
      width: 30,
      height: 30,
      borderRadius: 9,
      display: "grid",
      placeItems: "center",
      flex: "none",
      color: dark ? BRAND.cyan : BRAND.blue,
      background: dark ? "rgba(36,233,255,.1)" : "rgba(20,75,246,.08)"
    },
    kpiValue: {
      fontSize: "1.85rem",
      fontWeight: 800,
      color: theme.palette.text.primary,
      margin: "6px 0 4px",
      whiteSpace: "nowrap",
      "@media (max-width: 600px)": { fontSize: "1.5rem" }
    },
    kpiFoot: {
      display: "flex",
      flexWrap: "wrap",
      alignItems: "center",
      gap: 8,
      fontSize: ".75rem",
      color: muted
    },
    delta: { display: "inline-flex", alignItems: "center", gap: 2, fontWeight: 700 },
    good: { color: dark ? "#3fce7a" : "#0a7d3c" },
    bad: { color: dark ? "#ff7b7b" : "#c22f2f" },

    split: {
      display: "grid",
      gap: 12,
      gridTemplateColumns: "minmax(0, 2fr) minmax(0, 1fr)",
      "@media (max-width: 1100px)": { gridTemplateColumns: "minmax(0, 1fr)" }
    },
    thirds: {
      display: "grid",
      gap: 12,
      gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
      "@media (max-width: 1100px)": { gridTemplateColumns: "minmax(0, 1fr)" }
    },
    title: {
      fontSize: ".98rem",
      fontWeight: 700,
      color: theme.palette.text.primary
    },
    hint: { fontSize: ".76rem", color: muted, marginTop: 2, marginBottom: 14 },
    legend: { display: "flex", gap: 16, fontSize: ".76rem", color: muted, marginBottom: 8 },
    swatch: {
      display: "inline-block",
      width: 10,
      height: 10,
      borderRadius: 3,
      marginRight: 6
    },

    row: { marginBottom: 12, "&:last-child": { marginBottom: 0 } },
    rowHead: {
      display: "flex",
      justifyContent: "space-between",
      gap: 8,
      fontSize: ".82rem",
      color: theme.palette.text.primary
    },
    rowName: {
      display: "flex",
      alignItems: "center",
      gap: 7,
      minWidth: 0,
      overflow: "hidden",
      whiteSpace: "nowrap",
      textOverflow: "ellipsis"
    },
    dot: { width: 9, height: 9, borderRadius: "50%", flex: "none" },
    track: {
      height: 7,
      borderRadius: 4,
      background: dark ? "rgba(255,255,255,.08)" : "#edf0f7",
      margin: "5px 0 3px"
    },
    fill: {
      height: "100%",
      borderRadius: 4,
      background: seriesColors(dark).opened,
      transition: "width .5s ease"
    },
    rowMeta: { fontSize: ".72rem", color: muted },

    scroll: { overflowX: "auto" },
    heat: {
      display: "grid",
      gridTemplateColumns: "36px repeat(24, minmax(18px, 1fr))",
      gap: 2,
      minWidth: 560,
      fontSize: ".68rem",
      color: muted,
      alignItems: "center"
    },
    cell: {
      height: 24,
      borderRadius: 4,
      background: dark ? "rgba(255,255,255,.05)" : "#f1f3f9"
    },

    table: {
      width: "100%",
      borderCollapse: "collapse",
      minWidth: 620,
      fontSize: ".83rem",
      color: theme.palette.text.primary,
      fontVariantNumeric: "tabular-nums",
      "& th": {
        textAlign: "right",
        color: muted,
        fontSize: ".72rem",
        fontWeight: 600,
        padding: "0 8px 8px",
        borderBottom: `1px solid ${line}`
      },
      "& td": { textAlign: "right", padding: "10px 8px", borderBottom: `1px solid ${line}` },
      "& th:first-child, & td:first-child": { textAlign: "left" },
      "& tr:last-child td": { borderBottom: 0 }
    },
    person: { display: "flex", alignItems: "center", gap: 10 },
    avatar: {
      width: 30,
      height: 30,
      borderRadius: "50%",
      display: "grid",
      placeItems: "center",
      flex: "none",
      fontWeight: 700,
      color: "#fff",
      background: BRAND.blue,
      position: "relative"
    },
    status: {
      position: "absolute",
      right: -1,
      bottom: -1,
      width: 9,
      height: 9,
      borderRadius: "50%",
      border: `2px solid ${theme.palette.background.paper}`
    },
    empty: { color: muted, fontSize: ".82rem", padding: "18px 0", textAlign: "center" },
    big: { fontSize: "2.4rem", fontWeight: 800, color: theme.palette.text.primary },

    "@media (prefers-reduced-motion: reduce)": {
      pulse: { animation: "none" },
      fill: { transition: "none" }
    }
  };
});
