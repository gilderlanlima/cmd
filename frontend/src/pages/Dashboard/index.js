import React, { useCallback, useContext, useEffect, useRef, useState } from "react";
import { useHistory } from "react-router-dom";
import moment from "moment";
import * as XLSX from "xlsx";
import TextField from "@material-ui/core/TextField";
import MenuItem from "@material-ui/core/MenuItem";
import IconButton from "@material-ui/core/IconButton";
import Tooltip from "@material-ui/core/Tooltip";
import Button from "@material-ui/core/Button";
import CircularProgress from "@material-ui/core/CircularProgress";
import {
  LuCheckCheck,
  LuClock,
  LuDownload,
  LuInbox,
  LuMessageSquare,
  LuRefreshCw,
  LuStar,
  LuTimer,
  LuUserX,
  LuUsers
} from "react-icons/lu";
import api from "../../services/api";
import toastError from "../../errors/toastError";
import { AuthContext } from "../../context/Auth/AuthContext";
import ForbiddenPage from "../../components/ForbiddenPage";
import useStyles from "./styles";
import {
  Bars,
  DailyChart,
  Delta,
  duration,
  Heatmap,
  HourlyChart,
  Kpi,
  number,
  Team
} from "./widgets";

const FORMAT = "YYYY-MM-DD";
const PERIODS = [
  { key: "today", label: "Hoje", days: 1 },
  { key: "week", label: "7 dias", days: 7 },
  { key: "month", label: "30 dias", days: 30 },
  { key: "custom", label: "Período" }
];

const daysAgo = (days) => moment().subtract(days, "days").format(FORMAT);

const Dashboard = () => {
  const classes = useStyles();
  const history = useHistory();
  const { user } = useContext(AuthContext);

  const [period, setPeriod] = useState("week");
  const [from, setFrom] = useState(daysAgo(6));
  const [to, setTo] = useState(daysAgo(0));
  const [queueId, setQueueId] = useState("");
  const [userId, setUserId] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const request = useRef(0);

  const allowed = user.profile === "admin" || user.allowConnections === "enabled";

  const load = useCallback(
    async (silent) => {
      const current = ++request.current;
      if (!silent) setLoading(true);
      try {
        const { data: result } = await api.get("/dashboard/overview", {
          params: {
            from,
            to,
            queueId: queueId || undefined,
            userId: userId || undefined
          }
        });
        // Ignora resposta atrasada de um filtro antigo
        if (current !== request.current) return;
        setData(result);
        setFailed(false);
      } catch (err) {
        if (current !== request.current) return;
        setFailed(true);
        if (!silent) toastError(err);
      }
      setLoading(false);
    },
    [from, to, queueId, userId]
  );

  useEffect(() => {
    if (!user.id || !allowed || !from || !to || from > to) return undefined;
    load();
    const timer = setInterval(() => !document.hidden && load(true), 60000);
    return () => clearInterval(timer);
  }, [load, user.id, allowed, from, to]);

  if (user.id && !allowed) return <ForbiddenPage />;

  const choosePeriod = (option) => {
    setPeriod(option.key);
    if (option.days) {
      setFrom(daysAgo(option.days - 1));
      setTo(daysAgo(0));
    }
  };

  const exportExcel = () => {
    const book = XLSX.utils.book_new();
    const sheet = (name, rows) =>
      XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(rows), name);
    const c = data.current;
    sheet("Resumo", [
      { Indicador: "Pessoas que chamaram", Valor: c.people },
      { Indicador: "Contatos novos", Valor: c.newContacts },
      { Indicador: "Atendimentos", Valor: c.attendances },
      { Indicador: "Resolvidos", Valor: c.resolved },
      { Indicador: "Encerrados sem atendente", Valor: c.unattended },
      { Indicador: "Tempo médio de atendimento", Valor: duration(c.avgHandle) },
      { Indicador: "Tempo até assumir", Valor: duration(c.avgWait) },
      { Indicador: "Mensagens recebidas", Valor: c.received },
      { Indicador: "Mensagens enviadas", Valor: c.sent }
    ]);
    sheet("Por dia", data.byDay.map((d) => ({ Dia: d.day, Abertos: d.opened, Resolvidos: d.resolved })));
    sheet(
      "Filas",
      data.byQueue.map((q) => ({
        Fila: q.name,
        Atendimentos: q.total,
        Resolvidos: q.resolved,
        "Tempo médio": duration(q.avgHandle),
        "Até assumir": duration(q.avgWait)
      }))
    );
    sheet(
      "Atendentes",
      data.byUser.map((u) => ({
        Atendente: u.name,
        Atendimentos: u.total,
        Resolvidos: u.resolved,
        "Em aberto": u.open,
        "Tempo médio": duration(u.avgHandle),
        "Até assumir": duration(u.avgWait),
        Nota: u.rating || ""
      }))
    );
    sheet(
      "Grupos",
      data.groups.top.map((g) => ({
        Grupo: g.name,
        Mensagens: g.messages,
        "Pessoas ativas": g.participants
      }))
    );
    XLSX.writeFile(book, `painel-${from}-a-${to}.xlsx`);
  };

  const c = data?.current;
  const p = data?.previous;
  const oneDay = from === to;
  const firstName = (user.name || "").split(" ")[0];
  const periodText = oneDay
    ? moment(from).format("DD/MM/YYYY")
    : `${moment(from).format("DD/MM")} a ${moment(to).format("DD/MM/YYYY")}`;

  const live = data
    ? [
        { label: "Em atendimento", value: data.now.open, path: "/tickets" },
        { label: "Aguardando", value: data.now.pending, path: "/tickets" },
        { label: "Grupos", value: data.now.groups, path: "/tickets" },
        { label: "Equipe online", value: `${data.now.online}/${data.now.users}`, path: "/users" }
      ]
    : [];

  return (
    <div className={classes.page}>
      <header className={classes.hero}>
        <div>
          <div className={classes.heroTitle}>
            {firstName ? `${firstName}, este é o seu atendimento` : "Painel de atendimento"}
          </div>
          <div className={classes.heroSub}>{periodText} · atualiza sozinho a cada minuto</div>
        </div>
        <div className={classes.live}>
          {live.map((item) => (
            <button
              type="button"
              key={item.label}
              className={classes.liveItem}
              onClick={() => history.push(item.path)}
            >
              <div className={classes.liveValue}>{item.value}</div>
              <div className={classes.liveLabel}>
                <i className={classes.pulse} />
                {item.label}
              </div>
            </button>
          ))}
        </div>
      </header>

      <div className={classes.filters}>
        <div className={classes.segmented} role="group" aria-label="Período">
          {PERIODS.map((option) => (
            <button
              type="button"
              key={option.key}
              aria-pressed={period === option.key}
              className={`${classes.segment} ${period === option.key ? classes.segmentOn : ""}`}
              onClick={() => choosePeriod(option)}
            >
              {option.label}
            </button>
          ))}
        </div>
        {period === "custom" && (
          <>
            <TextField
              type="date"
              variant="outlined"
              size="small"
              className={classes.field}
              inputProps={{ "aria-label": "Data inicial", max: to }}
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
            <TextField
              type="date"
              variant="outlined"
              size="small"
              className={classes.field}
              inputProps={{ "aria-label": "Data final", min: from }}
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </>
        )}
        {[
          { label: "Todas as filas", value: queueId, set: setQueueId, list: data?.options.queues },
          { label: "Toda a equipe", value: userId, set: setUserId, list: data?.options.users }
        ].map((filter) => (
          <TextField
            key={filter.label}
            select
            variant="outlined"
            size="small"
            className={classes.field}
            value={filter.value}
            onChange={(e) => filter.set(e.target.value)}
            SelectProps={{ displayEmpty: true, inputProps: { "aria-label": filter.label } }}
          >
            <MenuItem value="">{filter.label}</MenuItem>
            {(filter.list || []).map((option) => (
              <MenuItem key={option.id} value={option.id}>
                {option.name}
              </MenuItem>
            ))}
          </TextField>
        ))}
        <span className={classes.spacer} />
        {loading && <CircularProgress size={20} />}
        <Tooltip title="Atualizar">
          <IconButton size="small" aria-label="Atualizar" onClick={() => load()}>
            <LuRefreshCw size={18} />
          </IconButton>
        </Tooltip>
        <Tooltip title="Baixar em Excel">
          <span>
            <IconButton size="small" aria-label="Baixar em Excel" disabled={!data} onClick={exportExcel}>
              <LuDownload size={18} />
            </IconButton>
          </span>
        </Tooltip>
      </div>

      {failed && (
        <div className={classes.card}>
          <div className={classes.empty}>
            Não foi possível carregar o painel.{" "}
            <Button color="primary" onClick={() => load()}>
              Tentar de novo
            </Button>
          </div>
        </div>
      )}

      {data && (
        <>
          <section className={classes.kpis}>
            <Kpi classes={classes} icon={LuUsers} label="Pessoas que chamaram" value={number(c.people)}>
              <Delta classes={classes} current={c.people} previous={p.people} />
              <span>{number(c.newContacts)} contatos novos</span>
            </Kpi>
            <Kpi classes={classes} icon={LuInbox} label="Atendimentos" value={number(c.attendances)}>
              <Delta classes={classes} current={c.attendances} previous={p.attendances} />
              <span>conversas abertas no período</span>
            </Kpi>
            <Kpi classes={classes} icon={LuCheckCheck} label="Resolvidos" value={number(c.resolved)}>
              <Delta classes={classes} current={c.resolved} previous={p.resolved} />
              <span>encerrados no período</span>
            </Kpi>
            <Kpi classes={classes} icon={LuUserX} label="Sem atendente" value={number(c.unattended)}>
              <Delta classes={classes} current={c.unattended} previous={p.unattended} lowerIsBetter />
              <span>encerrados sem ninguém assumir</span>
            </Kpi>
            <Kpi classes={classes} icon={LuClock} label="Tempo médio de atendimento" value={duration(c.avgHandle)}>
              <Delta classes={classes} current={c.avgHandle} previous={p.avgHandle} lowerIsBetter />
              <span>metade em até {duration(c.medianHandle)}</span>
            </Kpi>
            <Kpi classes={classes} icon={LuTimer} label="Tempo até assumir" value={duration(c.avgWait)}>
              <Delta classes={classes} current={c.avgWait} previous={p.avgWait} lowerIsBetter />
              <span>espera média do cliente</span>
            </Kpi>
            <Kpi classes={classes} icon={LuMessageSquare} label="Mensagens recebidas" value={number(c.received)}>
              <Delta classes={classes} current={c.received} previous={p.received} neutral />
              <span>{number(c.sent)} enviadas</span>
            </Kpi>
            <Kpi
              classes={classes}
              icon={LuStar}
              label="Avaliação média"
              value={data.rating.count ? data.rating.average.toLocaleString("pt-BR") : "—"}
            >
              <span>
                {data.rating.count
                  ? `${data.rating.count} avaliações · NPS ${Math.round(
                      ((data.rating.promoters - data.rating.detractors) / data.rating.count) * 100
                    )}`
                  : "nenhuma avaliação no período"}
              </span>
            </Kpi>
          </section>

          <section className={classes.split}>
            <div className={classes.card}>
              <div className={classes.title}>
                {oneDay ? "Mensagens recebidas por hora" : "Movimento por dia"}
              </div>
              <div className={classes.hint}>
                {oneDay ? "Só conversas individuais" : "Atendimentos abertos e resolvidos"}
              </div>
              {oneDay ? (
                <HourlyChart data={data.heatmap} />
              ) : (
                <DailyChart classes={classes} data={data.byDay} />
              )}
            </div>
            <div className={classes.card}>
              <div className={classes.title}>Atendimentos por fila</div>
              <div className={classes.hint}>Com o tempo até alguém assumir</div>
              <Bars
                classes={classes}
                empty="Nenhum atendimento no período."
                items={data.byQueue.map((q) => ({
                  key: q.queueId || "none",
                  name: q.name,
                  color: q.color,
                  value: q.total,
                  meta: `${q.resolved} resolvidos · assumido em ${duration(q.avgWait)}`
                }))}
              />
            </div>
          </section>

          <section className={classes.card}>
            <Heatmap classes={classes} data={data.heatmap} />
          </section>

          <section className={classes.card}>
            <div className={classes.title}>Equipe</div>
            <div className={classes.hint}>Desempenho de cada atendente no período</div>
            <Team classes={classes} users={data.byUser} />
          </section>

          <section className={classes.thirds}>
            <div className={classes.card}>
              <div className={classes.title}>Grupos mais movimentados</div>
              <div className={classes.hint}>
                {data.groups.active} de {data.groups.total} ativos · {number(data.groups.messages)} mensagens
              </div>
              <Bars
                classes={classes}
                empty="Nenhuma mensagem em grupos no período."
                items={data.groups.top.map((g) => ({
                  key: g.id,
                  name: g.name,
                  value: g.messages,
                  meta: `${g.participants} pessoas participando`
                }))}
              />
            </div>
            <div className={classes.card}>
              <div className={classes.title}>Conexões</div>
              <div className={classes.hint}>Atendimentos por número conectado</div>
              <Bars
                classes={classes}
                empty="Nenhum atendimento no período."
                items={data.byConnection.map((w) => ({
                  key: w.id,
                  name: w.name,
                  value: w.total,
                  meta: w.status === "CONNECTED" ? "● conectado" : "○ desconectado"
                }))}
              />
            </div>
            <div className={classes.card}>
              <div className={classes.title}>Satisfação</div>
              <div className={classes.hint}>Notas dadas pelos clientes</div>
              <Bars
                classes={classes}
                empty="Ative a avaliação ao encerrar para ver as notas aqui."
                items={[
                  { key: "p", name: "Promotores (9 e 10)", value: data.rating.promoters },
                  { key: "n", name: "Neutros (7 e 8)", value: data.rating.passives },
                  { key: "d", name: "Detratores (0 a 6)", value: data.rating.detractors }
                ]}
              />
            </div>
          </section>
        </>
      )}
    </div>
  );
};

export default Dashboard;
