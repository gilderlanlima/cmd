import React from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip
} from "recharts";
import { useTheme } from "@material-ui/core/styles";
import { LuArrowDown, LuArrowUp } from "react-icons/lu";
import { seriesColors } from "./styles";

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const LONG_WEEKDAYS = [
  "domingo",
  "segunda",
  "terça",
  "quarta",
  "quinta",
  "sexta",
  "sábado"
];

export const duration = (seconds) => {
  if (seconds === null || seconds === undefined) return "—";
  if (seconds < 60) return `${Math.round(seconds)} s`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ${String(minutes % 60).padStart(2, "0")}`;
  return `${Math.floor(hours / 24)}d ${hours % 24}h`;
};

export const number = (value) => Number(value || 0).toLocaleString("pt-BR");

const shortDay = (day) => `${day.slice(8, 10)}/${day.slice(5, 7)}`;

// Variacao contra o periodo anterior. "lowerIsBetter" para tempos
export const Delta = ({ classes, current, previous, lowerIsBetter, neutral }) => {
  if (!previous || current === null || current === undefined) return null;
  const change = Math.round(((current - previous) / previous) * 100);
  if (change === 0) return <span className={classes.delta}>estável</span>;
  const good = lowerIsBetter ? change < 0 : change > 0;
  const tone = neutral ? "" : good ? classes.good : classes.bad;
  const Arrow = change > 0 ? LuArrowUp : LuArrowDown;
  return (
    <span className={`${classes.delta} ${tone}`} title="Comparado ao período anterior">
      <Arrow size={12} />
      {Math.abs(change) > 999 ? "999+" : Math.abs(change)}%
    </span>
  );
};

export const Kpi = ({ classes, icon: Icon, label, value, children }) => (
  <div className={classes.card}>
    <div className={classes.kpiHead}>
      <span>{label}</span>
      <span className={classes.kpiIcon}>
        <Icon size={16} />
      </span>
    </div>
    <div className={classes.kpiValue}>{value}</div>
    <div className={classes.kpiFoot}>{children}</div>
  </div>
);

const useAxis = () => {
  const theme = useTheme();
  const dark = (theme.palette.type || theme.palette.mode) === "dark";
  return {
    dark,
    colors: seriesColors(dark),
    grid: dark ? "rgba(255,255,255,.08)" : "#e9ecf4",
    tick: { fontSize: 11, fill: theme.palette.text.secondary },
    tooltip: {
      contentStyle: {
        background: theme.palette.background.paper,
        border: "none",
        borderRadius: 10,
        boxShadow: "0 8px 28px rgba(0,0,0,.18)",
        fontSize: 12
      },
      labelStyle: { color: theme.palette.text.primary, fontWeight: 700 },
      itemStyle: { color: theme.palette.text.primary }
    }
  };
};

export const DailyChart = ({ classes, data }) => {
  const axis = useAxis();
  const series = [
    { key: "opened", name: "Abertos" },
    { key: "resolved", name: "Resolvidos" }
  ];
  return (
    <>
      <div className={classes.legend}>
        {series.map((s) => (
          <span key={s.key}>
            <i className={classes.swatch} style={{ background: axis.colors[s.key] }} />
            {s.name}
          </span>
        ))}
      </div>
      <ResponsiveContainer width="100%" height={250}>
        <AreaChart data={data} margin={{ top: 6, right: 6, left: -22, bottom: 0 }}>
          <CartesianGrid stroke={axis.grid} vertical={false} />
          <XAxis
            dataKey="day"
            tickFormatter={shortDay}
            tick={axis.tick}
            axisLine={false}
            tickLine={false}
            minTickGap={16}
          />
          <YAxis allowDecimals={false} tick={axis.tick} axisLine={false} tickLine={false} />
          <Tooltip labelFormatter={shortDay} {...axis.tooltip} />
          {series.map((s) => (
            <Area
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.name}
              stroke={axis.colors[s.key]}
              strokeWidth={2}
              fill={axis.colors[s.key]}
              fillOpacity={0.09}
              activeDot={{ r: 5 }}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </>
  );
};

// Um dia so: mensagens dos clientes hora a hora
export const HourlyChart = ({ data }) => {
  const axis = useAxis();
  const hours = Array.from({ length: 24 }, (_, hour) => ({
    hour: `${hour}h`,
    total: data.filter((c) => c.hour === hour).reduce((sum, c) => sum + c.total, 0)
  }));
  return (
    <ResponsiveContainer width="100%" height={270}>
      <BarChart data={hours} margin={{ top: 6, right: 6, left: -22, bottom: 0 }}>
        <CartesianGrid stroke={axis.grid} vertical={false} />
        <XAxis dataKey="hour" tick={axis.tick} axisLine={false} tickLine={false} minTickGap={8} />
        <YAxis allowDecimals={false} tick={axis.tick} axisLine={false} tickLine={false} />
        <Tooltip cursor={{ fill: axis.grid }} {...axis.tooltip} />
        <Bar dataKey="total" name="Mensagens" fill={axis.colors.opened} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
};

export const Heatmap = ({ classes, data }) => {
  const axis = useAxis();
  const map = {};
  let peak = null;
  data.forEach((c) => {
    map[`${c.weekday}-${c.hour}`] = c.total;
    if (!peak || c.total > peak.total) peak = c;
  });
  const rgb = axis.dark ? "74,125,255" : "20,75,246";

  return (
    <>
      <div className={classes.title}>Quando os clientes chamam</div>
      <div className={classes.hint}>
        {peak
          ? `Pico: ${LONG_WEEKDAYS[peak.weekday]} às ${peak.hour}h, com ${number(peak.total)} mensagens. Quanto mais forte o azul, mais movimento.`
          : "Nenhuma mensagem recebida no período."}
      </div>
      <div className={classes.scroll}>
        <div className={classes.heat}>
          <span />
          {Array.from({ length: 24 }, (_, hour) => (
            <span key={hour} style={{ textAlign: "center" }}>
              {hour % 2 === 0 ? `${hour}h` : ""}
            </span>
          ))}
          {WEEKDAYS.map((name, weekday) => (
            <React.Fragment key={name}>
              <span>{name}</span>
              {Array.from({ length: 24 }, (_, hour) => {
                const total = map[`${weekday}-${hour}`] || 0;
                return (
                  <span
                    key={hour}
                    className={classes.cell}
                    title={`${name} ${hour}h: ${total} mensagens`}
                    style={
                      total
                        ? { background: `rgba(${rgb},${0.18 + 0.82 * (total / peak.total)})` }
                        : undefined
                    }
                  />
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </div>
    </>
  );
};

export const Bars = ({ classes, items, empty }) => {
  const max = Math.max(1, ...items.map((i) => i.value));
  if (!items.some((i) => i.value)) return <div className={classes.empty}>{empty}</div>;
  return items.map((item) => (
    <div className={classes.row} key={item.key}>
      <div className={classes.rowHead}>
        <span className={classes.rowName} title={item.name}>
          {item.color !== undefined && (
            <i className={classes.dot} style={{ background: item.color || "#9aa3b5" }} />
          )}
          {item.name}
        </span>
        <strong>{number(item.value)}</strong>
      </div>
      <div className={classes.track}>
        <div className={classes.fill} style={{ width: `${(item.value / max) * 100}%` }} />
      </div>
      {item.meta && <div className={classes.rowMeta}>{item.meta}</div>}
    </div>
  ));
};

export const Team = ({ classes, users }) => (
  <div className={classes.scroll}>
    <table className={classes.table}>
      <thead>
        <tr>
          <th>Atendente</th>
          <th>Atendimentos</th>
          <th>Resolvidos</th>
          <th>Em aberto agora</th>
          <th>Tempo médio</th>
          <th>Até assumir</th>
          <th>Nota</th>
        </tr>
      </thead>
      <tbody>
        {users.map((user) => (
          <tr key={user.id}>
            <td>
              <div className={classes.person}>
                <span className={classes.avatar}>
                  {user.name.charAt(0).toUpperCase()}
                  <i
                    className={classes.status}
                    style={{ background: user.online ? "#19c463" : "#9aa3b5" }}
                  />
                </span>
                <span>
                  {user.name}
                  <div className={classes.rowMeta}>{user.online ? "online" : "offline"}</div>
                </span>
              </div>
            </td>
            <td>{number(user.total)}</td>
            <td>{number(user.resolved)}</td>
            <td>{number(user.open)}</td>
            <td>{duration(user.avgHandle)}</td>
            <td>{duration(user.avgWait)}</td>
            <td style={{ fontWeight: 700 }}>
              {user.rating ? user.rating.toLocaleString("pt-BR") : "—"}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
