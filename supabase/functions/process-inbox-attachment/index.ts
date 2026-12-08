// Caixa de entrada de comprovantes: lê o arquivo (quando preciso) e sugere o
// lançamento correspondente. Roda sempre como o usuário logado (anon key +
// Authorization), então as regras de acesso do banco e dos arquivos valem aqui.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { encodeBase64 } from "jsr:@std/encoding@1/base64";
import { extractReceiptData, toReceiptData } from "../_shared/receiptExtraction.ts";
import { amountsMatch, rankCandidates, searchWindows, type MatchCandidate } from "../_shared/inboxMatching.ts";

const BodySchema = z.object({ pending_id: z.string().uuid() });

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return json({ error: "Unauthorized" }, 401);

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: claims, error: claimsError } = await supabase.auth.getClaims(authHeader.replace("Bearer ", ""));
  if (claimsError || !claims?.claims?.sub) return json({ error: "Unauthorized" }, 401);

  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);
  const pendingId = parsed.data.pending_id;

  // A política da tabela só devolve pendências da organização do usuário.
  const { data: pending, error: pendingError } = await supabase
    .from("pending_attachments")
    .select("*")
    .eq("id", pendingId)
    .maybeSingle();
  if (pendingError) return json({ error: pendingError.message }, 500);
  if (!pending) return json({ error: "Pendência não encontrada." }, 404);
  if (pending.status === "attached") return json({ error: "Este comprovante já foi anexado." }, 409);

  const finish = async (fields: Record<string, unknown>) => {
    const { error } = await supabase.from("pending_attachments").update(fields).eq("id", pendingId);
    if (error) throw new Error(error.message);
    return json({ status: fields.status, suggested_transaction_id: fields.suggested_transaction_id ?? null });
  };

  try {
    let date: string | null = pending.extracted_date;
    let amount: number | null = pending.extracted_amount === null ? null : Number(pending.extracted_amount);
    let name: string | null = pending.extracted_name;
    const month: number | null = pending.extracted_month;
    const extractedFields: Record<string, unknown> = {};

    if (pending.source === "ai") {
      const { data: file, error: downloadError } = await supabase.storage
        .from("transaction-docs")
        .download(pending.file_path);
      if (downloadError || !file) throw new Error("Não foi possível baixar o arquivo.");
      const fileBase64 = encodeBase64(new Uint8Array(await file.arrayBuffer()));
      const receipt = toReceiptData(
        await extractReceiptData({
          fileBase64,
          fileName: pending.file_name ?? "comprovante",
          mimeType: pending.mime_type ?? file.type,
        }),
      );
      date = receipt.date;
      amount = receipt.amount;
      name = receipt.name;
      Object.assign(extractedFields, {
        extracted_date: receipt.date,
        extracted_amount: receipt.amount,
        extracted_name: receipt.name,
        extracted_memo: receipt.memo,
      });
    }

    const noMatch = (message: string | null) =>
      finish({ ...extractedFields, status: "no_match", suggested_transaction_id: null, candidate_ids: null, error_message: message });

    if (amount === null || !Number.isFinite(amount)) return await noMatch("Valor não identificado no comprovante.");
    const windows = searchWindows({ date, month }, new Date().toISOString().slice(0, 10));
    if (windows.length === 0) return await noMatch("Data não identificada no comprovante.");

    const abs = Math.abs(amount);
    const lo = (abs - 0.01).toFixed(2);
    const hi = (abs + 0.01).toFixed(2);
    let candidates: MatchCandidate[] = [];
    for (const window of windows) {
      const { data, error } = await supabase
        .from("transactions")
        .select("id, date, amount, description, memo")
        .eq("organization_id", pending.organization_id)
        .is("attachment_url", null)
        .gte("date", window.from)
        .lte("date", window.to)
        .or(`and(amount.gte.${lo},amount.lte.${hi}),and(amount.gte.-${hi},amount.lte.-${lo})`)
        .order("date", { ascending: true })
        .limit(200);
      if (error) throw new Error(error.message);
      candidates = (data ?? [])
        .map((t) => ({ ...t, amount: Number(t.amount) }))
        .filter((t) => amountsMatch(t.amount, abs));
      if (candidates.length > 0) break;
    }

    if (candidates.length === 0) return await noMatch(null);

    const ranked = rankCandidates(candidates, name, date);
    return await finish({
      ...extractedFields,
      status: "suggested",
      suggested_transaction_id: ranked[0].id,
      candidate_ids: ranked.map((c) => c.id),
      error_message: null,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro ao processar o comprovante.";
    console.error("process-inbox-attachment:", message);
    await supabase
      .from("pending_attachments")
      .update({ status: "error", error_message: message.slice(0, 500) })
      .eq("id", pendingId);
    return json({ status: "error", suggested_transaction_id: null, error: message });
  }
});
