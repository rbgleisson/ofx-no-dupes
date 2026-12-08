import { describe, expect, it } from 'vitest';
import {
  amountsMatch,
  dateWindow,
  monthWindow,
  nextMonthFirstDays,
  rankCandidates,
  searchWindows,
  yearForMonth,
} from '../../supabase/functions/_shared/inboxMatching';
import { parseInboxFileName } from '@/lib/inboxFileName';

describe('período de busca do comprovante', () => {
  it('com data, busca de 5 dias antes a 5 dias depois', () => {
    expect(dateWindow('2026-09-03')).toEqual({ from: '2026-08-29', to: '2026-09-08' });
  });

  it('só com o mês, usa o ano atual quando o mês já chegou', () => {
    expect(yearForMonth(12, '2026-12-08')).toBe(2026);
    expect(monthWindow(9, '2026-12-08')).toEqual({ from: '2026-09-01', to: '2026-09-30' });
  });

  it('só com o mês, usa o ano anterior quando o mês ainda não chegou', () => {
    expect(monthWindow(11, '2026-03-10')).toEqual({ from: '2025-11-01', to: '2025-11-30' });
  });

  it('sem candidato no mês, tenta os 5 primeiros dias do mês seguinte', () => {
    expect(nextMonthFirstDays(9, '2026-12-08')).toEqual({ from: '2026-10-01', to: '2026-10-05' });
    expect(nextMonthFirstDays(12, '2026-03-10')).toEqual({ from: '2026-01-01', to: '2026-01-05' });
    expect(searchWindows({ date: null, month: 9 }, '2026-12-08')).toHaveLength(2);
  });

  it('a data tem prioridade sobre o mês, e sem nenhum dos dois não há busca', () => {
    expect(searchWindows({ date: '2026-09-03', month: 9 }, '2026-12-08')).toEqual([{ from: '2026-08-29', to: '2026-09-08' }]);
    expect(searchWindows({ date: null, month: null }, '2026-12-08')).toEqual([]);
  });
});

describe('candidatos do comprovante', () => {
  it('compara o valor absoluto com tolerância de 1 centavo', () => {
    expect(amountsMatch(-150, 150)).toBe(true);
    expect(amountsMatch(150.01, -150)).toBe(true);
    expect(amountsMatch(150.02, 150)).toBe(false);
  });

  it('sugere primeiro o lançamento mais parecido com o nome, sem acento nem maiúsculas', () => {
    const tx = (id: string, description: string, memo: string | null = null) =>
      ({ id, date: '2026-09-10', amount: -150, description, memo });
    const ranked = rankCandidates(
      [tx('a', 'PIX ENVIADO MARIA SOUZA'), tx('b', 'Pagamento', 'joão da silva'), tx('c', 'TARIFA')],
      'João da Silva',
    );
    expect(ranked.map(c => c.id)).toEqual(['b', 'a', 'c']);
  });
});

describe('nome do arquivo de comprovante', () => {
  it('lê o mês antes do igual e remove COMP do início do nome', () => {
    expect(parseInboxFileName('12= COMP ENERGISA - 150,00.pdf')).toEqual({ month: 12, amount: 150, name: 'ENERGISA' });
  });

  it('lê o valor após o último separador, preserva hífens no nome e ignora sufixo de cópia', () => {
    expect(parseInboxFileName('3=COMP ÁGUA - SAAE - 1.234,56 (1).pdf')).toEqual({ month: 3, amount: 1234.56, name: 'ÁGUA - SAAE' });
  });

  it('aceita o nome enviado pela tela sem o prefixo COMP', () => {
    expect(parseInboxFileName('12= ENERGISA - 150,00.pdf')).toEqual({ month: 12, amount: 150, name: 'ENERGISA' });
  });

  it('rejeita mês inválido, valor inválido ou nome vazio no formato com igual', () => {
    expect(parseInboxFileName('13= COMP ENERGISA - 150,00.pdf')).toBeNull();
    expect(parseInboxFileName('12= COMP ENERGISA - inválido.pdf')).toBeNull();
    expect(parseInboxFileName('12= COMP - 150,00.pdf')).toBeNull();
  });

  it('lê mês, valor e nome', () => {
    expect(parseInboxFileName('09 - 1.234,56 - JOAO DA SILVA.pdf')).toEqual({ month: 9, amount: 1234.56, name: 'JOAO DA SILVA' });
    expect(parseInboxFileName('set_150,00_Padaria_Central.jpg')).toEqual({ month: 9, amount: 150, name: 'Padaria Central' });
  });

  it('devolve null quando o nome não segue o formato (a IA lê o arquivo)', () => {
    expect(parseInboxFileName('IMG_20260915_101500.jpg')).toBeNull();
    expect(parseInboxFileName('13 - 100,00 - FULANO.pdf')).toBeNull();
    expect(parseInboxFileName('comprovante pix.pdf')).toBeNull();
  });
});
