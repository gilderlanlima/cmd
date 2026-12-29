import React, { useCallback, useEffect, useRef, useState } from "react";
import { useHistory } from "react-router-dom";
import { format, parseISO } from "date-fns";
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography, makeStyles } from "@material-ui/core";
import VisibilityIcon from "@material-ui/icons/Visibility";

import api from "../../services/api";
import toastError from "../../errors/toastError";
import MarkdownWrapper from "../MarkdownWrapper";

const useStyles = makeStyles((theme) => ({
  title: { paddingBottom: 8 },
  titleLine: { display: "flex", alignItems: "center", gap: 8 },
  hint: { color: theme.palette.text.secondary, fontSize: "0.8rem" },
  content: {
    height: "60vh",
    display: "flex",
    flexDirection: "column",
    gap: 6,
    background: theme.mode === "light" ? "#f2f4f7" : theme.palette.background.default,
  },
  bubble: {
    alignSelf: "flex-start",
    maxWidth: "80%",
    flexShrink: 0,
    padding: "6px 10px",
    borderRadius: 8,
    background: theme.mode === "light" ? "#fff" : theme.palette.background.paper,
    fontSize: "0.875rem",
    wordBreak: "break-word",
    boxShadow: "0 1px 2px rgba(16,24,40,0.12)",
  },
  mine: { alignSelf: "flex-end", background: theme.mode === "light" ? "#dcf8c6" : "#1f4d36" },
  note: { background: theme.mode === "light" ? "#fff4c2" : "#4d431f" },
  author: { display: "block", fontWeight: 600, fontSize: "0.75rem", color: theme.palette.primary.main },
  time: { display: "block", textAlign: "right", fontSize: "0.7rem", color: theme.palette.text.secondary },
  media: { display: "block", maxWidth: "100%", maxHeight: 260, borderRadius: 6 },
}));

const isFileName = (text) => /^[^\s]+\.[a-z0-9]{2,5}$/i.test(text || "");

const MessageContent = ({ message, classes }) => {
  const { mediaType, mediaUrl, body } = message;

  if (mediaType === "locationMessage") return <i>Localização</i>;
  if (mediaType === "contactMessage" || mediaType === "contactsArrayMessage") return <i>Contato compartilhado</i>;

  const caption = body && !isFileName(body) ? <MarkdownWrapper>{body}</MarkdownWrapper> : null;

  if (!mediaUrl) return <MarkdownWrapper>{body || ""}</MarkdownWrapper>;

  if (mediaType === "image") {
    return (
      <>
        <a href={mediaUrl} target="_blank" rel="noopener noreferrer">
          <img className={classes.media} src={mediaUrl} alt="Imagem recebida" />
        </a>
        {caption}
      </>
    );
  }
  if (mediaType === "audio") return <audio controls src={mediaUrl} />;
  if (mediaType === "video") {
    return (
      <>
        <video className={classes.media} controls src={mediaUrl} />
        {caption}
      </>
    );
  }

  return (
    <a href={mediaUrl} target="_blank" rel="noopener noreferrer">
      {body || "Abrir arquivo"}
    </a>
  );
};

/**
 * Espiar: mostra a conversa somente para leitura. A busca vai com spy=true, então o contato não recebe
 * a confirmação de leitura (azul), o atendimento não é aceito e o contador de não lidas continua igual.
 */
export default function PeekDialog({ ticket, open, onClose }) {
  const classes = useStyles();
  const history = useHistory();
  const [messages, setMessages] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const endRef = useRef(null);
  const lastId = useRef(null);

  const load = useCallback(
    async (pageNumber) => {
      const { data } = await api.get(`/messages/${ticket.uuid}`, { params: { pageNumber, spy: true } });

      setMessages((current) => {
        const byId = new Map(current.map((m) => [m.id, m]));
        data.messages.forEach((m) => byId.set(m.id, m));

        return [...byId.values()].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      });

      return data;
    },
    [ticket.uuid]
  );

  useEffect(() => {
    if (!open) return undefined;

    setMessages([]);
    setPage(1);
    setLoading(true);
    lastId.current = null;

    load(1)
      .then((data) => setHasMore(data.hasMore))
      .catch(toastError)
      .finally(() => setLoading(false));

    // Mensagens que chegarem enquanto a janela está aberta.
    const timer = setInterval(() => load(1).catch(() => {}), 5000);

    return () => clearInterval(timer);
  }, [open, load]);

  // Desce até o fim só quando chega mensagem nova (carregar antigas não move a leitura).
  useEffect(() => {
    const newest = messages.length ? messages[messages.length - 1].id : null;

    if (newest !== lastId.current) {
      lastId.current = newest;
      endRef.current?.scrollIntoView({ block: "end" });
    }
  }, [messages]);

  const loadOlder = () => {
    load(page + 1)
      .then((data) => {
        setPage(page + 1);
        setHasMore(data.hasMore);
      })
      .catch(toastError);
  };

  const openTicket = () => {
    onClose();
    history.push(`/tickets/${ticket.uuid}`);
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle className={classes.title} disableTypography>
        <div className={classes.titleLine}>
          <VisibilityIcon color="primary" />
          <Typography variant="h6">{ticket.contact?.name}</Typography>
        </div>
        <div className={classes.hint}>Você está só espiando: não marca como lida e não aceita o atendimento.</div>
      </DialogTitle>
      <DialogContent dividers className={classes.content}>
        {hasMore && (
          <Button size="small" onClick={loadOlder}>
            Ver mensagens anteriores
          </Button>
        )}
        {!loading && messages.length === 0 && <Typography color="textSecondary">Nenhuma mensagem nesta conversa.</Typography>}
        {loading && <Typography color="textSecondary">Carregando...</Typography>}
        {messages.map((message) => (
          <div key={message.id} className={`${classes.bubble} ${message.fromMe ? classes.mine : ""} ${message.isPrivate ? classes.note : ""}`}>
            {ticket.isGroup && !message.fromMe && <span className={classes.author}>{message.contact?.name}</span>}
            {message.isPrivate && <span className={classes.author}>Nota interna</span>}
            <MessageContent message={message} classes={classes} />
            <span className={classes.time}>
              {message.isDeleted && "apagada · "}
              {format(parseISO(message.createdAt), "dd/MM HH:mm")}
            </span>
          </div>
        ))}
        <div ref={endRef} />
      </DialogContent>
      <DialogActions>
        {(ticket.status === "open" || ticket.status === "group") && (
          <Button onClick={openTicket}>Abrir conversa (marca como lida)</Button>
        )}
        <Button color="primary" variant="contained" onClick={onClose}>
          Fechar
        </Button>
      </DialogActions>
    </Dialog>
  );
}
