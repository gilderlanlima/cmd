// Cartão de chave Pix nativo do WhatsApp (o mesmo do atalho "Pix" do WhatsApp Business).

export const PIX_TYPES = ["CNPJ", "CPF", "PHONE", "EMAIL", "EVP"] as const;

export type PixKeyType = typeof PIX_TYPES[number];

export interface PixKey {
  name: string;
  keyType: PixKeyType;
  key: string;
}

const LABELS: Record<PixKeyType, string> = {
  CNPJ: "CNPJ",
  CPF: "CPF",
  PHONE: "Telefone",
  EMAIL: "E-mail",
  EVP: "Chave aleatória"
};

// Devolve a chave no formato que o Pix espera, ou null se for inválida.
export const normalizePixKey = (keyType: PixKeyType, raw: string): string | null => {
  const value = String(raw || "").trim();

  if (keyType === "EMAIL") {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? value.toLowerCase() : null;
  }
  if (keyType === "EVP") {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
      ? value.toLowerCase()
      : null;
  }
  if (keyType === "PHONE") {
    let digits = value.replace(/\D/g, "");
    if (digits.length === 10 || digits.length === 11) digits = `55${digits}`;
    return /^55\d{10,11}$/.test(digits) ? `+${digits}` : null;
  }

  const code = value.replace(/[.\-/\s]/g, "").toUpperCase();
  if (keyType === "CPF") return /^\d{11}$/.test(code) ? code : null;
  return /^[0-9A-Z]{12}\d{2}$/.test(code) ? code : null;
};

export const buildPixContent = ({ name, keyType, key }: PixKey, referenceId: string) => {
  const zero = { value: 0, offset: 100 };

  return {
    interactiveMessage: {
      nativeFlowMessage: {
        buttons: [
          {
            name: "payment_info",
            buttonParamsJson: JSON.stringify({
              currency: "BRL",
              total_amount: zero,
              reference_id: referenceId,
              type: "physical-goods",
              order: {
                status: "pending",
                subtotal: zero,
                order_type: "ORDER",
                items: [{ name: "", amount: zero, quantity: 0, sale_amount: zero }]
              },
              payment_settings: [
                {
                  type: "pix_static_code",
                  pix_static_code: { merchant_name: name, key, key_type: keyType }
                }
              ],
              share_payment_status: false
            })
          }
        ]
      }
    }
  };
};

// Texto mostrado no histórico do CRM, tanto para o envio daqui quanto para o feito no celular.
export const getPixBody = (message: any): string | null => {
  const button = message?.interactiveMessage?.nativeFlowMessage?.buttons?.[0];
  if (button?.name !== "payment_info") return null;

  try {
    const settings = JSON.parse(button.buttonParamsJson)?.payment_settings || [];
    const pix = settings.find((item: any) => item?.pix_static_code)?.pix_static_code;
    if (!pix?.key) return null;
    const label = LABELS[pix.key_type as PixKeyType] || pix.key_type;
    return `💠 *Chave Pix* (${label})\n${pix.merchant_name}\n${pix.key}`;
  } catch (e) {
    return null;
  }
};
