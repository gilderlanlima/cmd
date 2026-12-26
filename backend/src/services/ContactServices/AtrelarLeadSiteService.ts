import { Op } from "sequelize";
import Queue from "../../models/Queue";
import ContactWallet from "../../models/ContactWallet";
import logger from "../../utils/logger";

// Mensagem que o formulário "Solicitar teste" do site do BolsoOS envia pelo WhatsApp.
const PEDIDO_DE_TESTE = /solicitar um teste do bolsoos/i;
const FILA_DO_LEAD = "BOLSOOS";

// Quem pede teste pelo site entra obrigatoriamente na carteira da fila BOLSOOS (sem atendente fixo).
// Roda antes do ticket ser criado, então o ticket já nasce pendente nessa fila.
const AtrelarLeadSiteService = async (
  contactId: number,
  body: string | undefined,
  companyId: number
): Promise<void> => {
  try {
    if (!body || !PEDIDO_DE_TESTE.test(body)) return;

    const fila = await Queue.findOne({
      where: { companyId, name: { [Op.iLike]: FILA_DO_LEAD } }
    });
    if (!fila) {
      logger.warn(`[LEAD SITE] fila ${FILA_DO_LEAD} nao encontrada na empresa ${companyId}`);
      return;
    }

    await ContactWallet.destroy({ where: { companyId, contactId } });
    await ContactWallet.create({
      walletId: null,
      queueId: fila.id,
      contactId,
      companyId
    } as any);
  } catch (err) {
    logger.error(`[LEAD SITE] erro ao atrelar carteira: ${err}`);
  }
};

export default AtrelarLeadSiteService;
