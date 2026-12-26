import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import Button from "@material-ui/core/Button";
import Menu from "@material-ui/core/Menu";
import MenuItem from "@material-ui/core/MenuItem";
import ListItemIcon from "@material-ui/core/ListItemIcon";
import Dialog from "@material-ui/core/Dialog";
import DialogTitle from "@material-ui/core/DialogTitle";
import DialogContent from "@material-ui/core/DialogContent";
import DialogActions from "@material-ui/core/DialogActions";
import Typography from "@material-ui/core/Typography";
import CircularProgress from "@material-ui/core/CircularProgress";
import FlashOnIcon from "@material-ui/icons/FlashOn";
import ArrowDropDown from "@material-ui/icons/ArrowDropDown";
import AccountBalanceWalletOutlinedIcon from "@material-ui/icons/AccountBalanceWalletOutlined";
import RemoveCircleOutlineIcon from "@material-ui/icons/RemoveCircleOutline";
import SmartToyOutlinedIcon from "@material-ui/icons/AndroidOutlined";
import ChatBubbleOutlineIcon from "@material-ui/icons/ChatBubbleOutline";
import Autocomplete from "@mui/material/Autocomplete";
import TextField from "@mui/material/TextField";

import api from "../../services/api";
import toastError from "../../errors/toastError";

const ACOES = {
  "set-wallet": "Atrelar à carteira",
  "remove-wallet": "Remover da carteira",
  "disable-bot": "Desativar o chat automático",
  "enable-bot": "Reativar o chat automático"
};

const ContactBulkActions = ({ contactIds, disabled, onDone }) => {
  const [anchor, setAnchor] = useState(null);
  const [acao, setAcao] = useState(null);
  const [queues, setQueues] = useState([]);
  const [users, setUsers] = useState([]);
  const [queue, setQueue] = useState(null);
  const [user, setUser] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (acao !== "set-wallet") return;
    api.get("/queue").then(({ data }) => setQueues(Array.isArray(data) ? data : [])).catch(() => {});
    api.get("/users/", { params: { searchParam: "" } })
      .then(({ data }) => setUsers(data.users || []))
      .catch(() => {});
  }, [acao]);

  const abrir = (a) => {
    setAnchor(null);
    setQueue(null);
    setUser(null);
    setAcao(a);
  };

  const fechar = () => !saving && setAcao(null);

  const filasDisponiveis = user?.queues?.length ? user.queues : queues;

  const confirmar = async () => {
    if (acao === "set-wallet" && !queue) {
      toast.warning("Escolha a fila da carteira");
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.post("/contacts/bulk-update", {
        contactIds,
        action: acao,
        queueId: queue?.id || null,
        userId: user?.id || null
      });
      toast.success(`${data.updated} contato(s) atualizado(s)`);
      setAcao(null);
      onDone && onDone();
    } catch (err) {
      toastError(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Button
        variant="contained"
        color="primary"
        disabled={disabled}
        startIcon={<FlashOnIcon />}
        endIcon={<ArrowDropDown />}
        title="Ações rápidas para os contatos selecionados"
        aria-label="Ações rápidas para os contatos selecionados"
        onClick={(e) => setAnchor(e.currentTarget)}
      >
        Ações rápidas ({contactIds.length})
      </Button>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)} getContentAnchorEl={null}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}>
        <MenuItem onClick={() => abrir("set-wallet")}>
          <ListItemIcon><AccountBalanceWalletOutlinedIcon fontSize="small" /></ListItemIcon>
          Atrelar à carteira (fila e atendente)
        </MenuItem>
        <MenuItem onClick={() => abrir("remove-wallet")}>
          <ListItemIcon><RemoveCircleOutlineIcon fontSize="small" /></ListItemIcon>
          Remover da carteira
        </MenuItem>
        <MenuItem onClick={() => abrir("disable-bot")}>
          <ListItemIcon><SmartToyOutlinedIcon fontSize="small" /></ListItemIcon>
          Desativar o chat automático
        </MenuItem>
        <MenuItem onClick={() => abrir("enable-bot")}>
          <ListItemIcon><ChatBubbleOutlineIcon fontSize="small" /></ListItemIcon>
          Reativar o chat automático
        </MenuItem>
      </Menu>

      <Dialog open={Boolean(acao)} onClose={fechar} maxWidth="xs" fullWidth
        PaperProps={{ style: { borderRadius: 16 } }}>
        <DialogTitle>{acao ? ACOES[acao] : ""}</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="textSecondary" gutterBottom>
            Vale para {contactIds.length} contato(s) selecionado(s).
          </Typography>
          {acao === "set-wallet" && (
            <>
              <Autocomplete
                size="small"
                options={users}
                value={user}
                getOptionLabel={(o) => o.name || ""}
                isOptionEqualToValue={(o, v) => o.id === v.id}
                onChange={(_, v) => { setUser(v); setQueue(null); }}
                slotProps={{ popper: { style: { zIndex: 10010 } } }}
                renderInput={(p) => <TextField {...p} label="Atendente (opcional)" margin="dense" />}
              />
              <Autocomplete
                size="small"
                options={filasDisponiveis}
                value={queue}
                getOptionLabel={(o) => o.name || ""}
                isOptionEqualToValue={(o, v) => o.id === v.id}
                onChange={(_, v) => setQueue(v)}
                slotProps={{ popper: { style: { zIndex: 10010 } } }}
                renderInput={(p) => <TextField {...p} label="Fila (obrigatória)" margin="dense" />}
              />
              <Typography variant="caption" color="textSecondary">
                Sem atendente, a carteira fica só com a fila: o ticket entra pendente para o time.
              </Typography>
            </>
          )}
          {acao === "remove-wallet" && (
            <Typography variant="body2">Os contatos ficam sem carteira.</Typography>
          )}
          {acao === "disable-bot" && (
            <Typography variant="body2">O chatbot/fluxo não responde mais a esses contatos.</Typography>
          )}
          {acao === "enable-bot" && (
            <Typography variant="body2">O chatbot/fluxo volta a responder a esses contatos.</Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={fechar} disabled={saving}>Cancelar</Button>
          <Button onClick={confirmar} color="primary" variant="contained" disabled={saving}
            startIcon={saving ? <CircularProgress size={16} /> : null}>
            Aplicar
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default ContactBulkActions;
