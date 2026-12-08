import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Check, EyeOff, FileText, Loader2, RefreshCw, Search, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { useOrganization } from '@/hooks/useOrganization';
import { openAttachment } from '@/lib/openAttachment';
import { cn } from '@/lib/utils';
import {
  INBOX_ACCEPT,
  addToInbox,
  confirmPending,
  downloadInboxFile,
  fetchInboxTransactions,
  ignorePending,
  inboxPublicUrl,
  listPendingAttachments,
  processPending,
  searchTransactionsWithoutAttachment,
  type InboxTransaction,
  type PendingAttachment,
  type PendingStatus,
} from '@/lib/pendingAttachments';

const MONTH_NAMES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const fmtMoney = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const fmtDate = (iso: string) => iso.slice(0, 10).split('-').reverse().join('/');
const errorText = (e: unknown, fallback: string) =>
  (e && typeof e === 'object' && 'message' in e && typeof (e as any).message === 'string' && (e as any).message) || fallback;

const STATUS_LABEL: Record<PendingStatus, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  uploading: { label: 'Processando', variant: 'secondary' },
  suggested: { label: 'Lançamento sugerido', variant: 'default' },
  no_match: { label: 'Sem lançamento correspondente', variant: 'outline' },
  error: { label: 'Erro', variant: 'destructive' },
  attached: { label: 'Anexado', variant: 'default' },
  ignored: { label: 'Ignorado', variant: 'outline' },
};

function InboxPreview({ pending }: { pending: PendingAttachment }) {
  const isImage = (pending.mime_type || '').startsWith('image/');
  const { data: blobUrl, isLoading } = useQuery({
    queryKey: ['pending-attachment-file', pending.file_path],
    queryFn: async () => URL.createObjectURL(await downloadInboxFile(pending.file_path)),
    enabled: isImage,
    staleTime: Infinity,
    retry: false,
  });
  const open = () => openAttachment(inboxPublicUrl(pending.file_path));

  return (
    <button
      type="button"
      onClick={open}
      className="flex h-40 w-full items-center justify-center overflow-hidden rounded-md border bg-muted/40 md:h-44 md:w-44 md:flex-shrink-0"
      aria-label={`Abrir ${pending.file_name || 'arquivo'}`}
    >
      {isImage && blobUrl ? (
        <img src={blobUrl} alt={pending.file_name || 'Comprovante'} className="h-full w-full object-contain" />
      ) : isImage && isLoading ? (
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      ) : (
        <span className="flex flex-col items-center gap-2 text-sm text-muted-foreground">
          <FileText className="h-8 w-8" />
          Abrir arquivo
        </span>
      )}
    </button>
  );
}

function TransactionChoice({
  tx, accountName, selected, note, onSelect,
}: { tx: InboxTransaction; accountName: string; selected: boolean; note?: string; onSelect: () => void }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        'flex w-full flex-col gap-1 rounded-md border p-3 text-left text-sm transition-colors sm:flex-row sm:items-center sm:gap-3',
        selected ? 'border-primary bg-primary/10' : 'hover:bg-muted/50',
      )}
    >
      <span className="font-medium tabular-nums">{fmtDate(tx.date)}</span>
      <span className="min-w-0 flex-1">
        <span className="block break-words">{tx.description}</span>
        <span className="block text-xs text-muted-foreground">
          {accountName}{note ? ` · ${note}` : ''}
        </span>
      </span>
      <span className="font-semibold tabular-nums">{fmtMoney(tx.amount)}</span>
    </button>
  );
}

const PendingAttachments = () => {
  const { organizationId } = useOrganization();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState<string | null>(null);
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [selection, setSelection] = useState<Record<string, string>>({});
  const [manualChoice, setManualChoice] = useState<Record<string, InboxTransaction>>({});
  const [chooserFor, setChooserFor] = useState<PendingAttachment | null>(null);
  const [searchText, setSearchText] = useState('');

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['pending-attachments', organizationId] });

  const { data: pendings = [], isLoading, error: listError } = useQuery({
    queryKey: ['pending-attachments', organizationId, 'list'],
    queryFn: () => listPendingAttachments(organizationId!),
    enabled: Boolean(organizationId),
  });

  const candidateIds = useMemo(() => {
    const ids = new Set<string>();
    for (const p of pendings) {
      if (p.suggested_transaction_id) ids.add(p.suggested_transaction_id);
      for (const id of p.candidate_ids || []) ids.add(id);
    }
    return [...ids].sort();
  }, [pendings]);

  const { data: candidateTxs = [] } = useQuery({
    queryKey: ['pending-attachments', organizationId, 'candidates', candidateIds],
    queryFn: () => fetchInboxTransactions(organizationId!, candidateIds),
    enabled: Boolean(organizationId) && candidateIds.length > 0,
  });
  const txById = useMemo(() => new Map(candidateTxs.map(t => [t.id, t])), [candidateTxs]);

  const { data: accounts = [] } = useQuery({
    queryKey: ['inbox-accounts', organizationId],
    queryFn: async () => {
      const { data, error } = await supabase.from('accounts').select('id, name').eq('organization_id', organizationId!);
      if (error) throw error;
      return data || [];
    },
    enabled: Boolean(organizationId),
  });
  const accountName = (id: string | null) => accounts.find(a => a.id === id)?.name || 'Sem conta';

  const { data: searchResults = [], isFetching: searching } = useQuery({
    queryKey: ['inbox-search', organizationId, searchText],
    queryFn: () => searchTransactionsWithoutAttachment(organizationId!, searchText),
    enabled: Boolean(organizationId) && Boolean(chooserFor),
  });

  // As prévias são blob URLs locais; libera a memória ao sair da página.
  useEffect(() => () => {
    for (const [, url] of queryClient.getQueriesData<string>({ queryKey: ['pending-attachment-file'] })) {
      if (url) URL.revokeObjectURL(url);
    }
    queryClient.removeQueries({ queryKey: ['pending-attachment-file'] });
  }, [queryClient]);

  const withBusy = async (id: string, action: () => Promise<void>) => {
    setBusy(b => ({ ...b, [id]: true }));
    try {
      await action();
    } finally {
      setBusy(b => ({ ...b, [id]: false }));
      await refresh();
    }
  };

  const handleFiles = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (!organizationId || files.length === 0) return;
    let added = 0;
    for (const [index, file] of files.entries()) {
      setUploading(`Enviando ${index + 1} de ${files.length}...`);
      try {
        const result = await addToInbox(organizationId, file);
        if (result.kind === 'duplicate') {
          toast.info(
            result.pending.status === 'attached'
              ? `"${file.name}" já foi anexado a um lançamento.`
              : `"${file.name}" já está na caixa de entrada.`,
          );
          continue;
        }
        added += 1;
        await refresh();
        await processPending(result.pending.id);
      } catch (e) {
        toast.error(`${file.name}: ${errorText(e, 'não foi possível enviar.')}`);
      }
      await refresh();
    }
    setUploading(null);
    if (added > 0) toast.success(added === 1 ? 'Comprovante recebido.' : `${added} comprovantes recebidos.`);
  };

  const handleReprocess = (pending: PendingAttachment) => withBusy(pending.id, async () => {
    try {
      const status = await processPending(pending.id);
      setSelection(s => { const { [pending.id]: _drop, ...rest } = s; return rest; });
      setManualChoice(m => { const { [pending.id]: _drop, ...rest } = m; return rest; });
      if (status === 'error') toast.error('Não foi possível processar o comprovante.');
    } catch (e) {
      toast.error(errorText(e, 'Não foi possível processar o comprovante.'));
    }
  });

  const handleIgnore = (pending: PendingAttachment) => withBusy(pending.id, async () => {
    try {
      await ignorePending(pending.id);
      toast.success('Comprovante ignorado.');
    } catch (e) {
      toast.error(errorText(e, 'Não foi possível ignorar o comprovante.'));
    }
  });

  const handleConfirm = (pending: PendingAttachment, transactionId: string) => withBusy(pending.id, async () => {
    try {
      const attached = await confirmPending(pending, transactionId);
      if (attached) toast.success('Comprovante anexado ao lançamento.');
      else toast.error('Esse lançamento já tem anexo.');
    } catch (e) {
      toast.error(errorText(e, 'Não foi possível anexar o comprovante.'));
    }
  });

  const openChooser = (pending: PendingAttachment) => {
    setSearchText(
      pending.extracted_amount !== null
        ? Math.abs(Number(pending.extracted_amount)).toLocaleString('pt-BR', { minimumFractionDigits: 2, useGrouping: false })
        : '',
    );
    setChooserFor(pending);
  };

  return (
    <div className="min-h-screen">
      <div className="mx-auto w-full max-w-[95vw] space-y-4 py-6 lg:max-w-5xl">
        <div className="flex flex-wrap items-center gap-3">
          <Button asChild variant="outline" size="sm">
            <Link to="/app"><ArrowLeft className="mr-1.5 h-4 w-4" />Voltar</Link>
          </Button>
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-bold">Anexos pendentes</h1>
            <p className="text-sm text-muted-foreground">
              Envie os comprovantes e confirme o lançamento de cada um.
            </p>
          </div>
          <input ref={fileInputRef} type="file" accept={INBOX_ACCEPT} multiple onChange={handleFiles} className="hidden" />
          <Button onClick={() => fileInputRef.current?.click()} disabled={Boolean(uploading) || !organizationId}>
            {uploading ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Upload className="mr-1.5 h-4 w-4" />}
            {uploading || 'Enviar comprovantes'}
          </Button>
        </div>

        {listError ? (
          <p className="text-sm text-destructive">Não foi possível carregar os anexos pendentes.</p>
        ) : isLoading ? (
          <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
        ) : pendings.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-sm text-muted-foreground">
              Nenhum anexo pendente. Envie fotos ou PDFs de comprovantes para começar.
            </CardContent>
          </Card>
        ) : (
          <ul className="space-y-4">
            {pendings.map(pending => {
              const status = STATUS_LABEL[pending.status as PendingStatus] || STATUS_LABEL.error;
              const ids = [...new Set([pending.suggested_transaction_id, ...(pending.candidate_ids || [])].filter(Boolean) as string[])];
              const candidates = ids.map(id => txById.get(id)).filter(Boolean) as InboxTransaction[];
              const manual = manualChoice[pending.id];
              const options = manual && !candidates.some(c => c.id === manual.id) ? [manual, ...candidates] : candidates;
              const selectedId = selection[pending.id] ?? pending.suggested_transaction_id ?? null;
              const selected = options.find(o => o.id === selectedId) || null;
              const isBusy = Boolean(busy[pending.id]);
              const extracted = [
                pending.extracted_date ? `Data ${fmtDate(pending.extracted_date)}` : pending.extracted_month ? `Mês ${MONTH_NAMES[pending.extracted_month - 1]}` : null,
                pending.extracted_amount !== null ? `Valor ${fmtMoney(Math.abs(Number(pending.extracted_amount)))}` : null,
                pending.extracted_name,
              ].filter(Boolean);

              return (
                <li key={pending.id}>
                  <Card>
                    <CardContent className="flex flex-col gap-4 p-4 md:flex-row">
                      <InboxPreview pending={pending} />
                      <div className="min-w-0 flex-1 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <p className="min-w-0 break-all font-medium">{pending.file_name || 'Arquivo'}</p>
                          <Badge variant={status.variant}>{status.label}</Badge>
                        </div>
                        <div className="text-sm">
                          <p className="text-xs uppercase tracking-wide text-muted-foreground">
                            {pending.source === 'filename' ? 'Lido do nome do arquivo' : 'Lido do comprovante'}
                          </p>
                          <p>{extracted.length > 0 ? extracted.join(' · ') : 'Nenhum dado lido ainda.'}</p>
                          {pending.extracted_memo && <p className="text-muted-foreground">{pending.extracted_memo}</p>}
                          {pending.error_message && <p className="text-destructive">{pending.error_message}</p>}
                        </div>

                        {options.length > 0 && (
                          <div className="space-y-2">
                            <p className="text-xs uppercase tracking-wide text-muted-foreground">
                              {options.length > 1 ? `${options.length} lançamentos possíveis — escolha um` : 'Lançamento sugerido'}
                            </p>
                            <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
                            {options.map(tx => (
                              <TransactionChoice
                                key={tx.id}
                                tx={tx}
                                accountName={accountName(tx.account_id)}
                                selected={tx.id === selectedId}
                                note={manual?.id === tx.id ? 'escolhido por você' : tx.attachment_url ? 'já tem anexo' : undefined}
                                onSelect={() => setSelection(s => ({ ...s, [pending.id]: tx.id }))}
                              />
                            ))}
                            </div>
                          </div>
                        )}

                        <div className="flex flex-wrap gap-2">
                          <Button size="sm" disabled={isBusy || !selected} onClick={() => selected && handleConfirm(pending, selected.id)}>
                            {isBusy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Check className="mr-1.5 h-4 w-4" />}
                            Confirmar
                          </Button>
                          <Button size="sm" variant="outline" disabled={isBusy} onClick={() => openChooser(pending)}>
                            <Search className="mr-1.5 h-4 w-4" />
                            Escolher outro lançamento
                          </Button>
                          <Button size="sm" variant="outline" disabled={isBusy} onClick={() => handleReprocess(pending)}>
                            <RefreshCw className="mr-1.5 h-4 w-4" />
                            Reprocessar
                          </Button>
                          <Button size="sm" variant="ghost" disabled={isBusy} onClick={() => handleIgnore(pending)}>
                            <EyeOff className="mr-1.5 h-4 w-4" />
                            Ignorar
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <Dialog open={Boolean(chooserFor)} onOpenChange={open => { if (!open) setChooserFor(null); }}>
        <DialogContent className="flex max-h-[90vh] flex-col">
          <DialogHeader>
            <DialogTitle>Escolher outro lançamento</DialogTitle>
            <DialogDescription>Só aparecem lançamentos da sua organização que ainda não têm anexo.</DialogDescription>
          </DialogHeader>
          <Input
            value={searchText}
            onChange={e => setSearchText(e.target.value)}
            placeholder="Buscar por descrição ou valor..."
            aria-label="Buscar lançamento"
          />
          <div className="min-h-0 flex-1 space-y-2 overflow-y-auto">
            {searching && searchResults.length === 0 ? (
              <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
            ) : searchResults.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">Nenhum lançamento sem anexo encontrado.</p>
            ) : (
              searchResults.map(tx => (
                <TransactionChoice
                  key={tx.id}
                  tx={tx}
                  accountName={accountName(tx.account_id)}
                  selected={false}
                  onSelect={() => {
                    if (!chooserFor) return;
                    setManualChoice(m => ({ ...m, [chooserFor.id]: tx }));
                    setSelection(s => ({ ...s, [chooserFor.id]: tx.id }));
                    setChooserFor(null);
                  }}
                />
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PendingAttachments;
