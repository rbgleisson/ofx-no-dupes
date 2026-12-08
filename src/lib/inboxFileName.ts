// Nomes "mês= COMP nome - valor" e "mês - valor - nome".
// Quando o nome segue um desses formatos, a caixa de entrada não precisa da IA.

export interface InboxFileNameData {
  month: number;
  amount: number;
  name: string;
}

const MONTHS = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];

function parseMonth(token: string): number | null {
  const clean = token.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
  if (/^\d{1,2}$/.test(clean)) {
    const n = Number(clean);
    return n >= 1 && n <= 12 ? n : null;
  }
  // "MARCO" sem cedilha também começa com MAR.
  const index = clean.length >= 3 ? MONTHS.indexOf(clean.slice(0, 3)) : -1;
  return index >= 0 && /^[A-Z]+$/.test(clean) ? index + 1 : null;
}

/** Aceita 1.234,56 · 1234,56 · 1234.56 · 1234 (com ou sem "R$"). */
export function parseBrazilianAmount(token: string): number | null {
  const clean = token.replace(/R\$/i, '').replace(/\s/g, '');
  let normalized: string;
  if (/^\d{1,3}(\.\d{3})*,\d{1,2}$/.test(clean) || /^\d+,\d{1,2}$/.test(clean)) {
    normalized = clean.replace(/\./g, '').replace(',', '.');
  } else if (/^\d+(\.\d{1,2})?$/.test(clean)) {
    normalized = clean;
  } else if (/^\d{1,3}(\.\d{3})+$/.test(clean)) {
    normalized = clean.replace(/\./g, '');
  } else {
    return null;
  }
  const value = Number(normalized);
  return Number.isFinite(value) && value > 0 ? Math.round(value * 100) / 100 : null;
}

/** Devolve null quando o nome não segue um dos formatos aceitos; aí a IA lê o arquivo. */
export function parseInboxFileName(fileName: string): InboxFileNameData | null {
  const base = fileName.replace(/\.[A-Za-z0-9]{1,5}$/, '');
  const equalsIndex = base.indexOf('=');
  if (equalsIndex >= 0) {
    const monthToken = base.slice(0, equalsIndex).trim();
    const separatorIndex = base.lastIndexOf(' - ');
    if (!/^\d{1,2}$/.test(monthToken) || separatorIndex <= equalsIndex) return null;
    const month = parseMonth(monthToken);
    const amount = parseBrazilianAmount(
      base.slice(separatorIndex + 3).replace(/(?:\s*\(\d+\))+\s*$/, '').trim(),
    );
    const name = base.slice(equalsIndex + 1, separatorIndex)
      .trim().replace(/^COMP(?:\s+|$)/i, '').replace(/\s+/g, ' ').trim();
    if (!month || amount === null || !name) return null;
    return { month, amount, name };
  }
  const match = base.match(/^\s*([^\s_-]+)\s*[-_]\s*((?:R\$\s*)?[\d.,]+)\s*[-_]\s*(.+?)\s*$/);
  if (!match) return null;
  const month = parseMonth(match[1]);
  const amount = parseBrazilianAmount(match[2]);
  const name = match[3].replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  if (!month || amount === null || !name) return null;
  return { month, amount, name };
}
