/**
 * Acesso aos lançamentos financeiros no Supabase.
 *
 * A importação (upsertTransactionsByFitId) nunca apaga lançamentos
 * existentes nem sobrescreve o anexo vinculado: reimportar o mesmo
 * extrato deve atualizar o que veio do banco preservando o trabalho
 * manual do usuário (categoria, conta contábil e comprovante).
 */
import { supabase } from '@/integrations/supabase/client';

export interface Transaction {
  id: string;
  fit_id?: string | null;
  type?: string | null;
  date: string;
  amount: number;
  description: string;
  memo?: string | null;
  category_id?: string | null;
  account_id?: string | null;
  chart_account_id?: string | null;
  attachment_url?: string | null;
  is_transfer?: boolean;
  is_verified?: boolean;
  organization_id?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface ImportResult {
  imported: number;
  duplicates: number;
  total: number;
}

export interface TransactionFilters {
  day?: number;
  month?: number;
  year?: number;
  category_id?: string;
  account_id?: string;
  search?: string;
  amount?: number;
}

async function getUserId(): Promise<string> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');
  return user.id;
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function toYmd(date: Date): string {
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
}

function normalizeTransaction(tx: any): Transaction {
  return {
    ...tx,
    date: typeof tx?.date === 'string' ? tx.date : '',
    amount: Number(tx?.amount ?? 0),
    description: typeof tx?.description === 'string' ? tx.description : '',
    memo: typeof tx?.memo === 'string' ? tx.memo : null,
  } as Transaction;
}

async function getOrgId(): Promise<string> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');
  const { data } = await supabase.rpc('get_user_org_id', { _user_id: user.id });
  if (!data) throw new Error('No organization found');
  return data as string;
}

export async function fetchTransactions(filters?: TransactionFilters, organizationId?: string | null): Promise<Transaction[]> {
  // Sem organização explícita, usa a do usuário logado. Um super admin jamais
  // deve receber lançamentos de outras organizações por omissão do filtro.
  const orgId = organizationId ?? await getOrgId();

  const buildQuery = () => {
    let query = supabase.from('transactions').select('*').order('date', { ascending: false }).order('id', { ascending: false });

    query = query.eq('organization_id', orgId);


    if (filters?.year) {
      const year = filters.year;
      const month = filters.month;
      const day = filters.day;

      let startDate: string;
      let endDate: string;

      if (month && day) {
        const start = new Date(Date.UTC(year, month - 1, day));
        const end = new Date(start);
        end.setUTCDate(end.getUTCDate() + 1);
        startDate = toYmd(start);
        endDate = toYmd(end);
      } else if (month) {
        const start = new Date(Date.UTC(year, month - 1, 1));
        const end = month === 12
          ? new Date(Date.UTC(year + 1, 0, 1))
          : new Date(Date.UTC(year, month, 1));
        startDate = toYmd(start);
        endDate = toYmd(end);
      } else {
        startDate = `${year}-01-01`;
        endDate = `${year + 1}-01-01`;
      }

      query = query.gte('date', startDate).lt('date', endDate);
    }

    if (filters?.category_id) {
      query = query.eq('category_id', filters.category_id);
    }

    if (filters?.account_id) {
      query = query.eq('account_id', filters.account_id);
    }

    return query;
  };

  // Paginate to bypass the 1000-row API cap so annual / all-time totals are complete
  const pageSize = 1000;
  const all: any[] = [];
  for (let from = 0; from < 100000; from += pageSize) {
    const { data, error } = await buildQuery().range(from, from + pageSize - 1);
    if (error) throw error;
    const rows = data || [];
    all.push(...rows);
    if (rows.length < pageSize) break;
  }

  return all.map(normalizeTransaction);
}

export async function importTransactions(
  newTransactions: { fit_id: string; type: string; date: string; amount: number; description: string; memo?: string; account_id?: string | null }[]
): Promise<ImportResult> {
  const userId = await getUserId();
  const orgId = await getOrgId();
  const { data: existing } = await supabase.from('transactions').select('fit_id').eq('organization_id', orgId);
  const existingIds = new Set((existing || []).map(t => t.fit_id).filter(Boolean));

  const unique = newTransactions.filter(t => !existingIds.has(t.fit_id));

  if (unique.length > 0) {
    const withIds = unique.map(t => ({ ...t, user_id: userId, organization_id: orgId }));
    const { error } = await supabase.from('transactions').insert(withIds);
    if (error) throw error;
  }

  return {
    imported: unique.length,
    duplicates: newTransactions.length - unique.length,
    total: (existing?.length || 0) + unique.length,
  };
}

export async function addTransaction(tx: Omit<Transaction, 'id' | 'created_at' | 'updated_at'>): Promise<Transaction> {
  const userId = await getUserId();
  const orgId = await getOrgId();
  const { data, error } = await supabase.from('transactions').insert({ ...tx, user_id: userId, organization_id: orgId }).select().single();
  if (error) throw error;
  return data as Transaction;
}

export async function addTransactionsBulk(txs: Omit<Transaction, 'id' | 'created_at' | 'updated_at'>[]): Promise<number> {
  if (txs.length === 0) return 0;
  const userId = await getUserId();
  const orgId = await getOrgId();
  const rows = txs.map(tx => ({ ...tx, user_id: userId, organization_id: orgId }));
  
  // Insert in batches of 100 to avoid payload limits
  const batchSize = 100;
  let inserted = 0;
  for (let i = 0; i < rows.length; i += batchSize) {
    const batch = rows.slice(i, i + batchSize);
    const { error } = await supabase.from('transactions').insert(batch);
    if (error) throw error;
    inserted += batch.length;
  }
  return inserted;
}

export async function updateTransaction(id: string, updates: Partial<Transaction>): Promise<void> {
  const { error } = await supabase.from('transactions').update(updates).eq('id', id);
  if (error) throw error;
  if ('attachment_url' in updates || 'category_id' in updates || 'chart_account_id' in updates) {
    await syncAttachmentLink(id);
  }
}

/**
 * Keeps a permanent FITID -> (anexo, categoria, conta contábil) link so a future
 * re-import can restore everything even if the transaction row was deleted.
 */
export async function syncAttachmentLink(transactionId: string, _url?: string | null): Promise<void> {
  const { data, error: transactionError } = await supabase
    .from('transactions')
    .select('fit_id, account_id, organization_id, attachment_url, category_id, chart_account_id')
    .eq('id', transactionId)
    .maybeSingle();
  if (transactionError) throw transactionError;
  if (!data?.fit_id || !data.organization_id) return;

  const base = () => {
    let q = supabase
      .from('attachment_links')
      .select('id')
      .eq('organization_id', data.organization_id!)
      .eq('fit_id', data.fit_id!);
    return data.account_id ? q.eq('account_id', data.account_id) : q.is('account_id', null);
  };

  const { data: existing, error: linkReadError } = await base().maybeSingle();
  if (linkReadError) throw linkReadError;
  const values = {
    ...(data.attachment_url ? { attachment_url: data.attachment_url } : {}),
    ...(data.category_id ? { category_id: data.category_id } : {}),
    ...(data.chart_account_id ? { chart_account_id: data.chart_account_id } : {}),
  };
  const hasValue = Object.keys(values).length > 0;

  if (existing) {
    if (hasValue) {
      // Never erase a previously saved value when one field is cleared in the
      // current row. The link is historical recovery data, not a live mirror.
      const { error } = await supabase.from('attachment_links').update(values).eq('id', existing.id);
      if (error) throw error;
    }
  } else if (hasValue) {
    const { error } = await supabase.from('attachment_links').insert({
      organization_id: data.organization_id,
      account_id: data.account_id,
      fit_id: data.fit_id,
      ...values,
    });
    if (error) throw error;
  }
}

export async function deleteTransaction(id: string): Promise<void> {
  const { error } = await supabase.from('transactions').delete().eq('id', id);
  if (error) throw error;
}

export async function clearTransactions(): Promise<number> {
  // Transactions with attachments are intentionally retained. A later OFX
  // import updates these rows by FITID, preserving both their internal id and
  // attachment_url instead of orphaning the stored document.
  // O escopo por organização é obrigatório: sem ele um super admin apagaria
  // lançamentos de todas as organizações.
  const orgId = await getOrgId();
  const { data, error } = await supabase
    .from('transactions')
    .delete()
    .eq('organization_id', orgId)
    .is('attachment_url', null)
    .select('id');
  if (error) throw error;
  return data?.length ?? 0;
}


/** Fields that a re-import may legitimately refresh on an existing transaction. */
type UpsertRow = {
  fit_id?: string | null;
  type?: string | null;
  date: string;
  amount: number;
  description: string;
  memo?: string | null;
  category_id?: string | null;
  account_id?: string | null;
  chart_account_id?: string | null;
  is_transfer?: boolean;
  /** When set, this specific existing transaction is updated instead of inserted. */
  _update_id?: string | null;
};

export interface UpsertResult {
  inserted: number;
  updated: number;
  skipped?: number;
}

/** Extracts the economic portion of our legacy composite OFX id safely.
 * Raw bank FITIDs may themselves contain underscores, so splitting at the
 * first underscore corrupts the key. The date/amount boundary is stable.
 */
function getStableFitId(fitId: string): string {
  const boundary = fitId.match(/_\d{4}-\d{2}-\d{2}_-?\d+(?:\.\d+)?_/);
  return boundary?.index === undefined ? fitId : fitId.slice(boundary.index + 1);
}

/**
 * Imports transactions without ever deleting existing rows.
 * A row whose fit_id already exists (or that points at an explicit _update_id)
 * updates the existing transaction. `attachment_url` is NEVER written here, so
 * attachments already linked are always preserved.
 */
export async function upsertTransactionsByFitId(rows: UpsertRow[]): Promise<UpsertResult> {
  if (rows.length === 0) return { inserted: 0, updated: 0 };
  const userId = await getUserId();
  const orgId = await getOrgId();

  // Uma conta de outra organização nunca pode ser vinculada a este import
  const { data: orgAccounts } = await supabase.from('accounts').select('id').eq('organization_id', orgId);
  const allowedAccounts = new Set((orgAccounts || []).map(a => a.id));
  rows = rows.map(r => (r.account_id && !allowedAccounts.has(r.account_id) ? { ...r, account_id: null } : r));



  // Map existing fit_id -> candidates for this organization
  const existingMap = new Map<string, { id: string; account_id: string | null }[]>();
  const existingById = new Map<string, { category_id: string | null; chart_account_id: string | null; attachment_url: string | null }>();
  const pageSize = 1000;
  for (let from = 0; from < 100000; from += pageSize) {
    const { data, error } = await supabase
      .from('transactions')
      .select('id, fit_id, account_id, category_id, chart_account_id, attachment_url')
      .eq('organization_id', orgId)
      .range(from, from + pageSize - 1);
    if (error) throw error;
    const page = data || [];
    page.forEach(t => {
      if (t.fit_id) {
        const list = existingMap.get(t.fit_id) || [];
        list.push({ id: t.id, account_id: t.account_id });
        existingMap.set(t.fit_id, list);
      }
      existingById.set(t.id, { category_id: t.category_id, chart_account_id: t.chart_account_id, attachment_url: t.attachment_url });
    });
    if (page.length < pageSize) break;
  }

  const findExisting = (fitId?: string | null, accountId?: string | null): string | undefined => {
    if (!fitId) return undefined;
    const list = existingMap.get(fitId);
    if (!list || list.length === 0) return undefined;
    if (accountId) {
      // Only reuse a row from the SAME account; otherwise insert a new one
      const sameAccount = list.filter(c => c.account_id === accountId);
      return sameAccount.length === 1 ? sameAccount[0].id : undefined;
    }
    return list.length === 1 ? list[0].id : undefined;
  };

  // FITID -> anexo/categoria/conta contábil salvos (sobrevive à exclusão do lançamento)
  type SavedLink = { attachment_url: string | null; category_id: string | null; chart_account_id: string | null };
  const linkMap = new Map<string, SavedLink>();
  const linkByFit = new Map<string, SavedLink[]>();
  const linkByStableFit = new Map<string, SavedLink[]>();
  const addCandidate = (map: Map<string, SavedLink[]>, key: string, value: SavedLink) => {
    map.set(key, [...(map.get(key) || []), value]);
  };
  {
    const pageSize = 1000;
    for (let from = 0; from < 100000; from += pageSize) {
      const { data: links, error } = await supabase
        .from('attachment_links')
        .select('fit_id, account_id, attachment_url, category_id, chart_account_id')
        .eq('organization_id', orgId)
        .range(from, from + pageSize - 1);
      if (error) throw error;
      const page = links || [];
      page.forEach(l => {
        const value: SavedLink = {
          attachment_url: l.attachment_url ?? null,
          category_id: l.category_id ?? null,
          chart_account_id: l.chart_account_id ?? null,
        };
        linkMap.set(`${l.fit_id}|${l.account_id ?? ''}`, value);
        addCandidate(linkByFit, l.fit_id, value);
        const stableFit = getStableFitId(l.fit_id);
        const stableKey = `${stableFit}|${l.account_id ?? ''}`;
        addCandidate(linkByStableFit, stableKey, value);
      });
      if (page.length < pageSize) break;
    }
  }
  const findLink = (fitId?: string | null, accountId?: string | null): SavedLink | undefined => {
    if (!fitId) return undefined;
    const stableFit = getStableFitId(fitId);
    const exactAccount = linkMap.get(`${fitId}|${accountId ?? ''}`);
    if (exactAccount) return exactAccount;

    // Old links may not have an account_id. Accept account-less history first;
    // otherwise only use a fallback when it has a single unambiguous candidate.
    const accountlessExact = accountId ? linkMap.get(`${fitId}|`) : undefined;
    if (accountlessExact) return accountlessExact;
    const exactCandidates = linkByFit.get(fitId) || [];
    if (exactCandidates.length === 1) return exactCandidates[0];

    const stableAccountCandidates = linkByStableFit.get(`${stableFit}|${accountId ?? ''}`) || [];
    if (stableAccountCandidates.length === 1) return stableAccountCandidates[0];
    const stableAccountless = accountId ? linkByStableFit.get(`${stableFit}|`) || [] : [];
    return stableAccountless.length === 1 ? stableAccountless[0] : undefined;
  };

  const toInsert: any[] = [];
  const toUpdate: { id: string; values: any }[] = [];
  const importedTransactionIds: string[] = [];

  for (const row of rows) {
    const { _update_id, ...rest } = row;
    const targetId = _update_id || findExisting(rest.fit_id, rest.account_id ?? null);
    const saved = findLink(rest.fit_id, rest.account_id ?? null);

    if (targetId) {
      // attachment_url intentionally omitted — never overwritten by an import
      // categoria e conta contábil já preenchidas são preservadas
      const prev = existingById.get(targetId);
      toUpdate.push({
        id: targetId,
        values: {
          date: rest.date,
          amount: rest.amount,
          description: rest.description,
          memo: rest.memo ?? null,
          category_id: prev?.category_id ?? saved?.category_id ?? rest.category_id ?? null,
          account_id: rest.account_id ?? null,
          chart_account_id: prev?.chart_account_id ?? saved?.chart_account_id ?? rest.chart_account_id ?? null,
          is_transfer: rest.is_transfer ?? false,
          ...(rest.type ? { type: rest.type } : {}),
          ...(prev?.attachment_url || !saved?.attachment_url ? {} : { attachment_url: saved.attachment_url }),
        },
      });

    } else {
      toInsert.push({
        ...rest,
        category_id: saved?.category_id ?? rest.category_id ?? null,
        chart_account_id: saved?.chart_account_id ?? rest.chart_account_id ?? null,
        user_id: userId,
        organization_id: orgId,
        ...(saved?.attachment_url ? { attachment_url: saved.attachment_url } : {}),
      });
    }
  }


  const batchSize = 100;
  let insertedCount = 0;
  let skippedCount = 0;
  const insertErrors: string[] = [];
  for (let i = 0; i < toInsert.length; i += batchSize) {
    const batch = toInsert.slice(i, i + batchSize);
    const { data, error } = await supabase.from('transactions').insert(batch).select('id');
    if (!error) {
      insertedCount += batch.length;
      importedTransactionIds.push(...(data || []).map(transaction => transaction.id));
      continue;
    }
    // One bad row must never cancel the whole import: retry row by row.
    for (const row of batch) {
      const single = await supabase.from('transactions').insert(row).select('id').maybeSingle();
      if (single.error) {
        if (single.error.code === '23505') {
          skippedCount += 1;
          continue;
        }
        insertErrors.push(single.error.message);
        continue;
      }
      insertedCount += 1;
      if (single.data?.id) importedTransactionIds.push(single.data.id);
    }
  }


  let updatedCount = 0;
  for (const u of toUpdate) {
    const { error } = await supabase.from('transactions').update(u.values).eq('id', u.id);
    if (error) {
      insertErrors.push(error.message);
      continue;
    }
    updatedCount += 1;
    importedTransactionIds.push(u.id);
  }

  // Every imported category, chart account, and restored attachment must be
  // protected immediately, not only after a later manual edit.
  const syncBatchSize = 20;
  for (let i = 0; i < importedTransactionIds.length; i += syncBatchSize) {
    await Promise.all(importedTransactionIds.slice(i, i + syncBatchSize).map(id => syncAttachmentLink(id).catch(() => undefined)));
  }

  if (insertedCount === 0 && updatedCount === 0 && insertErrors.length > 0) {
    throw new Error(insertErrors[0]);
  }

  return { inserted: insertedCount, updated: updatedCount, skipped: skippedCount };
}

/** Returns how many of the given transaction ids currently have an attachment linked. */
export async function countAttachments(ids: string[]): Promise<number> {
  if (ids.length === 0) return 0;
  let total = 0;
  const chunk = 200;
  for (let i = 0; i < ids.length; i += chunk) {
    const { data, error } = await supabase
      .from('transactions')
      .select('id, attachment_url')
      .in('id', ids.slice(i, i + chunk));
    if (error) throw error;
    total += (data || []).filter(t => !!t.attachment_url).length;
  }
  return total;
}

/** Counts all transactions of the current organization that have an attachment linked. */
export async function countAllAttachments(): Promise<number> {
  const orgId = await getOrgId();
  const { count, error } = await supabase
    .from('transactions')
    .select('id', { count: 'exact', head: true })
    .eq('organization_id', orgId)
    .not('attachment_url', 'is', null);
  if (error) throw error;
  return count || 0;
}
