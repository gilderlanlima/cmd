import React, { useState, useEffect, useContext } from "react";
import { useHistory } from "react-router-dom";

import { makeStyles } from "@material-ui/core/styles";
import Button from "@material-ui/core/Button";
import TextField from "@material-ui/core/TextField";
import Dialog from "@material-ui/core/Dialog";
import Typography from "@material-ui/core/Typography";
import Autocomplete, { createFilterOptions } from "@material-ui/lab/Autocomplete";
import CircularProgress from "@material-ui/core/CircularProgress";
import { i18n } from "../../translate/i18n";
import api from "../../services/api";
import ButtonWithSpinner from "../ButtonWithSpinner";
import ContactModal from "../ContactModal";
import toastError from "../../errors/toastError";
import { AuthContext } from "../../context/Auth/AuthContext";
import { Avatar, IconButton } from "@material-ui/core";
import { toast } from "react-toastify";
import { Chat, Close, Facebook, Instagram, Search, WhatsApp } from "@material-ui/icons";
import ShowTicketOpen from "../ShowTicketOpenModal";

const useStyles = makeStyles((theme) => {
  const line = theme.mode === "light" ? "#e4e7ec" : "rgba(255,255,255,0.14)";
  const soft = theme.mode === "light" ? "#f7f8fa" : "rgba(255,255,255,0.05)";
  const primary = theme.palette.primary.main;
  return {
    paper: { width: 480, maxWidth: "calc(100vw - 32px)", borderRadius: 16, margin: 16 },
    header: { display: "flex", alignItems: "center", gap: 14, padding: "20px 20px 16px" },
    headerIcon: {
      width: 46, height: 46, flex: "none", borderRadius: 14, color: "#fff",
      display: "flex", alignItems: "center", justifyContent: "center",
      background: `linear-gradient(135deg, ${primary}, ${primary}b3)`,
      boxShadow: `0 8px 18px ${primary}45`,
    },
    title: { fontSize: 18, fontWeight: 700, lineHeight: 1.3 },
    subtitle: { fontSize: 13, color: theme.palette.text.secondary },
    close: { marginLeft: "auto", alignSelf: "flex-start" },
    body: { padding: "4px 20px 20px", display: "flex", flexDirection: "column", gap: 18 },
    label: {
      fontSize: 11, fontWeight: 700, letterSpacing: "0.07em", textTransform: "uppercase",
      color: theme.palette.text.secondary, marginBottom: 8,
    },
    search: {
      "& .MuiOutlinedInput-root": { borderRadius: 12, backgroundColor: soft, paddingLeft: 12 },
      "& .MuiOutlinedInput-notchedOutline": { borderColor: line },
    },
    card: {
      display: "flex", alignItems: "center", gap: 12, padding: "10px 12px",
      borderRadius: 12, border: `1px solid ${line}`, background: soft,
    },
    cardName: { fontSize: 14, fontWeight: 600, lineHeight: 1.35 },
    cardInfo: { fontSize: 12, color: theme.palette.text.secondary },
    option: { display: "flex", alignItems: "center", gap: 10, width: "100%" },
    choices: { display: "flex", flexWrap: "wrap", gap: 8 },
    queue: {
      display: "inline-flex", alignItems: "center", gap: 8, padding: "8px 14px",
      borderRadius: 999, border: `1px solid ${line}`, background: "transparent",
      color: "inherit", font: "inherit", fontSize: 13, fontWeight: 600, cursor: "pointer",
      transition: "all .15s",
      "&:hover": { background: soft },
    },
    dot: { width: 9, height: 9, borderRadius: "50%", flex: "none" },
    connections: { display: "flex", flexDirection: "column", gap: 8, maxHeight: 176, overflowY: "auto" },
    connection: {
      display: "flex", alignItems: "center", gap: 12, width: "100%", textAlign: "left",
      padding: "10px 12px", borderRadius: 12, border: `1px solid ${line}`,
      background: "transparent", color: "inherit", font: "inherit", cursor: "pointer",
      "&:hover": { background: soft },
    },
    selected: { borderColor: `${primary} !important`, background: `${primary}10 !important` },
    status: { marginLeft: "auto", display: "flex", alignItems: "center", gap: 6, fontSize: 12 },
    footer: {
      display: "flex", justifyContent: "flex-end", gap: 8, padding: "14px 20px",
      borderTop: `1px solid ${line}`,
    },
    button: { borderRadius: 10, textTransform: "none", fontWeight: 600, padding: "7px 18px" },
  };
});

const filter = createFilterOptions({
  trim: true,
});

const NewTicketModal = ({ modalOpen, onClose, initialContact }) => {
  const classes = useStyles();
  const [options, setOptions] = useState([]);
  const [channelFilter, setChannelFilter] = useState(null);

  const [loading, setLoading] = useState(false);
  const [searchParam, setSearchParam] = useState("");
  const [selectedContact, setSelectedContact] = useState(null);
  const [selectedQueue, setSelectedQueue] = useState("");
  const [selectedWhatsapp, setSelectedWhatsapp] = useState("");
  const [newContact, setNewContact] = useState({});
  const [whatsapps, setWhatsapps] = useState([]);
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const { user } = useContext(AuthContext);
  const { companyId, whatsappId } = user;

  const [openAlert, setOpenAlert] = useState(false);
  const [userTicketOpen, setUserTicketOpen] = useState("");
  const [queueTicketOpen, setQueueTicketOpen] = useState("");

  useEffect(() => {
    if (initialContact?.id !== undefined) {
      setOptions([initialContact]);
      setSelectedContact(initialContact);
    }
  }, [initialContact]);

  useEffect(() => {
    setLoading(true);
    const delayDebounceFn = setTimeout(() => {
      const fetchContacts = async () => {
        api
          // .get(`/whatsapp/filter`, { params: { companyId, session: 0, channel: channelFilter } })
          .get(`/whatsapp`, { params: { companyId, session: 0 } })
          .then(({ data }) => {
            setWhatsapps(data);
            if (data?.length === 1) setSelectedWhatsapp(data[0].id);
          });

        // .then(({ data }) => {
        //   const mappedWhatsapps = data.map((whatsapp) => ({
        //     ...whatsapp,
        //     selected: false,
        //   }));
        //   setWhatsapps(mappedWhatsapps);
        //   if (channelFilter && mappedWhatsapps.length && mappedWhatsapps?.length === 1 && (user.whatsappId === null || user?.whatsapp?.channel !== channelFilter)) {
        //     setSelectedWhatsapp(mappedWhatsapps[0].id)
        //   }
        // });
      };

      if (whatsappId !== null && whatsappId !== undefined) {
        setSelectedWhatsapp(whatsappId)
      }

      if (user.queues.length === 1) {
        setSelectedQueue(user.queues[0].id)
      }
      fetchContacts();
      setLoading(false);
    }, 500);
    return () => clearTimeout(delayDebounceFn);
  }, [selectedContact, channelFilter])

  useEffect(() => {
    if (!modalOpen || searchParam.length < 3) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const delayDebounceFn = setTimeout(() => {
      const fetchContacts = async () => {
        try {
          const { data } = await api.get("contacts", {
            params: { searchParam },
          });
          setOptions(data.contacts);
          setLoading(false);
        } catch (err) {
          setLoading(false);
          toastError(err);
        }
      };
      fetchContacts();
    }, 500);
    return () => clearTimeout(delayDebounceFn);
  }, [searchParam, modalOpen]);

  const IconChannel = (channel) => {
    switch (channel) {
      case "facebook":
        return <Facebook style={{ color: "#3b5998", verticalAlign: "middle" }} />;
      case "instagram":
        return <Instagram style={{ color: "#e1306c", verticalAlign: "middle" }} />;
      case "whatsapp":
        return <WhatsApp style={{ color: "#25d366", verticalAlign: "middle" }} />
      case "whatsapp_oficial":
        return <WhatsApp style={{ color: "#25d366", verticalAlign: "middle" }} />
      default:
        return "error";
    }
  };

  const handleClose = () => {
    onClose();
    setSearchParam("");
    setOpenAlert(false);
    setUserTicketOpen("");
    setQueueTicketOpen("");
    setSelectedContact(null);
  };

  const handleCloseAlert = () => {
    setOpenAlert(false);
    setLoading(false);
    setOpenAlert(false);
    setUserTicketOpen("");
    setQueueTicketOpen("");
  };

  const handleSaveTicket = async contactId => {
    if (!contactId) return;
    // if (selectedQueue === "" && user.profile !== 'admin') {
    if (selectedQueue === "") {
      toast.error("Selecione uma fila");
      return;
    }

    setLoading(true);
    try {
      const queueId = selectedQueue !== "" ? selectedQueue : null;
      const whatsappId = selectedWhatsapp !== "" ? selectedWhatsapp : null;
      const { data: ticket } = await api.post("/tickets", {
        contactId: contactId,
        queueId,
        whatsappId,
        userId: user.id,
        status: "open",
      });

      onClose(ticket);
    } catch (err) {
      setLoading(false);
      
      // Se for erro 403 (Forbidden), o backend já retornou que outro usuário atende
      if (err.response?.status === 403) {
        const errorData = err.response.data;
        setOpenAlert(true);
        setUserTicketOpen(errorData.ticket?.user?.name || "Outro usuário");
        setQueueTicketOpen(errorData.ticket?.queue?.name || "Sem fila");
        return;
      }

      // Para erro 409, tentar parsear o ticket existente
      if (err.response?.status === 409) {
        const ticket = JSON.parse(err.response.data.error);

        if (ticket.userId !== user?.id) {
          setOpenAlert(true);
          setUserTicketOpen(ticket?.user?.name);
          setQueueTicketOpen(ticket?.queue?.name);
        } else {
          setOpenAlert(false);
          setUserTicketOpen("");
          setQueueTicketOpen("");
          setLoading(false);
          onClose(ticket);
        }
      } else {
        // Outros erros
        toastError(err);
      }
    }
    setLoading(false);
  };

  const handleSelectOption = (e, newValue) => {
    if (newValue?.number) {
      setSelectedContact(newValue);
    } else if (newValue?.name) {
      setNewContact({ name: newValue.name });
      setContactModalOpen(true);
    }
  };

  const handleCloseContactModal = () => {
    setContactModalOpen(false);
  };

  const handleAddNewContactTicket = contact => {
    setSelectedContact(contact);
  };

  const createAddContactOption = (filterOptions, params) => {
    const filtered = filter(filterOptions, params);
    if (params.inputValue !== "" && !loading && searchParam.length >= 3) {
      filtered.push({
        name: `${params.inputValue}`,
      });
    }
    return filtered;
  };

  const renderOption = option => {
    if (option.number) {
      return (
        <div className={classes.option}>
          <Avatar src={option.urlPicture} style={{ width: 34, height: 34 }}>
            {option.name?.charAt(0)?.toUpperCase()}
          </Avatar>
          <div style={{ minWidth: 0 }}>
            <Typography noWrap className={classes.cardName}>{option.name}</Typography>
            <Typography noWrap className={classes.cardInfo}>{option.number}</Typography>
          </div>
          <span style={{ marginLeft: "auto" }}>{IconChannel(option.channel)}</span>
        </div>
      );
    }
    return (
      <div className={classes.option}>
        <Avatar style={{ width: 34, height: 34 }}>+</Avatar>
        {i18n.t("newTicketModal.add")} {option.name}
      </div>
    );
  };

  const renderOptionLabel = option => {
    if (option.number) {
      return `${option.name} - ${option.number}`;
    } else {
      return `${option.name}`;
    }
  };

  const fromContact = initialContact !== undefined && initialContact.id !== undefined;

  const renderContact = () => {
    if (selectedContact) {
      return (
        <div className={classes.card}>
          <Avatar src={selectedContact.urlPicture}>
            {selectedContact.name?.charAt(0)?.toUpperCase()}
          </Avatar>
          <div style={{ minWidth: 0 }}>
            <Typography noWrap className={classes.cardName}>{selectedContact.name}</Typography>
            <Typography noWrap className={classes.cardInfo}>{selectedContact.number}</Typography>
          </div>
          {!fromContact && (
            <Button
              size="small"
              color="primary"
              className={classes.button}
              style={{ marginLeft: "auto" }}
              onClick={() => { setSelectedContact(null); setSearchParam(""); }}
            >
              Trocar
            </Button>
          )}
        </div>
      );
    }
    return (
      <Autocomplete
        fullWidth
        options={options}
        loading={loading}
        clearOnBlur
        autoHighlight
        freeSolo
        clearOnEscape
        getOptionLabel={renderOptionLabel}
        renderOption={renderOption}
        filterOptions={createAddContactOption}
        onChange={(e, newValue) => {
          setChannelFilter(newValue ? newValue.channel : "whatsapp");
          handleSelectOption(e, newValue)
        }}
        renderInput={params => (
          <TextField
            {...params}
            placeholder="Nome ou número (mínimo 3 caracteres)"
            variant="outlined"
            size="small"
            autoFocus
            className={classes.search}
            onChange={e => setSearchParam(e.target.value)}
            InputProps={{
              ...params.InputProps,
              startAdornment: <Search fontSize="small" color="disabled" />,
              endAdornment: (
                <React.Fragment>
                  {loading ? <CircularProgress color="inherit" size={18} /> : null}
                  {params.InputProps.endAdornment}
                </React.Fragment>
              ),
            }}
          />
        )}
      />
    );
  };

  const ready = Boolean(selectedContact) && selectedQueue !== "";

  return (
    <>
      <Dialog open={modalOpen} onClose={handleClose} classes={{ paper: classes.paper }}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (ready && !loading) handleSaveTicket(selectedContact.id);
          }}
        >
          <div className={classes.header}>
            <div className={classes.headerIcon}>
              <Chat />
            </div>
            <div>
              <Typography className={classes.title}>{i18n.t("newTicketModal.title")}</Typography>
              <Typography className={classes.subtitle}>Escolha o contato, a fila e a conexão</Typography>
            </div>
            <IconButton size="small" className={classes.close} onClick={handleClose} aria-label="fechar">
              <Close fontSize="small" />
            </IconButton>
          </div>

          <div className={classes.body}>
            <div>
              <div className={classes.label}>Contato</div>
              {renderContact()}
            </div>

            <div>
              <div className={classes.label}>Fila</div>
              <div className={classes.choices}>
                {user.queues?.map((queue) => {
                  const active = selectedQueue === queue.id;
                  return (
                    <button
                      type="button"
                      key={queue.id}
                      aria-pressed={active}
                      className={classes.queue}
                      style={active ? { borderColor: queue.color, background: `${queue.color}1f` } : undefined}
                      onClick={() => setSelectedQueue(queue.id)}
                    >
                      <span className={classes.dot} style={{ background: queue.color }} />
                      {queue.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className={classes.label}>Conexão</div>
              <div className={classes.connections}>
                {whatsapps?.map((whatsapp) => {
                  const active = selectedWhatsapp === whatsapp.id;
                  const online = whatsapp.status === "CONNECTED";
                  return (
                    <button
                      type="button"
                      key={whatsapp.id}
                      aria-pressed={active}
                      className={`${classes.connection} ${active ? classes.selected : ""}`}
                      onClick={() => setSelectedWhatsapp(whatsapp.id)}
                    >
                      {IconChannel(whatsapp.channel)}
                      <span className={classes.cardName}>{whatsapp.name}</span>
                      <span className={classes.status} style={{ color: online ? "#12a150" : "#d92d20" }}>
                        <span className={classes.dot} style={{ background: online ? "#12a150" : "#d92d20" }} />
                        {online ? "Conectado" : "Desconectado"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className={classes.footer}>
            <Button onClick={handleClose} disabled={loading} className={classes.button}>
              {i18n.t("newTicketModal.buttons.cancel")}
            </Button>
            <ButtonWithSpinner
              variant="contained"
              type="submit"
              color="primary"
              disabled={!ready}
              loading={loading}
              className={classes.button}
            >
              {i18n.t("newTicketModal.buttons.ok")}
            </ButtonWithSpinner>
          </div>
        </form>
        {contactModalOpen && (
          <ContactModal
            open={contactModalOpen}
            initialValues={newContact}
            onClose={handleCloseContactModal}
            onSave={handleAddNewContactTicket}
          ></ContactModal>
        )}
        {openAlert && (
          <ShowTicketOpen
            isOpen={openAlert}
            handleClose={handleCloseAlert}
            user={userTicketOpen}
            queue={queueTicketOpen}
          />
        )}
      </Dialog>
    </>
  );
};
export default NewTicketModal;
