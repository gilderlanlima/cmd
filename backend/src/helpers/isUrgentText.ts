const URGENT =
  /\b(urgente|urgencia|reclamacao|reclamar|procon|cancelar|cancelamento|estorno|reembolso|absurdo|pessimo|advogado|processar|nao funciona|ninguem responde)\b/;

/** Mensagem que pede atenção: pressa, reclamação ou ameaça de desistir. */
const isUrgentText = (text?: string): boolean =>
  URGENT.test(
    String(text || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
  );

export default isUrgentText;
