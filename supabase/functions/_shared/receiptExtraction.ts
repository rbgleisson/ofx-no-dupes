// Leitura de comprovantes por IA, compartilhada por extract-attachment-data e
// process-inbox-attachment: um só prompt e um só modelo para as duas entradas.
import { streamChatCompletion } from "npm:@lovable.dev/ai-gateway@0.1.22";
import type {} from "./ai-gateway/models.d.ts";

export const RECEIPT_MODEL = "google/gemini-3.8-flash";

export interface ReceiptData {
  date: string | null;
  amount: number | null;
  name: string | null;
  memo: string | null;
}

export class UnsupportedReceiptTypeError extends Error {
  constructor() {
    super("Unsupported file type. Use images or PDF.");
  }
}

export function buildReceiptPrompt(fileName: string): string {
  return `Analise este documento (${fileName}) e extraia as seguintes informações se disponíveis:
- Data do documento (formato YYYY-MM-DD)
- Valor total (número decimal, negativo se for despesa/pagamento)
- Nome do beneficiário, destinatário ou pagador (a pessoa ou empresa que recebeu ou enviou o pagamento)
- Descrição ou finalidade do pagamento

Responda APENAS em JSON válido, sem markdown, neste formato exato:
{"date": "YYYY-MM-DD" ou null, "amount": número ou null, "name": "nome" ou null, "memo": "descrição/finalidade" ou null}

Se não conseguir identificar algum campo, retorne null para ele.`;
}

/** Devolve o JSON lido pela IA, ou null quando a resposta não trouxe JSON. */
export async function extractReceiptData(input: {
  fileBase64: string;
  fileName: string;
  mimeType: string;
}): Promise<Record<string, unknown> | null> {
  const { fileBase64, fileName, mimeType } = input;
  const text = { type: "text" as const, text: buildReceiptPrompt(fileName) };
  let filePart;
  if (mimeType?.startsWith("image/")) {
    filePart = {
      type: "image_url" as const,
      image_url: { url: `data:${mimeType};base64,${fileBase64}` },
    };
  } else if (mimeType === "application/pdf") {
    filePart = {
      type: "file" as const,
      file: { filename: fileName, file_data: `data:application/pdf;base64,${fileBase64}` },
    };
  } else {
    throw new UnsupportedReceiptTypeError();
  }

  const stream = await streamChatCompletion({
    model: RECEIPT_MODEL,
    messages: [{ role: "user", content: [text, filePart] }],
    temperature: 0.1,
  });

  let content = "";
  for await (const event of stream) {
    content += event.choices?.[0]?.delta?.content ?? "";
  }

  const jsonMatch = content.match(/\{[\s\S]*?\}/);
  return jsonMatch ? JSON.parse(jsonMatch[0]) : null;
}

/** Normaliza a resposta da IA para os campos gravados na caixa de entrada. */
export function toReceiptData(raw: Record<string, unknown> | null): ReceiptData {
  const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
  const date = str(raw?.date);
  const amount = typeof raw?.amount === "number" ? raw.amount : Number.parseFloat(String(raw?.amount ?? ""));
  return {
    date: date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null,
    amount: Number.isFinite(amount) ? Math.round(amount * 100) / 100 : null,
    name: str(raw?.name),
    memo: str(raw?.memo),
  };
}
