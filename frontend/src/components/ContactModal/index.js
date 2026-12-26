import React, { useState, useEffect, useRef, useMemo } from "react";
import { parseISO, format } from "date-fns";
import * as Yup from "yup";
import { Formik, FieldArray, Form, Field } from "formik";
import { toast } from "react-toastify";

import { makeStyles } from "@material-ui/core/styles";
import { green } from "@material-ui/core/colors";
import Chip from "@material-ui/core/Chip";
import Button from "@material-ui/core/Button";
import TextField from "@material-ui/core/TextField";
import Dialog from "@material-ui/core/Dialog";
import DialogActions from "@material-ui/core/DialogActions";
import DialogContent from "@material-ui/core/DialogContent";
import DialogTitle from "@material-ui/core/DialogTitle";
import Typography from "@material-ui/core/Typography";
import IconButton from "@material-ui/core/IconButton";
import DeleteOutlineIcon from "@material-ui/icons/DeleteOutline";
import CircularProgress from "@material-ui/core/CircularProgress";
import Switch from "@material-ui/core/Switch";


import Grid from '@mui/material/Grid';
import Autocomplete from '@mui/material/Autocomplete';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';

import { i18n } from "../../translate/i18n";

import api from "../../services/api";
import toastError from "../../errors/toastError";
import { TagsContainer } from "../TagsContainer";
// import AsyncSelect from "../AsyncSelect";

const useStyles = makeStyles(theme => ({
	root: {
		display: "flex",
		flexWrap: "wrap",
	},
	textField: {
		marginRight: theme.spacing(1),
		flex: 1,
	},

	extraAttr: {
		display: "flex",
		justifyContent: "center",
		alignItems: "center",
	},

	btnWrapper: {
		position: "relative",
	},

	buttonProgress: {
		color: green[500],
		position: "absolute",
		top: "50%",
		left: "50%",
		marginTop: -12,
		marginLeft: -12,
	},

	paper: {
		borderRadius: 16,
		width: "100%",
		maxWidth: 760,
	},
	titulo: {
		display: "flex",
		alignItems: "center",
		gap: 14,
		padding: theme.spacing(2.5, 3),
	},
	avatar: {
		width: 44,
		height: 44,
		borderRadius: "50%",
		background: "linear-gradient(135deg, #134BF5, #24E9FF)",
		color: "#fff",
		display: "flex",
		alignItems: "center",
		justifyContent: "center",
		fontWeight: 700,
		fontSize: 18,
		flexShrink: 0,
	},
	tituloTexto: { fontWeight: 700, fontSize: 18, lineHeight: 1.2 },
	tituloSub: { fontSize: 13, color: theme.palette.text.secondary },
	conteudo: {
		padding: theme.spacing(1, 3, 2),
		display: "flex",
		flexDirection: "column",
		gap: theme.spacing(3),
	},
	secao: {
		display: "flex",
		flexDirection: "column",
		gap: theme.spacing(1.5),
	},
	secaoTitulo: {
		fontSize: 12,
		fontWeight: 700,
		letterSpacing: "0.08em",
		textTransform: "uppercase",
		color: theme.palette.primary.main,
	},
	secaoAjuda: { fontSize: 13, color: theme.palette.text.secondary, marginTop: -6 },
	linhaSwitch: {
		display: "flex",
		alignItems: "center",
		justifyContent: "space-between",
		gap: 12,
		padding: theme.spacing(1, 2),
		borderRadius: 12,
		border: `1px solid ${theme.palette.divider}`,
	},
	chips: { display: "flex", gap: 8, flexWrap: "wrap" },
	floup: {
		padding: theme.spacing(1.25, 2),
		borderRadius: 12,
		border: `1px solid ${theme.palette.divider}`,
		fontSize: 14,
	},
	acoes: { padding: theme.spacing(2, 3), borderTop: `1px solid ${theme.palette.divider}` },
}));

const formatDateForInput = (date) => {
	if (!date) return '';
	
	// Se já está no formato YYYY-MM-DD, retorna como está
	if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
		return date;
	}
	
	// Se é uma data ISO ou objeto Date, converte para YYYY-MM-DD
	const d = new Date(date);
	if (isNaN(d.getTime())) return '';
	
	// Usar métodos locais para evitar problemas de timezone
	const year = d.getFullYear();
	const month = String(d.getMonth() + 1).padStart(2, '0');
	const day = String(d.getDate()).padStart(2, '0');
	
	return `${year}-${month}-${day}`;
};
  
const parseDateFromInput = (dateString) => {
	if (!dateString) return null;
	
	// Se já está no formato YYYY-MM-DD, retorna como está
	if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
		return dateString;
	}
	
	// Se é uma data ISO, extrai apenas a parte da data
	if (dateString.includes('T')) {
		return dateString.split('T')[0];
	}
	
	return dateString;
};

const ContactSchema = Yup.object().shape({
	name: Yup.string()
		.min(2, "Too Short!")
		.max(250, "Too Long!")
		.required("Required"),
	number: Yup.string().min(8, "Too Short!").max(50, "Too Long!"),
	email: Yup.string().email("Invalid email"),
});

const ContactModal = ({ open, onClose, contactId, initialValues, onSave }) => {
	const classes = useStyles();
	const isMounted = useRef(true);

	const initialState = {
		name: "",
		number: "",
		email: "",
		disableBot: false,
		lgpdAcceptedAt: "",
		birthDate: ""
	};

	const [contact, setContact] = useState(initialState);
	const [disableBot, setDisableBot] = useState(false);
	const [selectedUser, setSelectedUser] = useState(null);
	const [selectedQueue, setSelectedQueue] = useState(null);
	const [queues, setQueues] = useState([]);
	const [allQueues, setAllQueues] = useState([]);
	const [options, setOptions] = useState([]);
	const [loading, setLoading] = useState(false);
	const [searchParam, setSearchParam] = useState("");
	const [activeFloup, setActiveFloup] = useState(null);
	const [loadingFloup, setLoadingFloup] = useState(false);
	const [fotoComErro, setFotoComErro] = useState(false);


	useEffect(() => {
		return () => {
			isMounted.current = false;
		};
	}, []);

	useEffect(() => setFotoComErro(false), [contactId, open]);

	// Atendentes: carrega a lista ao abrir e refina pelo que for digitado (sem minimo de letras).
	useEffect(() => {
		if (!open) return;
		setLoading(true);
		const timer = setTimeout(async () => {
			try {
				const { data } = await api.get("/users/", { params: { searchParam } });
				setOptions(data.users);
			} catch (err) {
				toastError(err);
			} finally {
				setLoading(false);
			}
		}, searchParam ? 400 : 0);
		return () => clearTimeout(timer);
	}, [searchParam, open]);

	useEffect(() => {
		if (!open) return;
		api.get("/queue")
			.then(({ data }) => setAllQueues(Array.isArray(data) ? data : []))
			.catch(() => {});
	}, [open]);

	// Filas permitidas: as do atendente escolhido; sem fila cadastrada nele, todas as da empresa.
	const filasDisponiveis = useMemo(() => {
		const doUsuario = selectedUser?.queues?.length ? selectedUser.queues : allQueues;
		return doUsuario.length ? doUsuario : queues;
	}, [selectedUser, allQueues, queues]);

	useEffect(() => {
		const fetchContact = async () => {
		  if (initialValues) {
			setContact(prevState => {
			  return { 
				...prevState, 
				...initialValues,
				// Formatar a data corretamente
				birthDate: formatDateForInput(initialValues.birthDate)
			  };
			});
		  }

			if (!contactId) {
				setActiveFloup(null);
				return;
			}

			try {
				const { data } = await api.get(`/contacts/${contactId}`);
				if (isMounted.current) {
					setContact({
						...data,
						birthDate: formatDateForInput(data.birthDate)
				});
					setDisableBot(data.disableBot)

					// Preenche automaticamente os campos de Wallet e Queue
					if (data.contactWallets && data.contactWallets.length > 0) {
						const wallet = data.contactWallets[0].wallet;
						const queue = data.contactWallets[0].queue;

						// Carteira so de fila: sem atendente responsavel.
						setSelectedUser(wallet ? { id: wallet.id, name: wallet.name } : null);
						setSelectedQueue(queue ? queue.id : null);

						// Atualiza as filas disponíveis no campo de seleção
						setQueues(queue ? [{ id: queue.id, name: queue.name }] : []);
					} else {
						// Limpa os valores quando não há contactWallets
						setSelectedUser(null);
						setSelectedQueue(null);
						setQueues([]);
					}
				}

				// Buscar Floup ativo do contato
				setLoadingFloup(true);
				try {
					const floupResponse = await api.get(`/plugins/floup/contact/${contactId}/active`);
					if (isMounted.current) {
						setActiveFloup(floupResponse.data);
					}
				} catch (floupErr) {
					// Se não encontrar Floup ativo, não é erro, apenas não há Floup
					if (isMounted.current) {
						setActiveFloup(null);
					}
				} finally {
					if (isMounted.current) {
						setLoadingFloup(false);
					}
				}
			} catch (err) {
				toastError(err);
			}
		};

		fetchContact();
	}, [contactId, open, initialValues]);

	const handleClose = () => {
		onClose();
		setContact(initialState);
		setSelectedUser(null);
		setSelectedQueue(null);
		setQueues([]);
		setActiveFloup(null);
	};

	const handleSaveContact = async values => {
		try {
		  // Preparar os dados com a data corretamente formatada
		  const contactData = {
			...values,
			disableBot: disableBot,
			birthDate: parseDateFromInput(values.birthDate)
		  };
	  
		  if (selectedUser && !selectedQueue) {
			toast.error("Escolha a fila da carteira.");
			return;
		  }

		  if (contactId) {
			// A carteira nao segue junto com os dados do contato: o servidor recriaria a que foi removida.
			const { contactWallets, ...dadosSemCarteira } = contactData;

			await api.put(`/contacts/${contactId}`, dadosSemCarteira);

			if (!selectedUser && !selectedQueue) {
			  await api.delete(`/contacts/wallet/${contactId}`);
			} else if (selectedQueue) {
			  await api.put(`/contacts/wallet/${contactId}`, {
				wallets: {
				  userId: selectedUser ? selectedUser.id : null,
				  queueId: selectedQueue,
				},
			  });
			}

			handleClose();

		  } else {
			delete contactData.contactWallets;
	  
			const { data } = await api.post("/contacts", contactData);
	  
			if (data.id && selectedQueue) {
			  await api.put(`/contacts/wallet/${data.id}`, {
				wallets: {
				  userId: selectedUser ? selectedUser.id : null,
				  queueId: selectedQueue,
				},
			  });
			}
	  
			if (onSave) {
			  onSave(data);
			}
	  
			handleClose();
		  }
		  toast.success(i18n.t("contactModal.success"));
		} catch (err) {
		  toastError(err);
		}
	  };

	const inicial = (contact.name || "?").trim().charAt(0).toUpperCase();
	const fotoUrl = fotoComErro ? null : contact.urlPicture || contact.profilePicUrl || null;

	return (
		<div className={classes.root}>
			<Dialog
				open={open}
				onClose={handleClose}
				maxWidth="md"
				fullWidth
				scroll="paper"
				disableEnforceFocus={true}
				disableAutoFocus={true}
				disableRestoreFocus={true}
				classes={{ paper: classes.paper }}
				PaperProps={{ style: { zIndex: 10003, position: "fixed" } }}
				BackdropProps={{
					style: {
						zIndex: 10002,
						backgroundColor: "rgba(0, 0, 0, 0.5)",
						position: "fixed"
					}
				}}
				style={{ zIndex: 10003, position: "fixed" }}
			>
				<div className={classes.titulo} id="form-dialog-title">
					<div className={classes.avatar}>
						{contactId && fotoUrl ? (
							<img
								src={fotoUrl}
								alt={contact.name}
								onError={() => setFotoComErro(true)}
								style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover" }}
							/>
						) : contactId ? (
							inicial
						) : (
							"+"
						)}
					</div>
					<div>
						<div className={classes.tituloTexto}>
							{contactId
								? `${i18n.t("contactModal.title.edit")}`
								: `${i18n.t("contactModal.title.add")}`}
						</div>
						{contactId && (
							<div className={classes.tituloSub}>
								{contact.name} {contact.number ? `· ${contact.number}` : ""}
							</div>
						)}
					</div>
				</div>
				<Formik
					initialValues={contact}
					enableReinitialize={true}
					validationSchema={ContactSchema}
					onSubmit={(values, actions) => {
						setTimeout(() => {
							handleSaveContact(values);
							actions.setSubmitting(false);
						}, 400);
					}}
				>
					{({ values, errors, touched, isSubmitting, setFieldValue }) => (
						<Form style={{ display: "flex", flexDirection: "column", minHeight: 0, flex: 1 }}>
							<DialogContent dividers className={classes.conteudo}>
								<div className={classes.secao}>
									<div className={classes.secaoTitulo}>{i18n.t("contactModal.form.mainInfo")}</div>
									<Grid container spacing={2}>
										<Grid item xs={12} sm={6}>
											<Field
												as={TextField}
												label={i18n.t("contactModal.form.name")}
												name="name"
												autoFocus
												error={touched.name && Boolean(errors.name)}
												helperText={touched.name && errors.name}
												variant="outlined"
												size="small"
												fullWidth
											/>
										</Grid>
										<Grid item xs={12} sm={6}>
											<Field
												as={TextField}
												label={i18n.t("contactModal.form.number")}
												name="number"
												error={touched.number && Boolean(errors.number)}
												helperText={touched.number && errors.number}
												placeholder="5513912344321"
												variant="outlined"
												size="small"
												fullWidth
											/>
										</Grid>
										<Grid item xs={12} sm={6}>
											<Field
												as={TextField}
												label={i18n.t("contactModal.form.email")}
												name="email"
												error={touched.email && Boolean(errors.email)}
												helperText={touched.email && errors.email}
												placeholder="nome@empresa.com"
												fullWidth
												size="small"
												variant="outlined"
											/>
										</Grid>
										<Grid item xs={12} sm={6}>
											<Field
												as={TextField}
												label="Data de nascimento"
												name="birthDate"
												type="date"
												InputLabelProps={{ shrink: true }}
												fullWidth
												size="small"
												variant="outlined"
												onChange={(e) => {
													setFieldValue("birthDate", parseDateFromInput(e.target.value));
												}}
											/>
										</Grid>
										{contact.lid && (
											<Grid item xs={12}>
												<div className={classes.tituloSub}>
													ID do dispositivo vinculado (LID): {contact.lid}
												</div>
											</Grid>
										)}
									</Grid>
									<TagsContainer contact={contact} className={classes.textField} />
								</div>

								<div className={classes.secao}>
									<div className={classes.secaoTitulo}>{i18n.t("contactModal.form.assignWallet")}</div>
									<div className={classes.secaoAjuda}>
										Escolha só a fila para o time inteiro cuidar deste cliente (ex.: pós-vendas), ou também um atendente para o cliente ser só dele.
									</div>
									<Grid container spacing={2}>
										<Grid xs={12} sm={6} item>
											<Autocomplete
												value={selectedUser}
												fullWidth
												size="small"
												options={options}
												loading={loading}
												autoHighlight
												slotProps={{ popper: { style: { zIndex: 10010 } } }}
												getOptionLabel={(option) => option?.name || ""}
												isOptionEqualToValue={(option, value) => option.id === value.id}
												filterOptions={(opts) => opts}
												onInputChange={(e, texto, motivo) => {
													if (motivo === "input") setSearchParam(texto);
												}}
												onChange={(e, novo) => {
													setSelectedUser(novo);
													if (!novo) {
														return;
													}
													const filas = novo.queues?.length ? novo.queues : allQueues;
													setQueues(filas);
													setSelectedQueue(
														filas.some((f) => f.id === selectedQueue)
															? selectedQueue
															: filas.length > 0
															? filas[0].id
															: ""
													);
												}}
												noOptionsText="Nenhum atendente encontrado"
												loadingText="Buscando..."
												renderOption={(props, option) => (
													<li {...props} key={option.id}>
														{option.name}
													</li>
												)}
												renderInput={(params) => (
													<TextField
														{...params}
														label="Atendente (opcional)"
														placeholder="Digite para filtrar"
														variant="outlined"
														InputProps={{
															...params.InputProps,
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
										</Grid>
										<Grid xs={12} sm={6} item>
											<FormControl variant="outlined" size="small" fullWidth>
												<InputLabel>Fila da carteira</InputLabel>
												<Select
													value={selectedQueue || ""}
													onChange={(e) => setSelectedQueue(e.target.value)}
													label="Fila da carteira"
													MenuProps={{ style: { zIndex: 10010 } }}
												>
													<MenuItem value="">
														<em>Nenhuma (sem carteira)</em>
													</MenuItem>
													{filasDisponiveis.map((queue) => (
														<MenuItem key={queue.id} value={queue.id}>
															{queue.name}
														</MenuItem>
													))}
												</Select>
											</FormControl>
										</Grid>
									</Grid>
								</div>

								<div className={classes.secao}>
									<div className={classes.secaoTitulo}>Atendimento</div>
									<div className={classes.linhaSwitch}>
										<div>
											<div style={{ fontWeight: 600, fontSize: 14 }}>
												{i18n.t("contactModal.form.chatBotContact")}
											</div>
											<div className={classes.tituloSub}>
												O chatbot não responde automaticamente a este contato.
											</div>
										</div>
										<Switch
											color="primary"
											checked={disableBot}
											onChange={() => setDisableBot(!disableBot)}
											name="disableBot"
										/>
									</div>
									<div className={classes.chips}>
										<Chip
											size="small"
											variant="outlined"
											label={`${i18n.t("contactModal.form.whatsapp")} ${contact?.whatsapp ? contact.whatsapp.name : "-"}`}
										/>
										<Chip
											size="small"
											variant="outlined"
											label={`${i18n.t("contactModal.form.termsLGDP")} ${
												contact?.lgpdAcceptedAt
													? format(new Date(contact.lgpdAcceptedAt), "dd/MM/yyyy 'às' HH:mm")
													: "-"
											}`}
										/>
									</div>
									<div className={classes.floup}>
										<b>Floup:</b>{" "}
										{loadingFloup ? (
											<CircularProgress size={14} />
										) : activeFloup ? (
											<>
												{`${activeFloup.name || "Floup"} - etapa ${(activeFloup.activeSchedule?.currentStepIndex || 0) + 1} de ${(activeFloup.steps || []).length}`}
												{activeFloup.activeSchedule?.nextRunAt
													? ` (próxima execução: ${format(new Date(activeFloup.activeSchedule.nextRunAt), "dd/MM/yyyy 'às' HH:mm")})`
													: ""}
											</>
										) : (
											"nenhum ativo para este contato."
										)}
									</div>
								</div>

								<div className={classes.secao}>
									<div className={classes.secaoTitulo}>{i18n.t("contactModal.form.extraInfo")}</div>
									<FieldArray name="extraInfo">
										{({ push, remove }) => (
											<>
												{values.extraInfo &&
													values.extraInfo.length > 0 &&
													values.extraInfo.map((info, index) => (
														<Grid container spacing={1} alignItems="center" key={`${index}-info`}>
															<Grid item xs={5}>
																<Field
																	as={TextField}
																	label={i18n.t("contactModal.form.extraName")}
																	name={`extraInfo[${index}].name`}
																	variant="outlined"
																	size="small"
																	fullWidth
																/>
															</Grid>
															<Grid item xs={6}>
																<Field
																	as={TextField}
																	label={i18n.t("contactModal.form.extraValue")}
																	name={`extraInfo[${index}].value`}
																	variant="outlined"
																	size="small"
																	fullWidth
																/>
															</Grid>
															<Grid item xs={1}>
																<IconButton size="small" title="Remover" onClick={() => remove(index)}>
																	<DeleteOutlineIcon />
																</IconButton>
															</Grid>
														</Grid>
													))}
												<div>
													<Button
														variant="outlined"
														color="primary"
														size="small"
														onClick={() => push({ name: "", value: "" })}
													>
														{`+ ${i18n.t("contactModal.buttons.addExtraInfo")}`}
													</Button>
												</div>
											</>
										)}
									</FieldArray>
								</div>
							</DialogContent>
							<DialogActions className={classes.acoes}>
								<Button
									onClick={handleClose}
									color="secondary"
									disabled={isSubmitting}
									variant="outlined"
								>
									{i18n.t("contactModal.buttons.cancel")}
								</Button>
								<Button
									type="submit"
									color="primary"
									disabled={isSubmitting}
									variant="contained"
									className={classes.btnWrapper}
								>
									{contactId
										? `${i18n.t("contactModal.buttons.okEdit")}`
										: `${i18n.t("contactModal.buttons.okAdd")}`}
									{isSubmitting && (
										<CircularProgress size={24} className={classes.buttonProgress} />
									)}
								</Button>
							</DialogActions>
						</Form>
					)}
				</Formik>
			</Dialog>
		</div>
	);
};

export default ContactModal;
