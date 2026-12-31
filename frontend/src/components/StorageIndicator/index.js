import React, { useEffect, useState } from "react";
import { useHistory } from "react-router-dom";
import { Tooltip } from "@material-ui/core";
import api from "../../services/api";
import formatBytes from "../../utils/formatBytes";

export const STORAGE_CHANGED = "storage-changed";

const colorOf = percent => (percent >= 90 ? "#ef4444" : percent >= 70 ? "#f59e0b" : "#22c55e");

/** Barra do menu superior: quanto do armazenamento da empresa já foi usado. */
export default function StorageIndicator({ canManage }) {
  const [usage, setUsage] = useState(null);
  const history = useHistory();

  useEffect(() => {
    let alive = true;
    const load = () =>
      api
        .get("/storage/usage")
        .then(({ data }) => alive && setUsage(data))
        .catch(() => {});

    load();
    const timer = setInterval(load, 120000);
    window.addEventListener(STORAGE_CHANGED, load);
    return () => {
      alive = false;
      clearInterval(timer);
      window.removeEventListener(STORAGE_CHANGED, load);
    };
  }, []);

  if (!usage || !usage.limit) return null;

  const percent = Math.round((usage.used / usage.limit) * 100);
  const color = colorOf(percent);
  const warning =
    percent >= 100
      ? "Limite ultrapassado! Apague fotos, vídeos e áudios."
      : percent >= 90
      ? "Quase no limite: apague fotos, vídeos e áudios."
      : percent >= 70
      ? "O armazenamento está enchendo."
      : "Armazenamento usado";

  return (
    <Tooltip title={`${warning} (${percent}%)`}>
      <div
        role="button"
        tabIndex={0}
        onClick={() => canManage && history.push("/midia")}
        onKeyPress={() => canManage && history.push("/midia")}
        style={{ cursor: canManage ? "pointer" : "default", minWidth: 130, margin: "0 10px", color: "#fff", fontSize: 11 }}
      >
        <div style={{ whiteSpace: "nowrap", fontWeight: percent >= 90 ? 700 : 400 }}>
          {percent >= 90 ? "⚠ " : ""}
          {formatBytes(usage.used)} de {formatBytes(usage.limit)}
        </div>
        <div style={{ height: 6, borderRadius: 4, overflow: "hidden", background: "rgba(255,255,255,0.3)" }}>
          <div style={{ width: `${Math.min(percent, 100)}%`, height: "100%", background: color }} />
        </div>
      </div>
    </Tooltip>
  );
}
