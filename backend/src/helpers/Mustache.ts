import Mustache from "mustache";
import Ticket from "../models/Ticket";

function makeid(length) {
  var result = '';
  var characters = '0123456789';
  var charactersLength = characters.length;
  for (var i = 0; i < length; i++) {
    result += characters.charAt(Math.floor(Math.random() * charactersLength));
  }
  return result;
}

// O servidor roda em UTC (container): as mensagens usam o horario do Brasil.
const FUSO = process.env.MESSAGES_TIMEZONE || "America/Sao_Paulo";

const agoraNoFuso = () => {
  const partes = new Intl.DateTimeFormat("pt-BR", {
    timeZone: FUSO,
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).formatToParts(new Date());
  const pega = (tipo: string): string => partes.find(p => p.type === tipo)?.value || "00";
  return {
    dd: pega("day"),
    mm: pega("month"),
    yyyy: pega("year"),
    hh: Number(pega("hour")) % 24,
    min: pega("minute")
  };
};

export const msgsd = (): string => {

  let ms = "";

  const hh = agoraNoFuso().hh;

  if (hh >= 6) { ms = "Bom dia"; }
  if (hh > 11) { ms = "Boa tarde"; }
  if (hh > 17) { ms = "Boa noite"; }
  if (hh > 23 || hh < 6) { ms = "Boa madrugada"; }

  return ms;
};

export const control = (): string => {
  const Hr = new Date();

  const dd: string = ("0" + Hr.getDate()).slice(-2);
  const mm: string = ("0" + (Hr.getMonth() + 1)).slice(-2);
  const yyyy: string = Hr.getFullYear().toString();
  const minute: string = Hr.getMinutes().toString();
  const second: string = Hr.getSeconds().toString();
  const millisecond: string = Hr.getMilliseconds().toString();

  const ctrl = yyyy + mm + dd + minute + second + millisecond;
  return ctrl;
};

export const date = (): string => {
  const { dd, mm, yyyy } = agoraNoFuso();
  return `${dd}-${mm}-${yyyy}`;
};

export const hour = (): string => {
  const { hh, min } = agoraNoFuso();
  return `${String(hh).padStart(2, "0")}:${min}`;
};

export const firstName = (ticket?: Ticket): string => {
  if (ticket && ticket?.contact?.name) {
    const nameArr = ticket?.contact?.name.split(' ');
    return nameArr[0];
  }
  return '';
};

export default (body: string, ticket?: Ticket): string => {
  const view = {
    firstName: firstName(ticket),
    name: ticket ? ticket?.contact?.name : "",
    ticket_id: ticket ? ticket.id : "",
    userName: ticket ? ticket?.user?.name : "",
    ms: msgsd(),
    hour: hour(),
    date: date(),
    queue: ticket ? ticket?.queue?.name : "",
    connection: ticket ? ticket?.whatsapp?.name : "",
    data_hora: new Array(date(), hour()).join(" às "),
    protocol: new Array(control(), ticket ? ticket.id.toString() : "").join(""),
    name_company: ticket ? ticket?.company?.name : "",
  };

  return Mustache.render(body, view);
};
