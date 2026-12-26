import React, { useState, useEffect } from "react";
import { makeStyles, TextField, Grid, Button } from "@material-ui/core";
import { Formik, Form, Field } from "formik";
import { isArray } from "lodash";
import NumberFormat from "react-number-format";
import ButtonWithSpinner from "../ButtonWithSpinner";
import { i18n } from "../../translate/i18n";


const useStyles = makeStyles((theme) => ({
  root: {
    width: "100%",
  },
  fullWidth: {
    width: "100%",
  },
  textfield: {
    width: "100%",
    fontSize: "0.875em"
  },
  row: {
    paddingTop: theme.spacing(2),
    paddingBottom: theme.spacing(2),
  },
  control: {
    paddingRight: theme.spacing(1),
    paddingLeft: theme.spacing(1),
  },
  buttonContainer: {
    textAlign: "right",
    padding: theme.spacing(2, 0, 1),
  },
  topo: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing(2),
    flexWrap: "wrap",
    marginBottom: theme.spacing(2),
  },
  ajuda: { fontSize: 13, color: theme.palette.text.secondary },
  dia: {
    borderRadius: 12,
    border: `1px solid ${theme.palette.divider}`,
    padding: theme.spacing(1.5, 2, 2),
    height: "100%",
  },
  diaNome: {
    fontWeight: 700,
    fontSize: 14,
    color: theme.palette.primary.main,
    marginBottom: theme.spacing(1.5),
  },
  turno: { marginBottom: theme.spacing(1.5), "&:last-child": { marginBottom: 0 } },
  turnoNome: {
    display: "block",
    fontSize: 11,
    fontWeight: 600,
    letterSpacing: "0.06em",
    textTransform: "uppercase",
    color: theme.palette.text.secondary,
    marginBottom: theme.spacing(0.75),
  },
  horas: { display: "flex", alignItems: "center", gap: theme.spacing(1) },
  ate: { fontSize: 13, color: theme.palette.text.secondary },
}));

function SchedulesForm(props) {
  const { initialValues, onSubmit, loading, labelSaveButton } = props;
  const classes = useStyles();

  const [schedules, setSchedules] = useState([
    { weekday: i18n.t("queueModal.serviceHours.monday"), weekdayEn: "monday", startTimeA: "", endTimeA: "", startTimeB: "", endTimeB: "", },
    { weekday: i18n.t("queueModal.serviceHours.tuesday"), weekdayEn: "tuesday", startTimeA: "", endTimeA: "", startTimeB: "", endTimeB: "", },
    { weekday: i18n.t("queueModal.serviceHours.wednesday"), weekdayEn: "wednesday", startTimeA: "", endTimeA: "", startTimeB: "", endTimeB: "", },
    { weekday: i18n.t("queueModal.serviceHours.thursday"), weekdayEn: "thursday", startTimeA: "", endTimeA: "", startTimeB: "", endTimeB: "", },
    { weekday: i18n.t("queueModal.serviceHours.friday"), weekdayEn: "friday", startTimeA: "", endTimeA: "", startTimeB: "", endTimeB: "", },
    { weekday: i18n.t("queueModal.serviceHours.saturday"), weekdayEn: "saturday", startTimeA: "", endTimeA: "", startTimeB: "", endTimeB: "", },
    { weekday: i18n.t("queueModal.serviceHours.sunday"), weekdayEn: "sunday", startTimeA: "", endTimeA: "", startTimeB: "", endTimeB: "", },
  ]);

  useEffect(() => {
    console.log(initialValues)
    if (isArray(initialValues) && initialValues.length > 0) {
      setSchedules(initialValues);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialValues]);

  const handleSubmit = (data) => {
    console.log(data)
    onSubmit(data);
  };

  const campoHora = (index, campo, rotulo) => (
    <Field name={`schedules[${index}].${campo}`}>
      {({ field }) => (
        <NumberFormat
          {...field}
          customInput={TextField}
          format="##:##"
          placeholder="00:00"
          label={rotulo}
          variant="outlined"
          size="small"
          fullWidth
          InputLabelProps={{ shrink: true }}
          inputProps={{ style: { textAlign: "center" }, inputMode: "numeric" }}
        />
      )}
    </Field>
  );

  const turnos = [
    { nome: "Turno A", inicio: "startTimeA", fim: "endTimeA" },
    { nome: "Turno B", inicio: "startTimeB", fim: "endTimeB" },
  ];

  return (
    <Formik
      enableReinitialize
      className={classes.fullWidth}
      initialValues={{ schedules }}
      onSubmit={({ schedules }) =>
        setTimeout(() => {
          handleSubmit(schedules);
        }, 500)
      }
    >
      {({ values, setFieldValue }) => (
        <Form className={classes.fullWidth}>
          <div className={classes.topo}>
            <span className={classes.ajuda}>
              Informe o horário de cada turno. Deixe em branco o dia ou o turno em que não há atendimento.
            </span>
            <Button
              size="small"
              variant="outlined"
              color="primary"
              onClick={() => {
                const base = values.schedules[0];
                values.schedules.forEach((_, i) => {
                  if (i === 0) return;
                  ["startTimeA", "endTimeA", "startTimeB", "endTimeB"].forEach((c) =>
                    setFieldValue(`schedules[${i}].${c}`, base[c] || "")
                  );
                });
              }}
            >
              Copiar a segunda-feira para os demais dias
            </Button>
          </div>

          <Grid container spacing={2}>
            {values.schedules.map((item, index) => (
              <Grid key={item.weekdayEn || index} xs={12} sm={6} lg={4} item>
                <div className={classes.dia}>
                  <div className={classes.diaNome}>{item.weekday}</div>
                  {turnos.map((t) => (
                    <div key={t.nome} className={classes.turno}>
                      <span className={classes.turnoNome}>{t.nome}</span>
                      <div className={classes.horas}>
                        {campoHora(index, t.inicio, "Início")}
                        <span className={classes.ate}>às</span>
                        {campoHora(index, t.fim, "Fim")}
                      </div>
                    </div>
                  ))}
                </div>
              </Grid>
            ))}
          </Grid>

          <div className={classes.buttonContainer}>
            <ButtonWithSpinner
              loading={loading}
              type="submit"
              color="primary"
              variant="contained"
            >
              {labelSaveButton ?? i18n.t("whatsappModal.buttons.okEdit")}
            </ButtonWithSpinner>
          </div>
        </Form>
      )}
    </Formik>
  );
}

export default SchedulesForm;
