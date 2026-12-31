import React, { useCallback, useContext, useEffect, useState } from "react";
import {
  Button, Card, CardActions, CardContent, CardMedia, Dialog, DialogActions, DialogContent,
  DialogTitle, Grid, Paper, TextField, Typography
} from "@material-ui/core";
import { makeStyles } from "@material-ui/core/styles";

import MainContainer from "../../components/MainContainer";
import MainHeader from "../../components/MainHeader";
import MainHeaderButtonsWrapper from "../../components/MainHeaderButtonsWrapper";
import Title from "../../components/Title";
import ConfirmationModal from "../../components/ConfirmationModal";
import { AuthContext } from "../../context/Auth/AuthContext";
import api from "../../services/api";
import toastError from "../../errors/toastError";

const useStyles = makeStyles(theme => ({
  paper: { flex: 1, overflow: "auto", padding: theme.spacing(2), ...theme.scrollbarStyles }
}));

const money = value => Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const EMPTY = { name: "", price: "", description: "", image: null };

export default function Catalog() {
  const classes = useStyles();
  const { user } = useContext(AuthContext);
  const [products, setProducts] = useState([]);
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [saving, setSaving] = useState(false);
  const isAdmin = user.profile === "admin";

  const load = useCallback(() => {
    api.get("/catalog").then(({ data }) => setProducts(data)).catch(toastError);
  }, []);

  useEffect(load, [load]);

  const save = async () => {
    const form = new FormData();
    ["name", "price", "description"].forEach(field => form.append(field, editing[field] ?? ""));
    if (editing.image) form.append("image", editing.image);
    setSaving(true);
    try {
      if (editing.id) await api.put(`/catalog/${editing.id}`, form);
      else await api.post("/catalog", form);
      setEditing(null);
      load();
    } catch (err) {
      toastError(err);
    }
    setSaving(false);
  };

  const change = field => e => setEditing({ ...editing, [field]: e.target.value });

  return (
    <MainContainer>
      <ConfirmationModal
        title={`Apagar ${removing?.name}?`}
        open={Boolean(removing)}
        onClose={() => setRemoving(null)}
        onConfirm={() => api.delete(`/catalog/${removing.id}`).then(load).catch(toastError)}
      >
        O produto sai do catálogo. As mensagens já enviadas continuam.
      </ConfirmationModal>

      <Dialog open={Boolean(editing)} onClose={() => setEditing(null)} fullWidth maxWidth="sm">
        <DialogTitle>{editing?.id ? "Editar produto" : "Novo produto"}</DialogTitle>
        {editing && (
          <DialogContent>
            <TextField fullWidth margin="dense" variant="outlined" label="Nome" value={editing.name} onChange={change("name")} inputProps={{ maxLength: 120 }} />
            <TextField fullWidth margin="dense" variant="outlined" label="Preço (R$)" type="number" value={editing.price} onChange={change("price")} inputProps={{ min: 0, step: "0.01" }} />
            <TextField fullWidth margin="dense" variant="outlined" label="Descrição" multiline minRows={3} rows={3} value={editing.description} onChange={change("description")} />
            <Typography variant="body2">Foto (JPG, PNG ou WEBP até 5 MB)</Typography>
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setEditing({ ...editing, image: e.target.files[0] })} />
          </DialogContent>
        )}
        <DialogActions>
          <Button onClick={() => setEditing(null)}>Cancelar</Button>
          <Button color="primary" variant="contained" disabled={saving || !editing?.name?.trim()} onClick={save}>Salvar</Button>
        </DialogActions>
      </Dialog>

      <MainHeader>
        <Title>Catálogo</Title>
        <MainHeaderButtonsWrapper>
          {isAdmin && (
            <Button variant="contained" color="primary" onClick={() => setEditing(EMPTY)}>Novo produto</Button>
          )}
        </MainHeaderButtonsWrapper>
      </MainHeader>

      <Paper className={classes.paper} variant="outlined">
        {products.length === 0 && <Typography>Nenhum produto cadastrado.</Typography>}
        <Grid container spacing={2}>
          {products.map(product => (
            <Grid item xs={12} sm={6} md={3} key={product.id}>
              <Card variant="outlined">
                {product.imageUrl && <CardMedia component="img" height="160" image={product.imageUrl} alt={product.name} />}
                <CardContent>
                  <Typography variant="subtitle1">{product.name}</Typography>
                  <Typography color="primary">{money(product.price)}</Typography>
                  <Typography variant="body2" color="textSecondary">{product.description}</Typography>
                </CardContent>
                {isAdmin && (
                  <CardActions>
                    <Button size="small" onClick={() => setEditing({ ...product, image: null })}>Editar</Button>
                    <Button size="small" color="secondary" onClick={() => setRemoving(product)}>Apagar</Button>
                  </CardActions>
                )}
              </Card>
            </Grid>
          ))}
        </Grid>
      </Paper>
    </MainContainer>
  );
}
