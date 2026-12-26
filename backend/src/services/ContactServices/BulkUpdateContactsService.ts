import { Op } from "sequelize";
import AppError from "../../errors/AppError";
import Contact from "../../models/Contact";
import ContactWallet from "../../models/ContactWallet";

export type BulkContactAction =
  | "set-wallet"
  | "remove-wallet"
  | "disable-bot"
  | "enable-bot";

interface Request {
  contactIds: number[];
  companyId: number | string;
  action: BulkContactAction;
  queueId?: number | string | null;
  userId?: number | string | null;
}

const BulkUpdateContactsService = async ({
  contactIds,
  companyId,
  action,
  queueId,
  userId
}: Request): Promise<number> => {
  // Só mexe em contatos da própria empresa.
  const contacts = await Contact.findAll({
    where: { id: { [Op.in]: contactIds }, companyId },
    attributes: ["id"]
  });
  const ids = contacts.map(c => c.id);

  if (ids.length === 0) {
    throw new AppError("ERR_NO_CONTACT_FOUND", 404);
  }

  if (action === "disable-bot" || action === "enable-bot") {
    await Contact.update(
      { disableBot: action === "disable-bot" },
      { where: { id: { [Op.in]: ids }, companyId } }
    );
    return ids.length;
  }

  await ContactWallet.destroy({
    where: { companyId, contactId: { [Op.in]: ids } }
  });

  if (action === "set-wallet") {
    if (!queueId) {
      throw new AppError("ERR_WALLET_QUEUE_REQUIRED", 400);
    }
    await ContactWallet.bulkCreate(
      ids.map(contactId => ({
        walletId: userId || null,
        queueId,
        contactId,
        companyId
      })) as any
    );
  }

  return ids.length;
};

export default BulkUpdateContactsService;
