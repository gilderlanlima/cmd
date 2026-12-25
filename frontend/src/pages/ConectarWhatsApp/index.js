import React, { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import QRCode from "qrcode.react";
import { makeStyles } from "@material-ui/core/styles";
import { Button, CircularProgress, Typography } from "@material-ui/core";
import { CheckCircleOutline, CropFree, VerifiedUser } from "@material-ui/icons";

import { openApi } from "../../services/api";
import logo from "../../assets/logo.png";

const useStyles = makeStyles((theme) => ({
  page: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: theme.spacing(2),
    background: theme.palette.type === "dark" ? "#0f1419" : "#f4f6fa",
  },
  card: {
    width: "100%",
    maxWidth: 460,
    padding: theme.spacing(4),
    borderRadius: 14,
    background: theme.palette.background.paper,
    boxShadow: "0 8px 30px rgba(15, 23, 42, 0.10)",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: theme.spacing(2),
    textAlign: "center",
  },
  logo: { height: 36, objectFit: "contain" },
  empresa: { color: theme.palette.text.secondary },
  options: { width: "100%", display: "flex", flexDirection: "column", gap: theme.spacing(1.5) },
  option: {
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(1.5),
    padding: theme.spacing(1.5, 2),
    border: `1px solid ${theme.palette.divider}`,
    borderRadius: 10,
    textAlign: "left",
    background: "transparent",
    color: theme.palette.text.primary,
    cursor: "pointer",
    font: "inherit",
    transition: "border-color .15s, background .15s",
    "&:hover:not(:disabled)": {
      borderColor: theme.palette.primary.main,
      background: theme.palette.action.hover,
    },
    "&:disabled": { opacity: 0.55, cursor: "not-allowed" },
  },
  optionText: { flex: 1 },
  optionTitle: { fontWeight: 600, fontSize: 14 },
  optionHint: { fontSize: 12, color: theme.palette.text.secondary },
  soon: {
    fontSize: 11,
    fontWeight: 600,
    padding: "2px 8px",
    borderRadius: 20,
    background: theme.palette.action.selected,
    color: theme.palette.text.secondary,
  },
  qr: {
    padding: theme.spacing(1.5),
    background: "#fff",
    borderRadius: 10,
    border: `1px solid ${theme.palette.divider}`,
    lineHeight: 0,
  },
  steps: {
    margin: 0,
    paddingLeft: theme.spacing(2.5),
    textAlign: "left",
    fontSize: 13,
    color: theme.palette.text.secondary,
    lineHeight: 1.7,
  },
  ok: { color: "#2e7d32", fontSize: 56 },
  foot: { fontSize: 12, color: theme.palette.text.secondary },
}));

const ConectarWhatsApp = () => {
  const classes = useStyles();
  const { token } = useParams();
  const [estado, setEstado] = useState(null);
  const [erro, setErro] = useState(null);
  const [escolheu, setEscolheu] = useState(false);
  const [iniciando, setIniciando] = useState(false);
  const ativo = useRef(true);

  const carregar = useCallback(async () => {
    try {
      const { data } = await openApi.get(`/partner/public/${token}`);
      if (ativo.current) {
        setEstado(data);
        setErro(null);
      }
    } catch (e) {
      if (ativo.current) {
        setErro(
          e?.response?.status === 404
            ? "Este link expirou ou não é válido. Peça um novo link no sistema."
            : "Não foi possível falar com o servidor. Tente de novo em instantes."
        );
      }
    }
  }, [token]);

  useEffect(() => {
    ativo.current = true;
    carregar();
    const t = setInterval(carregar, 3000);
    return () => {
      ativo.current = false;
      clearInterval(t);
    };
  }, [carregar]);

  const escolherQr = async () => {
    setEscolheu(true);
    setIniciando(true);
    try {
      await openApi.post(`/partner/public/${token}/start`);
    } catch (e) {
      setErro("Não foi possível iniciar a conexão. Tente de novo.");
      setEscolheu(false);
    } finally {
      setIniciando(false);
      carregar();
    }
  };

  const conectado = estado?.status === "connected";
  const aguardando = escolheu || estado?.status === "qrcode" || estado?.status === "connecting";

  return (
    <div className={classes.page}>
      <div className={classes.card}>
        <img src={logo} alt="" className={classes.logo} />

        {erro && !estado && <Typography color="error">{erro}</Typography>}

        {!erro && !estado && <CircularProgress size={28} />}

        {estado && (
          <Typography variant="body2" className={classes.empresa}>
            {estado.company}
          </Typography>
        )}

        {estado && conectado && (
          <>
            <CheckCircleOutline className={classes.ok} />
            <Typography variant="h6">WhatsApp conectado</Typography>
            <Typography variant="body2" color="textSecondary">
              {estado.phone ? `O número ${estado.phone} já está pronto para enviar mensagens. ` : ""}
              Pode fechar esta janela e voltar ao sistema.
            </Typography>
          </>
        )}

        {estado && !conectado && !aguardando && (
          <>
            <Typography variant="h6">Conectar WhatsApp</Typography>
            <Typography variant="body2" color="textSecondary">
              Escolha como deseja conectar o número da empresa.
            </Typography>
            <div className={classes.options}>
              <button type="button" className={classes.option} disabled title="Disponível em breve">
                <VerifiedUser color="action" />
                <span className={classes.optionText}>
                  <div className={classes.optionTitle}>WhatsApp Oficial (API da Meta)</div>
                  <div className={classes.optionHint}>Número verificado, com selo e limites oficiais</div>
                </span>
                <span className={classes.soon}>Em breve</span>
              </button>
              <button type="button" className={classes.option} onClick={escolherQr} title="Conectar lendo um QR Code">
                <CropFree color="primary" />
                <span className={classes.optionText}>
                  <div className={classes.optionTitle}>QR Code</div>
                  <div className={classes.optionHint}>Leia com o WhatsApp do celular da empresa</div>
                </span>
              </button>
            </div>
          </>
        )}

        {estado && !conectado && aguardando && (
          <>
            <Typography variant="h6">Leia o QR Code</Typography>
            {estado.qrcode ? (
              <div className={classes.qr}>
                <QRCode value={estado.qrcode} size={236} />
              </div>
            ) : (
              <div style={{ padding: 56 }}>
                <CircularProgress size={32} />
              </div>
            )}
            <ol className={classes.steps}>
              <li>Abra o WhatsApp no celular da empresa.</li>
              <li>Toque em Aparelhos conectados e depois em Conectar um aparelho.</li>
              <li>Aponte a câmera para este código.</li>
            </ol>
            {!estado.qrcode && !iniciando && (
              <Button size="small" variant="outlined" onClick={escolherQr}>
                Gerar novo código
              </Button>
            )}
          </>
        )}

        <Typography className={classes.foot}>Conexão segura. O link vale por 24 horas.</Typography>
      </div>
    </div>
  );
};

export default ConectarWhatsApp;
