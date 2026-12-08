// Caixa de entrada de comprovantes: envio, sugestão e associação ao lançamento.
// Separada do anexo manual (attachmentStore.ts), que não é alterado aqui.
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { compressImage } from '@/lib/imageCompression';
import { parseBrazilianAmount, parseInboxFileName } from '@/lib/inboxFileName';

export type PendingAttachment = Tables<'pending_attachments'>;
export type PendingStatus = 'uploading' | 'suggested' | 'no_match' | 'attached' | 'ignored' | 'error';

const BUCKET = 'transaction-docs';
const OPEN_STATUSES: PendingStatus[] = ['uploading', 'suggested', 'no_match', 'error'];
export const INBOX_ACCEPT = 'image/*,application/pdf';

export interface InboxTransaction {
  id: string;
  date: string;
  amount: number;
  description: string;
  memo: string | null;
  account_id: string | null;
  attachment_url: string | null;
}

const TX_COLUMNS = 'id, date, amount, description, memo, account_id, attachment_url';
const toTx = (row: any): InboxTransaction => ({ ...row, amount: Number(row.amount) });

export async function sha256Hex(file: Blob): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function listPendingAttachments(organizationId: string): Promise<PendingAttachment[]> {
  const { data, error } = await supabase
    .from('pending_attachments')
    .select('*')
    .eq('organization_id', organizationId)
    .in('status', OPEN_STATUSES)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function countPendingAttachments(organizationId: string): Promise<number> {
  const { count, error } = await supabase
    .from('pending_attachments')
    .select('id', { count: 'exact', head: true })
    .eq('organization_id', organizationId)
    .in('status', OPEN_STATUSES);
  if (error) throw error;
  return count || 0;
}

export type AddToInboxResult =
  | { kind: 'added'; pending: PendingAttachment }
  | { kind: 'restored'; pending: PendingAttachment }
  | { kind: 'duplicate'; pending: PendingAttachment };

/** Grava a pendência e envia o arquivo para a pasta da organização. */
export async function addToInbox(organizationId: string, file: File): Promise<AddToInboxResult> {
  if (!file.type.startsWith('image/') && file.type !== 'application/pdf') {
    throw new Error('Envie apenas fotos ou PDF.');
  }
  const fileHash = await sha256Hex(file);

  const { data: existing, error: existingError } = await supabase
    .from('pending_attachments')
    .select('*')
    .eq('organization_id', organizationId)
    .eq('file_hash', fileHash)
    .maybeSingle();
  if (existingError) throw existingError;
  if (existing) {
    if (existing.status !== 'ignored') return { kind: 'duplicate', pending: existing };
    // Um arquivo ignorado antes volta para a caixa em vez de ser recusado.
    const { data: restored, error } = await supabase
      .from('pending_attachments')
      .update({ status: 'uploading', error_message: null })
      .eq('id', existing.id)
      .select('*')
      .single();
    if (error) throw error;
    return { kind: 'restored', pending: restored };
  }

  const processed = await compressImage(file);
  const ext = (processed.name.split('.').pop() || 'bin').toLowerCase();
  const id = crypto.randomUUID();
  const filePath = `${organizationId}/inbox/${id}.${ext}`;
  const fromName = parseInboxFileName(file.name);
  const { data: { user } } = await supabase.auth.getUser();

  const { data: pending, error: insertError } = await supabase
    .from('pending_attachments')
    .insert({
      id,
      organization_id: organizationId,
      user_id: user?.id ?? null,
      file_path: filePath,
      file_name: file.name,
      mime_type: processed.type || file.type,
      file_hash: fileHash,
      source: fromName ? 'filename' : 'ai',
      status: 'uploading',
      extracted_month: fromName?.month ?? null,
      extracted_amount: fromName?.amount ?? null,
      extracted_name: fromName?.name ?? null,
    })
    .select('*')
    .single();
  if (insertError) {
    if (insertError.code === '23505') throw new Error('Este arquivo já foi enviado.');
    throw insertError;
  }

  const { error: uploadError } = await supabase.storage.from(BUCKET).upload(filePath, processed, {
    contentType: processed.type || file.type,
  });
  if (uploadError) {
    await supabase.from('pending_attachments').delete().eq('id', id);
    throw new Error(uploadError.message);
  }
  return { kind: 'added', pending };
}

/** Lê o comprovante (quando preciso) e sugere o lançamento. */
export async function processPending(pendingId: string): Promise<PendingStatus> {
  const { data, error } = await supabase.functions.invoke('process-inbox-attachment', {
    body: { pending_id: pendingId },
  });
  if (error) throw new Error('Não foi possível processar o comprovante.');
  return data?.status as PendingStatus;
}

export async function ignorePending(pendingId: string): Promise<void> {
  const { error } = await supabase.from('pending_attachments').update({ status: 'ignored' }).eq('id', pendingId);
  if (error) throw error;
}

/** URL no mesmo formato que o anexo manual grava em transactions.attachment_url. */
export function inboxPublicUrl(filePath: string): string {
  return supabase.storage.from(BUCKET).getPublicUrl(filePath).data.publicUrl;
}

export async function downloadInboxFile(filePath: string): Promise<Blob> {
  const { data, error } = await supabase.storage.from(BUCKET).download(filePath);
  if (error || !data) throw new Error('Não foi possível abrir o arquivo.');
  return data;
}

/**
 * Liga o arquivo ao lançamento, somente se ele for da organização e ainda não
 * tiver anexo. Devolve false quando nenhum lançamento foi alterado.
 */
export async function confirmPending(pending: PendingAttachment, transactionId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('transactions')
    .update({ attachment_url: inboxPublicUrl(pending.file_path) })
    .eq('id', transactionId)
    .eq('organization_id', pending.organization_id)
    .is('attachment_url', null)
    .select('id');
  if (error) throw error;
  if (!data || data.length === 0) return false;

  const { error: statusError } = await supabase
    .from('pending_attachments')
    .update({ status: 'attached', suggested_transaction_id: transactionId, error_message: null })
    .eq('id', pending.id);
  if (statusError) throw statusError;
  return true;
}

export async function fetchInboxTransactions(organizationId: string, ids: string[]): Promise<InboxTransaction[]> {
  if (ids.length === 0) return [];
  const { data, error } = await supabase
    .from('transactions')
    .select(TX_COLUMNS)
    .eq('organization_id', organizationId)
    .in('id', ids);
  if (error) throw error;
  return (data || []).map(toTx);
}

/** Busca por descrição, memo ou valor, só entre lançamentos sem anexo da organização. */
export async function searchTransactionsWithoutAttachment(
  organizationId: string,
  query: string,
): Promise<InboxTransaction[]> {
  let q = supabase
    .from('transactions')
    .select(TX_COLUMNS)
    .eq('organization_id', organizationId)
    .is('attachment_url', null)
    .order('date', { ascending: false })
    .limit(50);
  const text = query.trim();
  const amount = parseBrazilianAmount(text.replace(/^-/, ''));
  if (amount !== null) {
    const lo = (amount - 0.01).toFixed(2);
    const hi = (amount + 0.01).toFixed(2);
    q = q.or(`and(amount.gte.${lo},amount.lte.${hi}),and(amount.gte.-${hi},amount.lte.-${lo})`);
  } else if (text) {
    const safe = text.replace(/["\\%]/g, ' ').trim();
    q = q.or(`description.ilike."%${safe}%",memo.ilike."%${safe}%"`);
  }
  const { data, error } = await q;
  if (error) throw error;
  return (data || []).map(toTx);
}
