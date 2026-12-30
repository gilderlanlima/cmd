import React, { useContext, useEffect, useState } from "react";
import {
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  TextField,
  Typography
} from "@material-ui/core";
import { toast } from "react-toastify";

import api from "../../services/api";
import toastError from "../../errors/toastError";
import { AuthContext } from "../../context/Auth/AuthContext";
import ButtonWithSpinner from "../ButtonWithSpinner";

const TYPES = [
  { value: "CNPJ", label: "CNPJ" },
  { value: "CPF", label: "CPF" },
  { value: "PHONE", label: "Telefone" },
  { value: "EMAIL", label: "E-mail" },
  { value: "EVP", label: "Chave aleatória" }
];

const EMPTY = { name: "", keyType: "CNPJ", key: "" };

const PixKeyModal = ({ open, onClose, ticketId }) => {
  const { user } = useContext(AuthContext);
  const isAdmin = user?.profile === "admin";

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(EMPTY);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    api
      .get("/pix-key")
      .then(({ data }) => {
        setSaved(data);
        setForm(data || EMPTY);
        setEditing(!data);
      })
      .catch(toastError)
      .finally(() => setLoading(false));
  }, [open]);

  const change = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSave = async () => {
    setBusy(true);
    try {
      const { data } = await api.put("/pix-key", form);
      setSaved(data);
      setForm(data);
      setEditing(false);
      toast.success("Chave Pix salva.");
    } catch (err) {
      toastError(err);
    }
    setBusy(false);
  };

  const handleSend = async () => {
    setBusy(true);
    try {
      await api.post(`/messages-pix/${ticketId}`);
      onClose();
    } catch (err) {
      toastError(err);
    }
    setBusy(false);
  };

  const typeLabel = TYPES.find((t) => t.value === saved?.keyType)?.label;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Chave Pix</DialogTitle>
      <DialogContent dividers>
        {loading ? (
          <CircularProgress size={24} />
        ) : editing && !isAdmin ? (
          <Typography>
            Nenhuma chave Pix cadastrada. Peça ao administrador para cadastrar.
          </Typography>
        ) : editing ? (
          <>
            <TextField
              label="Nome do recebedor"
              value={form.name}
              onChange={change("name")}
              variant="outlined"
              margin="dense"
              fullWidth
              autoFocus
            />
            <TextField
              select
              label="Tipo de chave"
              value={form.keyType}
              onChange={change("keyType")}
              variant="outlined"
              margin="dense"
              fullWidth
            >
              {TYPES.map((t) => (
                <MenuItem key={t.value} value={t.value}>
                  {t.label}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Chave"
              value={form.key}
              onChange={change("key")}
              variant="outlined"
              margin="dense"
              fullWidth
            />
          </>
        ) : (
          <>
            <Typography variant="subtitle1">
              <strong>{saved?.name}</strong>
            </Typography>
            <Typography color="textSecondary">
              {typeLabel}: {saved?.key}
            </Typography>
          </>
        )}
      </DialogContent>
      <DialogActions>
        {!loading && !editing && isAdmin && (
          <Button onClick={() => setEditing(true)} disabled={busy}>
            Alterar
          </Button>
        )}
        <Button onClick={onClose} disabled={busy}>
          Cancelar
        </Button>
        {!loading && editing && isAdmin && (
          <ButtonWithSpinner
            color="primary"
            variant="contained"
            loading={busy}
            onClick={handleSave}
          >
            Salvar
          </ButtonWithSpinner>
        )}
        {!loading && !editing && (
          <ButtonWithSpinner
            color="primary"
            variant="contained"
            loading={busy}
            onClick={handleSend}
          >
            Enviar
          </ButtonWithSpinner>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default PixKeyModal;
