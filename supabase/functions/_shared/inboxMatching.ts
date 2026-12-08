// Regras puras de associação comprovante → lançamento (sem dependências),
// usadas pela função process-inbox-attachment e pelos testes em src/test.

export interface DateRange {
  /** Primeiro dia, inclusive (YYYY-MM-DD). */
  from: string;
  /** Último dia, inclusive (YYYY-MM-DD). */
  to: string;
}

export interface MatchCandidate {
  id: string;
  date: string;
  amount: number;
  description: string | null;
  memo: string | null;
}

const DAY_MS = 86_400_000;
const pad = (n: number) => String(n).padStart(2, "0");
const iso = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const parseIso = (s: string) => new Date(`${s}T00:00:00Z`);

/** Sem acento e em maiúsculas, só letras e números separados por espaço. */
export function normalizeText(value: string | null | undefined): string {
  return (value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, " ")
    .trim();
}

/** Data do comprovante: de 5 dias antes a 5 dias depois. */
export function dateWindow(date: string, days = 5): DateRange {
  const base = parseIso(date).getTime();
  return { from: iso(new Date(base - days * DAY_MS)), to: iso(new Date(base + days * DAY_MS)) };
}

/** Só o mês: ano atual se o mês já chegou, senão o ano anterior. */
export function yearForMonth(month: number, today: string): number {
  const [year, currentMonth] = today.split("-").map(Number);
  return month <= currentMonth ? year : year - 1;
}

/** Mês inteiro do comprovante. */
export function monthWindow(month: number, today: string): DateRange {
  const year = yearForMonth(month, today);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return { from: `${year}-${pad(month)}-01`, to: `${year}-${pad(month)}-${pad(lastDay)}` };
}

/** Segunda tentativa quando o mês não tem candidato: 5 primeiros dias do mês seguinte. */
export function nextMonthFirstDays(month: number, today: string, days = 5): DateRange {
  const year = yearForMonth(month, today);
  const nextYear = month === 12 ? year + 1 : year;
  const nextMonth = month === 12 ? 1 : month + 1;
  return { from: `${nextYear}-${pad(nextMonth)}-01`, to: `${nextYear}-${pad(nextMonth)}-${pad(days)}` };
}

/** Períodos de busca, em ordem de tentativa. Vazio quando não há data nem mês. */
export function searchWindows(
  extracted: { date: string | null; month: number | null },
  today: string,
): DateRange[] {
  if (extracted.date) return [dateWindow(extracted.date)];
  if (extracted.month) return [monthWindow(extracted.month, today), nextMonthFirstDays(extracted.month, today)];
  return [];
}

/** Valor absoluto igual, com tolerância de 1 centavo. */
export function amountsMatch(a: number, b: number): boolean {
  return Math.round(Math.abs(Math.abs(a) - Math.abs(b)) * 100) <= 1;
}

/** De 0 a 1: parte das palavras do nome que aparecem na descrição/memo. */
export function nameSimilarity(name: string | null | undefined, candidate: Pick<MatchCandidate, "description" | "memo">): number {
  const words = normalizeText(name).split(" ").filter((w) => w.length >= 2);
  if (words.length === 0) return 0;
  const haystack = ` ${normalizeText(`${candidate.description ?? ""} ${candidate.memo ?? ""}`)} `;
  const hits = words.filter((w) => haystack.includes(` ${w} `) || (w.length >= 4 && haystack.includes(w))).length;
  return hits / words.length;
}

/** Mais parecido primeiro; no empate, a data mais próxima e depois a mais antiga. */
export function rankCandidates<T extends MatchCandidate>(
  candidates: T[],
  name: string | null | undefined,
  referenceDate?: string | null,
): T[] {
  const distance = (c: T) => (referenceDate ? Math.abs(parseIso(c.date).getTime() - parseIso(referenceDate).getTime()) : 0);
  return [...candidates]
    .map((c) => ({ c, score: nameSimilarity(name, c), dist: distance(c) }))
    .sort((a, b) => b.score - a.score || a.dist - b.dist || a.c.date.localeCompare(b.c.date) || a.c.id.localeCompare(b.c.id))
    .map((x) => x.c);
}
