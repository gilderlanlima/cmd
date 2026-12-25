import React, { useCallback, useContext, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { makeStyles } from "@material-ui/core/styles";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Paper,
  TextField,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from "@material-ui/core";
import {
  FileCopyOutlined,
  LinkOutlined,
  PersonAddOutlined,
  PowerSettingsNewOutlined,
  Refresh,
  ReportProblemOutlined,
} from "@material-ui/icons";
import { formatDistanceToNow, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

import MainContainer from "../../components/MainContainer";
import MainHeader from "../../components/MainHeader";
import MainHeaderButtonsWrapper from "../../components/MainHeaderButtonsWrapper";
import Title from "../../components/Title";
import ConfirmationModal from "../../components/ConfirmationModal";
import ForbiddenPage from "../../components/ForbiddenPage";
import { AuthContext } from "../../context/Auth/AuthContext";
import api from "../../services/api";
import toastError from "../../errors/toastError";

const useStyles = makeStyles((theme) => ({
  subtitulo: { color: theme.palette.text.secondary, fontSize: 13, marginTop: 2 },
  cards: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
    gap: theme.spacing(2),
  },
  card: {
    padding: theme.spacing(2),
    borderRadius: 12,
    border: `1px solid ${theme.palette.divider}`,
    boxShadow: "none",
    display: "flex",
    flexDirection: "column",
    gap: 4,
  },
  cardRotulo: { fontSize: 12, color: theme.palette.text.secondary },
  cardValor: { fontSize: 26, fontWeight: 600, lineHeight: 1.2 },
  cardNota: { fontSize: 12, color: theme.palette.text.secondary },
  tabela: {
    borderRadius: 12,
    border: `1px solid ${theme.palette.divider}`,
    boxShadow: "none",
    overflowX: "auto",
  },
  tabelaTopo: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing(1),
    padding: theme.spacing(1.5, 2),
    borderBottom: `1px solid ${theme.palette.divider}`,
  },
  tabelaTitulo: { fontWeight: 600, fontSize: 14 },
  api: { display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: theme.palette.text.secondary },
  apiUrl: { fontFamily: "monospace", color: theme.palette.text.primary },
  pontoIntegracao: { width: 8, height: 8, borderRadius: "50%", display: "inline-block" },
  empresa: { display: "flex", alignItems: "center", gap: theme.spacing(1.5) },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 10,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: 600,
    fontSize: 14,
    color: theme.palette.primary.main,
    background: theme.palette.action.hover,
    flexShrink: 0,
  },
  nome: { fontWeight: 600, fontSize: 14, lineHeight: 1.2 },
  idExterno: { fontSize: 12, color: theme.palette.text.secondary },
  situacao: { display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13 },
  ponto: { width: 8, height: 8, borderRadius: "50%" },
  alerta: {
    display: "inline-flex",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
    fontSize: 12,
    color: "#b45309",
  },
  modo: {
    display: "block",
    width: "100%",
    textAlign: "left",
    font: "inherit",
    color: "inherit",
    cursor: "pointer",
    padding: theme.spacing(1.5, 2),
    marginBottom: theme.spacing(1.5),
    borderRadius: 10,
    border: `1px solid ${theme.palette.divider}`,
    background: "transparent",
    "&:hover": { background: theme.palette.action.hover },
  },
  modoAtivo: { borderColor: theme.palette.primary.main, background: theme.palette.action.hover },
  modoTitulo: { fontWeight: 600, fontSize: 14 },
  modoTexto: { fontSize: 13, color: theme.palette.text.secondary, marginTop: 2 },
  credencial: {
    fontFamily: "monospace",
    fontSize: 14,
    padding: theme.spacing(1.5),
    borderRadius: 8,
    background: theme.palette.action.hover,
    margin: theme.spacing(1, 0),
    wordBreak: "break-all",
  },
  selo: {
    display: "inline-block",
    marginTop: 4,
    fontSize: 11,
    fontWeight: 600,
    padding: "1px 8px",
    borderRadius: 20,
    background: theme.palette.action.selected,
    color: theme.palette.text.secondary,
  },
  vazio: {
    padding: theme.spacing(6, 2),
    textAlign: "center",
    color: theme.palette.text.secondary,
    fontSize: 14,
  },
}));

const SITUACAO = {
  connected: { texto: "Conectado", cor: "#2e7d32" },
  qrcode: { texto: "Aguardando leitura do QR", cor: "#ed6c02" },
  connecting: { texto: "Conectando", cor: "#ed6c02" },
  disconnected: { texto: "Desconectado", cor: "#9e9e9e" },
};

const copiar = async (texto) => {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch (e) {
    return false;
  }
};

const formatarTelefone = (n) => {
  const d = String(n || "").replace(/\D/g, "");
  if (d.length === 13) return `+${d.slice(0, 2)} (${d.slice(2, 4)}) ${d.slice(4, 9)}-${d.slice(9)}`;
  if (d.length === 12) return `+${d.slice(0, 2)} (${d.slice(2, 4)}) ${d.slice(4, 8)}-${d.slice(8)}`;
  return n || "—";
};

const traduzirAviso = (erro) => {
  if (!erro) return null;
  if (/ENOTFOUND|ECONNREFUSED|EAI_AGAIN|timeout|ETIMEDOUT/i.test(erro)) {
    return "O BolsoOS não recebeu o último aviso (endereço do BolsoOS inacessível). O status continua certo ao atualizar a tela.";
  }
  return "Falha ao avisar o BolsoOS sobre o último evento.";
};

const BolsoOS = () => {
  const classes = useStyles();
  const { user } = useContext(AuthContext);
  const [dados, setDados] = useState({ configured: true, apiUrl: "", companies: [] });
  const [carregando, setCarregando] = useState(true);
  const [desconectar, setDesconectar] = useState(null);
  const [ativar, setAtivar] = useState(null);
  const [modo, setModo] = useState("managed");
  const [emailCliente, setEmailCliente] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [credenciais, setCredenciais] = useState(null);

  const carregar = useCallback(async () => {
    try {
      const { data } = await api.get("/bolsoos/painel");
      setDados(data);
    } catch (err) {
      toastError(err);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    if (!user.super) return undefined;
    carregar();
    const t = setInterval(carregar, 10000);
    return () => clearInterval(t);
  }, [carregar, user.super]);

  const gerarLink = async (empresa) => {
    try {
      const { data } = await api.post(`/bolsoos/painel/${empresa.id}/link`);
      const copiado = await copiar(data.url);
      toast.success(copiado ? "Link de conexão copiado. Vale por 24 horas." : data.url);
    } catch (err) {
      toastError(err);
    }
  };

  const confirmarDesconexao = async () => {
    const empresa = desconectar;
    setDesconectar(null);
    try {
      await api.post(`/bolsoos/painel/${empresa.id}/desconectar`);
      toast.success("WhatsApp desconectado.");
      carregar();
    } catch (err) {
      toastError(err);
    }
  };

  const abrirAtivacao = (empresa) => {
    setAtivar(empresa);
    setModo("managed");
    setEmailCliente("");
  };

  const confirmarAtivacao = async () => {
    setSalvando(true);
    try {
      const { data } = await api.post(`/bolsoos/painel/${ativar.id}/ativar`, {
        mode: modo,
        email: emailCliente,
      });
      setAtivar(null);
      if (data.accessMode === "client") {
        setCredenciais({ ...data, empresa: ativar.name });
      } else {
        toast.success("Empresa ativada. Você gerencia a conexão.");
      }
      carregar();
    } catch (err) {
      toastError(err);
    } finally {
      setSalvando(false);
    }
  };

  if (!user.super) return <ForbiddenPage />;

  const empresas = dados.companies;
  const conectadas = empresas.filter((c) => c.status === "connected").length;
  const mensagens = empresas.reduce((soma, c) => soma + (c.messagesMonth || 0), 0);

  return (
    <MainContainer>
      <ConfirmationModal
        title="Desconectar WhatsApp"
        open={Boolean(desconectar)}
        onClose={() => setDesconectar(null)}
        onConfirm={confirmarDesconexao}
      >
        {desconectar ? `Desconectar o WhatsApp de ${desconectar.name}? A empresa precisará ler o QR Code de novo.` : ""}
      </ConfirmationModal>

      <Dialog open={Boolean(ativar)} onClose={() => setAtivar(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Ativar empresa no CRM</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="textSecondary" style={{ marginBottom: 16 }}>
            {ativar?.name}. O WhatsApp conectado é o mesmo para o BolsoOS e para o CRM: não é preciso conectar duas vezes.
          </Typography>
          <button
            type="button"
            className={`${classes.modo} ${modo === "managed" ? classes.modoAtivo : ""}`}
            onClick={() => setModo("managed")}
          >
            <div className={classes.modoTitulo}>Eu gerencio a conexão</div>
            <div className={classes.modoTexto}>
              A conexão fica comigo, inclusive para o marketing da empresa falar com os clientes dela.
            </div>
          </button>
          <button
            type="button"
            className={`${classes.modo} ${modo === "client" ? classes.modoAtivo : ""}`}
            onClick={() => setModo("client")}
          >
            <div className={classes.modoTitulo}>Criar conta para o cliente</div>
            <div className={classes.modoTexto}>
              O cliente ganha acesso próprio ao CRM, com e-mail e senha. Depois disso eu não gerencio mais a empresa.
            </div>
          </button>
          {modo === "client" && (
            <TextField
              label="E-mail de acesso do cliente"
              type="email"
              fullWidth
              variant="outlined"
              value={emailCliente}
              onChange={(e) => setEmailCliente(e.target.value)}
              autoFocus
            />
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAtivar(null)}>Cancelar</Button>
          <Button
            color="primary"
            variant="contained"
            disabled={salvando || (modo === "client" && !emailCliente.trim())}
            onClick={confirmarAtivacao}
          >
            Ativar
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(credenciais)} onClose={() => setCredenciais(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Conta criada</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="textSecondary">
            Envie estes dados para {credenciais?.empresa}. A senha aparece só agora; o cliente deve trocá-la no primeiro acesso.
          </Typography>
          <div className={classes.credencial}>
            Endereço: {credenciais?.loginUrl}
            <br />
            E-mail: {credenciais?.email}
            <br />
            Senha: {credenciais?.password}
          </div>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={async () => {
              const ok = await copiar(
                `Endereço: ${credenciais.loginUrl}\nE-mail: ${credenciais.email}\nSenha: ${credenciais.password}`
              );
              if (ok) toast.success("Dados copiados.");
            }}
          >
            Copiar
          </Button>
          <Button color="primary" variant="contained" onClick={() => setCredenciais(null)}>
            Concluir
          </Button>
        </DialogActions>
      </Dialog>

      <MainHeader>
        <div>
          <Title>Empresas do BolsoOS</Title>
          <div className={classes.subtitulo}>Acompanhe e conecte o WhatsApp das empresas que usam o BolsoOS.</div>
        </div>
        <MainHeaderButtonsWrapper>
          <Tooltip title="Atualizar">
            <IconButton onClick={carregar} size="small" aria-label="Atualizar">
              <Refresh />
            </IconButton>
          </Tooltip>
        </MainHeaderButtonsWrapper>
      </MainHeader>

      <div className={classes.cards}>
        <Paper className={classes.card} variant="outlined">
          <span className={classes.cardRotulo}>Empresas ligadas</span>
          <span className={classes.cardValor}>{empresas.length}</span>
          <span className={classes.cardNota}>cadastradas pelo BolsoOS</span>
        </Paper>
        <Paper className={classes.card} variant="outlined">
          <span className={classes.cardRotulo}>WhatsApp conectado</span>
          <span className={classes.cardValor}>
            {conectadas}
            <span style={{ fontSize: 15, fontWeight: 400 }}> de {empresas.length}</span>
          </span>
          <span className={classes.cardNota}>{empresas.length - conectadas} aguardando conexão</span>
        </Paper>
        <Paper className={classes.card} variant="outlined">
          <span className={classes.cardRotulo}>Mensagens no mês</span>
          <span className={classes.cardValor}>{mensagens}</span>
          <span className={classes.cardNota}>enviadas pelo BolsoOS</span>
        </Paper>
      </div>

      <Paper className={classes.tabela} variant="outlined">
        <div className={classes.tabelaTopo}>
          <span className={classes.tabelaTitulo}>Empresas</span>
          <div className={classes.api}>
            <span
              className={classes.pontoIntegracao}
              style={{ background: dados.configured ? "#2e7d32" : "#c62828" }}
            />
            {dados.configured ? "Integração ativa" : "Chave do parceiro não definida"}
            <span>·</span>
            <span className={classes.apiUrl}>{dados.apiUrl || "-"}</span>
            <Tooltip title="Copiar endereço da API">
              <IconButton
                size="small"
                aria-label="Copiar endereço da API"
                onClick={async () => (await copiar(dados.apiUrl)) && toast.success("Endereço copiado.")}
              >
                <FileCopyOutlined style={{ fontSize: 16 }} />
              </IconButton>
            </Tooltip>
          </div>
        </div>

        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Empresa</TableCell>
              <TableCell>Situação</TableCell>
              <TableCell>Número</TableCell>
              <TableCell align="right">Mensagens no mês</TableCell>
              <TableCell>Último aviso</TableCell>
              <TableCell align="center">Ações</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {empresas.map((c) => {
              const s = SITUACAO[c.status] || SITUACAO.disconnected;
              const aviso = traduzirAviso(c.lastError);
              return (
                <TableRow key={c.id} hover>
                  <TableCell>
                    <div className={classes.empresa}>
                      <div className={classes.avatar}>{(c.name || "?").charAt(0).toUpperCase()}</div>
                      <div>
                        <div className={classes.nome}>{c.name}</div>
                        <div className={classes.idExterno}>ID no BolsoOS: {c.externalId}</div>
                        <span className={classes.selo}>
                          {c.accessMode === "client"
                            ? `Conta do cliente${c.clientEmail ? ` (${c.clientEmail})` : ""}`
                            : c.accessMode === "managed"
                            ? "Gerenciada por mim"
                            : "Só envia mensagens do BolsoOS"}
                        </span>
                        {aviso && (
                          <Tooltip title={c.lastError}>
                            <div className={classes.alerta}>
                              <ReportProblemOutlined style={{ fontSize: 14 }} />
                              {aviso}
                            </div>
                          </Tooltip>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className={classes.situacao}>
                      <span className={classes.ponto} style={{ background: s.cor }} />
                      {s.texto}
                    </span>
                  </TableCell>
                  <TableCell>{formatarTelefone(c.phone)}</TableCell>
                  <TableCell align="right">{c.messagesMonth}</TableCell>
                  <TableCell>
                    {c.lastEventAt
                      ? formatDistanceToNow(parseISO(c.lastEventAt), { addSuffix: true, locale: ptBR })
                      : "—"}
                  </TableCell>
                  <TableCell align="center">
                    {c.accessMode !== "client" && (
                      <Tooltip title="Ativar empresa no CRM">
                        <IconButton size="small" aria-label="Ativar empresa no CRM" onClick={() => abrirAtivacao(c)}>
                          <PersonAddOutlined fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                    {c.accessMode !== "client" && (
                    <Tooltip title="Copiar link de conexão">
                      <IconButton size="small" aria-label="Copiar link de conexão" onClick={() => gerarLink(c)}>
                        <LinkOutlined fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    )}
                    {c.accessMode !== "client" && (
                    <Tooltip title="Desconectar WhatsApp">
                      <span>
                        <IconButton
                          size="small"
                          aria-label="Desconectar WhatsApp"
                          disabled={c.status === "disconnected"}
                          onClick={() => setDesconectar(c)}
                        >
                          <PowerSettingsNewOutlined fontSize="small" />
                        </IconButton>
                      </span>
                    </Tooltip>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>

        {!carregando && empresas.length === 0 && (
          <Typography className={classes.vazio} component="div">
            Nenhuma empresa conectada ainda. Elas aparecem aqui quando o cliente clica em Conectar WhatsApp no BolsoOS.
          </Typography>
        )}
      </Paper>
    </MainContainer>
  );
};

export default BolsoOS;
