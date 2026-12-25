import React, { useCallback, useContext, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { makeStyles } from "@material-ui/core/styles";
import {
  Chip,
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from "@material-ui/core";
import { FileCopyOutlined, LinkOutlined, PowerSettingsNewOutlined, Refresh } from "@material-ui/icons";
import { format, parseISO } from "date-fns";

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
  paper: {
    flex: 1,
    overflowX: "auto",
    borderRadius: 10,
    boxShadow: "rgba(0, 0, 0, 0.1) 0px 4px 12px",
  },
  resumo: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: theme.spacing(2),
    padding: theme.spacing(1.5, 2),
    borderBottom: `1px solid ${theme.palette.divider}`,
  },
  resumoItem: { display: "flex", alignItems: "center", gap: theme.spacing(1) },
  rotulo: { fontSize: 12, color: theme.palette.text.secondary },
  endereco: {
    fontFamily: "monospace",
    fontSize: 12,
    padding: "2px 8px",
    borderRadius: 6,
    background: theme.palette.action.hover,
  },
  vazio: { padding: theme.spacing(5), textAlign: "center", color: theme.palette.text.secondary },
  erro: { fontSize: 12, color: theme.palette.error.main },
}));

const STATUS = {
  connected: { texto: "Conectado", cor: "#2e7d32" },
  qrcode: { texto: "Aguardando leitura", cor: "#ed6c02" },
  connecting: { texto: "Conectando", cor: "#ed6c02" },
  disconnected: { texto: "Desconectado", cor: "#757575" },
};

const copiar = async (texto) => {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch (e) {
    return false;
  }
};

const BolsoOS = () => {
  const classes = useStyles();
  const { user } = useContext(AuthContext);
  const [dados, setDados] = useState({ configured: true, apiUrl: "", companies: [] });
  const [carregando, setCarregando] = useState(true);
  const [desconectar, setDesconectar] = useState(null);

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
      toast.success(copiado ? "Link de conexão copiado (vale por 24 horas)." : data.url);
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

  if (!user.super) return <ForbiddenPage />;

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

      <MainHeader>
        <Title>Empresas do BolsoOS</Title>
        <MainHeaderButtonsWrapper>
          <Tooltip title="Atualizar">
            <IconButton onClick={carregar} size="small" aria-label="Atualizar">
              <Refresh />
            </IconButton>
          </Tooltip>
        </MainHeaderButtonsWrapper>
      </MainHeader>

      <Paper className={classes.paper} variant="outlined">
        <div className={classes.resumo}>
          <div className={classes.resumoItem}>
            <span className={classes.rotulo}>Integração</span>
            <Chip
              size="small"
              label={dados.configured ? "Ativa" : "Chave do parceiro não definida"}
              style={{ background: dados.configured ? "#2e7d32" : "#c62828", color: "#fff" }}
            />
          </div>
          <div className={classes.resumoItem}>
            <span className={classes.rotulo}>Endereço da API</span>
            <span className={classes.endereco}>{dados.apiUrl || "-"}</span>
            <Tooltip title="Copiar endereço">
              <IconButton
                size="small"
                aria-label="Copiar endereço"
                onClick={async () => (await copiar(dados.apiUrl)) && toast.success("Endereço copiado.")}
              >
                <FileCopyOutlined fontSize="small" />
              </IconButton>
            </Tooltip>
          </div>
          <div className={classes.resumoItem}>
            <span className={classes.rotulo}>Empresas ligadas</span>
            <strong>{dados.companies.length}</strong>
          </div>
        </div>

        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Empresa</TableCell>
              <TableCell>ID no BolsoOS</TableCell>
              <TableCell>WhatsApp</TableCell>
              <TableCell>Número</TableCell>
              <TableCell align="right">Mensagens no mês</TableCell>
              <TableCell>Último aviso</TableCell>
              <TableCell align="center">Ações</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {dados.companies.map((c) => {
              const s = STATUS[c.status] || STATUS.disconnected;
              return (
                <TableRow key={c.id} hover>
                  <TableCell>
                    <Typography variant="body2">{c.name}</Typography>
                    {c.lastError && <div className={classes.erro}>{c.lastError}</div>}
                  </TableCell>
                  <TableCell>{c.externalId}</TableCell>
                  <TableCell>
                    <Chip size="small" label={s.texto} style={{ background: s.cor, color: "#fff" }} />
                  </TableCell>
                  <TableCell>{c.phone || "-"}</TableCell>
                  <TableCell align="right">{c.messagesMonth}</TableCell>
                  <TableCell>{c.lastEventAt ? format(parseISO(c.lastEventAt), "dd/MM/yyyy HH:mm") : "-"}</TableCell>
                  <TableCell align="center">
                    <Tooltip title="Copiar link de conexão">
                      <IconButton size="small" aria-label="Copiar link de conexão" onClick={() => gerarLink(c)}>
                        <LinkOutlined fontSize="small" />
                      </IconButton>
                    </Tooltip>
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
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>

        {!carregando && dados.companies.length === 0 && (
          <div className={classes.vazio}>
            Nenhuma empresa do BolsoOS conectada ainda. Elas aparecem aqui quando o cliente clica em Conectar WhatsApp no BolsoOS.
          </div>
        )}
      </Paper>
    </MainContainer>
  );
};

export default BolsoOS;
