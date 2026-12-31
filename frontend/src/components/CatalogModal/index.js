import React, { useEffect, useState } from "react";
import {
  Avatar, Button, Dialog, DialogActions, DialogContent, DialogTitle, List, ListItem,
  ListItemAvatar, ListItemText, TextField, Typography
} from "@material-ui/core";

import api from "../../services/api";
import toastError from "../../errors/toastError";

/** Escolhe um produto do catálogo e manda na conversa, com foto e preço. */
export default function CatalogModal({ open, ticketId, onClose }) {
  const [products, setProducts] = useState([]);
  const [term, setTerm] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (open) api.get("/catalog").then(({ data }) => setProducts(data)).catch(toastError);
  }, [open]);

  const send = async product => {
    setSending(true);
    try {
      await api.post(`/catalog/${product.id}/send/${ticketId}`);
      onClose();
    } catch (err) {
      toastError(err);
    }
    setSending(false);
  };

  const filtered = products.filter(product => product.name.toLowerCase().includes(term.toLowerCase()));

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Enviar do catálogo</DialogTitle>
      <DialogContent>
        <TextField fullWidth variant="outlined" margin="dense" label="Buscar produto" value={term} onChange={e => setTerm(e.target.value)} />
        {filtered.length === 0 && <Typography variant="body2">Nenhum produto. Cadastre em Catálogo, no menu.</Typography>}
        <List>
          {filtered.map(product => (
            <ListItem button key={product.id} disabled={sending} onClick={() => send(product)}>
              <ListItemAvatar>
                <Avatar variant="rounded" src={product.imageUrl || undefined} />
              </ListItemAvatar>
              <ListItemText
                primary={product.name}
                secondary={Number(product.price).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              />
            </ListItem>
          ))}
        </List>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Fechar</Button>
      </DialogActions>
    </Dialog>
  );
}
