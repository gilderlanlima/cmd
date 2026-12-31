import React, { useEffect, useState } from "react";
import { useHistory } from "react-router-dom";
import { Button, List, ListItem, ListItemText, Paper, TextField, Typography } from "@material-ui/core";
import { makeStyles } from "@material-ui/core/styles";

import MainContainer from "../../components/MainContainer";
import MainHeader from "../../components/MainHeader";
import Title from "../../components/Title";
import api from "../../services/api";
import toastError from "../../errors/toastError";

const useStyles = makeStyles(theme => ({
  paper: { flex: 1, overflow: "auto", padding: theme.spacing(2), ...theme.scrollbarStyles }
}));

export default function SearchMessages() {
  const classes = useStyles();
  const history = useHistory();
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ messages: [], hasMore: false });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let alive = true;
    if (term.trim().length < 3) {
      setResult({ messages: [], hasMore: false });
      return undefined;
    }
    const timer = setTimeout(() => {
      setLoading(true);
      api
        .get("/messages-search", { params: { q: term.trim(), page } })
        .then(({ data }) => alive && setResult(data))
        .catch(toastError)
        .finally(() => alive && setLoading(false));
    }, 500);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [term, page]);

  return (
    <MainContainer>
      <MainHeader>
        <Title>Buscar nas conversas</Title>
      </MainHeader>
      <Paper className={classes.paper} variant="outlined">
        <TextField
          fullWidth
          autoFocus
          variant="outlined"
          label="Palavra ou frase (mínimo 3 letras)"
          value={term}
          onChange={e => {
            setTerm(e.target.value);
            setPage(1);
          }}
        />
        {loading && <Typography variant="body2">Buscando…</Typography>}
        <List>
          {result.messages.map(message => (
            <ListItem button divider key={message.id} onClick={() => history.push(`/tickets/${message.ticket.uuid}`)}>
              <ListItemText
                primary={`${message.ticket.contact?.name || "Contato"} · ${new Date(message.createdAt).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}`}
                secondary={`${message.fromMe ? "Você: " : ""}${String(message.body).slice(0, 200)}`}
              />
            </ListItem>
          ))}
        </List>
        {!loading && term.trim().length >= 3 && result.messages.length === 0 && <Typography>Nada encontrado.</Typography>}
        {(page > 1 || result.hasMore) && (
          <div style={{ display: "flex", justifyContent: "center", gap: 16 }}>
            <Button disabled={page <= 1} onClick={() => setPage(page - 1)}>Anterior</Button>
            <Button disabled={!result.hasMore} onClick={() => setPage(page + 1)}>Próxima</Button>
          </div>
        )}
      </Paper>
    </MainContainer>
  );
}
