import React, { useCallback, useContext, useEffect, useState } from "react";
import {
  Button, Checkbox, Chip, IconButton, MenuItem, Paper, Table, TableBody, TableCell,
  TableHead, TableRow, TextField, Tooltip, Typography
} from "@material-ui/core";
import { makeStyles } from "@material-ui/core/styles";
import { GetApp, DeleteOutline, Image, Movie, Audiotrack, Description } from "@material-ui/icons";
import { toast } from "react-toastify";

import MainContainer from "../../components/MainContainer";
import MainHeader from "../../components/MainHeader";
import Title from "../../components/Title";
import ConfirmationModal from "../../components/ConfirmationModal";
import { STORAGE_CHANGED } from "../../components/StorageIndicator";
import { AuthContext } from "../../context/Auth/AuthContext";
import api from "../../services/api";
import toastError from "../../errors/toastError";
import formatBytes from "../../utils/formatBytes";

const useStyles = makeStyles(theme => ({
  paper: { flex: 1, overflow: "auto", padding: theme.spacing(2), ...theme.scrollbarStyles },
  filters: { display: "flex", flexWrap: "wrap", gap: theme.spacing(1), marginBottom: theme.spacing(2), alignItems: "center" },
  pager: { display: "flex", justifyContent: "center", alignItems: "center", gap: theme.spacing(2), marginTop: theme.spacing(2) },
  name: { wordBreak: "break-all" }
}));

const KINDS = {
  imagem: { label: "Imagens", icon: <Image fontSize="small" /> },
  video: { label: "Vídeos", icon: <Movie fontSize="small" /> },
  audio: { label: "Áudios", icon: <Audiotrack fontSize="small" /> },
  documento: { label: "Documentos", icon: <Description fontSize="small" /> }
};

const FOLDERS = {
  "": "Conversas",
  user: "Fotos de usuários",
  contacts: "Fotos de contatos",
  quickMessage: "Respostas rápidas",
  flow: "Fluxos",
  floup: "Follow-up",
  chat: "Chat interno",
  groups: "Grupos",
  fileList: "Lista de arquivos",
  announcements: "Informativos"
};

export default function Media() {
  const classes = useStyles();
  const { user } = useContext(AuthContext);
  const [data, setData] = useState({ files: [], count: 0, pageSize: 50, totals: {} });
  const [kind, setKind] = useState("");
  const [order, setOrder] = useState("size");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState([]);
  const [confirm, setConfirm] = useState(null);

  const load = useCallback(() => {
    api
      .get("/storage/files", { params: { kind, order, search, page } })
      .then(response => {
        setData(response.data);
        setSelected([]);
      })
      .catch(toastError);
  }, [kind, order, search, page]);

  useEffect(() => {
    const timer = setTimeout(load, 300);
    return () => clearTimeout(timer);
  }, [load]);

  const download = async file => {
    try {
      const response = await api.get("/storage/download", { params: { path: file.path }, responseType: "blob" });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = file.name;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toastError(err);
    }
  };

  const remove = async paths => {
    try {
      const response = await api.post("/storage/delete", { paths });
      toast.success(`${response.data.deleted} arquivo(s) apagado(s).`);
      window.dispatchEvent(new Event(STORAGE_CHANGED));
      load();
    } catch (err) {
      toastError(err);
    }
  };

  if (user.profile !== "admin") {
    return (
      <MainContainer>
        <Typography>Só o administrador da empresa acessa a mídia.</Typography>
      </MainContainer>
    );
  }

  const toggle = path => setSelected(current => (current.includes(path) ? current.filter(item => item !== path) : [...current, path]));
  const allSelected = data.files.length > 0 && selected.length === data.files.length;
  const pages = Math.max(1, Math.ceil(data.count / data.pageSize));
  const selectedSize = data.files.filter(file => selected.includes(file.path)).reduce((total, file) => total + file.size, 0);

  return (
    <MainContainer>
      <ConfirmationModal
        title={`Apagar ${confirm?.length || 0} arquivo(s)?`}
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        onConfirm={() => remove(confirm)}
      >
        Não dá para desfazer. Nas conversas fica o aviso de arquivo apagado. Arquivos de respostas rápidas,
        fluxos e campanhas deixam de ser enviados.
      </ConfirmationModal>

      <MainHeader>
        <Title>Mídia</Title>
      </MainHeader>

      <Paper className={classes.paper} variant="outlined">
        <div className={classes.filters}>
          <Chip label="Tudo" color={kind === "" ? "primary" : "default"} onClick={() => { setKind(""); setPage(1); }} />
          {Object.entries(KINDS).map(([key, item]) => (
            <Chip
              key={key}
              icon={item.icon}
              label={`${item.label} · ${formatBytes(data.totals[key] || 0)}`}
              color={kind === key ? "primary" : "default"}
              onClick={() => { setKind(key); setPage(1); }}
            />
          ))}
        </div>

        <div className={classes.filters}>
          <TextField size="small" variant="outlined" label="Buscar pelo nome" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          <TextField select size="small" variant="outlined" label="Ordenar" value={order} onChange={e => { setOrder(e.target.value); setPage(1); }}>
            <MenuItem value="size">Maiores primeiro</MenuItem>
            <MenuItem value="recent">Mais recentes</MenuItem>
          </TextField>
          {selected.length > 0 && (
            <Button variant="contained" color="secondary" startIcon={<DeleteOutline />} onClick={() => setConfirm(selected)}>
              Apagar {selected.length} ({formatBytes(selectedSize)})
            </Button>
          )}
        </div>

        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell padding="checkbox">
                <Checkbox checked={allSelected} onChange={() => setSelected(allSelected ? [] : data.files.map(file => file.path))} />
              </TableCell>
              <TableCell>Arquivo</TableCell>
              <TableCell>Origem</TableCell>
              <TableCell align="right">Tamanho</TableCell>
              <TableCell>Data</TableCell>
              <TableCell align="center">Ações</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data.files.map(file => (
              <TableRow key={file.path} hover>
                <TableCell padding="checkbox">
                  <Checkbox checked={selected.includes(file.path)} onChange={() => toggle(file.path)} />
                </TableCell>
                <TableCell className={classes.name}>
                  {KINDS[file.kind].icon} {file.name}
                </TableCell>
                <TableCell>{FOLDERS[file.folder] || file.folder}</TableCell>
                <TableCell align="right">{formatBytes(file.size)}</TableCell>
                <TableCell>{new Date(file.modifiedAt).toLocaleDateString("pt-BR")}</TableCell>
                <TableCell align="center" style={{ whiteSpace: "nowrap" }}>
                  <Tooltip title="Baixar">
                    <IconButton size="small" onClick={() => download(file)}><GetApp /></IconButton>
                  </Tooltip>
                  <Tooltip title="Apagar">
                    <IconButton size="small" onClick={() => setConfirm([file.path])}><DeleteOutline /></IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
            {data.files.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} align="center">Nenhum arquivo.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        {pages > 1 && (
          <div className={classes.pager}>
            <Button disabled={page <= 1} onClick={() => setPage(page - 1)}>Anterior</Button>
            <span>{page} de {pages}</span>
            <Button disabled={page >= pages} onClick={() => setPage(page + 1)}>Próxima</Button>
          </div>
        )}
      </Paper>
    </MainContainer>
  );
}
