import Contact from "../../models/Contact";
import Ticket from "../../models/Ticket";
import { normalizeJid } from "../../utils";
import logger from "../../utils/logger";
import { ENABLE_LID_DEBUG } from "../../config/debug";

export function getJidOf(reference: string | Contact | Ticket): string {
  let address = reference;
  let isGroup = false;

  // Extrair endereço e flag de grupo com base no tipo da referência
  const contact =
    reference instanceof Contact
      ? reference
      : reference instanceof Ticket
      ? reference.contact
      : null;

  if (contact) {
    isGroup = reference instanceof Ticket ? reference.isGroup : contact.isGroup;
    address = contact.number;

    // Sem telefone conhecido, o "numero" guardado e o proprio LID
    const lid = (contact.lid || "").split("@")[0];
    if (!isGroup && lid && lid === contact.number) {
      return `${lid}@lid`;
    }
  }

  if (typeof address !== "string") {
    throw new Error("Invalid reference type");
  }

  if (address.includes("@")) {
    return normalizeJid(address);
  }

  // Construir o JID e normalizar
  const jid = `${address}@${isGroup ? "g.us" : "s.whatsapp.net"}`;
  return normalizeJid(jid);
}
