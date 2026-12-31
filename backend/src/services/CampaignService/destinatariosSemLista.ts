import { Op } from "sequelize";
import Contact from "../../models/Contact";
import ContactTag from "../../models/ContactTag";

// Valor gravado em Campaign.tagListId quando o disparo vai para todos os contatos.
export const TODOS_OS_CONTATOS = "TODOS";

interface Campanha {
  tagListId?: string | number | null;
  companyId: number;
}

// Contatos de uma campanha sem lista: os de uma tag ou todos os da empresa.
// "Todos" deixa de fora grupos e contatos de outros canais.
export const destinatariosSemLista = async (
  campanha: Campanha
): Promise<Contact[]> => {
  const where: any = { companyId: campanha.companyId, active: true };

  if (String(campanha.tagListId) === TODOS_OS_CONTATOS) {
    where.isGroup = false;
    where.channel = "whatsapp";
  } else {
    const marcados = await ContactTag.findAll({
      where: { tagId: campanha.tagListId },
      attributes: ["contactId"]
    });
    where.id = { [Op.in]: marcados.map(marcado => marcado.contactId) };
  }

  return Contact.findAll({
    where,
    attributes: ["id", "name", "number", "email", "isGroup"],
    order: [["id", "ASC"]]
  });
};
