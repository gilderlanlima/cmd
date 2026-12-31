// Primeiro nome do contato para os disparos. Contato salvo só com o número fica sem nome.
export const primeiroNome = (nome?: string): string => {
  const primeiro = (nome || "").trim().split(/\s+/)[0];

  return /\p{L}/u.test(primeiro) ? primeiro : "";
};
