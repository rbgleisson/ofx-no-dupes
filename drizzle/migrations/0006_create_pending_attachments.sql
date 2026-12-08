CREATE TABLE public.pending_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid DEFAULT auth.uid(),
  file_path text NOT NULL,
  file_name text,
  mime_type text,
  file_hash text,
  source text NOT NULL DEFAULT 'ai' CHECK (source IN ('filename', 'ai')),
  status text NOT NULL DEFAULT 'uploading' CHECK (status IN ('uploading', 'suggested', 'no_match', 'attached', 'ignored', 'error')),
  extracted_month int CHECK (extracted_month BETWEEN 1 AND 12),
  extracted_date date,
  extracted_amount numeric,
  extracted_name text,
  extracted_memo text,
  suggested_transaction_id uuid REFERENCES public.transactions(id) ON DELETE SET NULL,
  candidate_ids uuid[],
  error_message text,
  created_at timestamptz DEFAULT now()
);

CREATE UNIQUE INDEX pending_attachments_org_hash_key ON public.pending_attachments (organization_id, file_hash);
CREATE INDEX pending_attachments_org_status_idx ON public.pending_attachments (organization_id, status, created_at DESC);
CREATE INDEX pending_attachments_suggested_tx_idx ON public.pending_attachments (suggested_transaction_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.pending_attachments TO authenticated;
GRANT ALL ON public.pending_attachments TO service_role;

ALTER TABLE public.pending_attachments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Org members can view pending attachments" ON public.pending_attachments
  FOR SELECT TO authenticated
  USING (organization_id = public.get_user_org_id(auth.uid()));

CREATE POLICY "Org members can insert pending attachments" ON public.pending_attachments
  FOR INSERT TO authenticated
  WITH CHECK (organization_id = public.get_user_org_id(auth.uid()));

CREATE POLICY "Org members can update pending attachments" ON public.pending_attachments
  FOR UPDATE TO authenticated
  USING (organization_id = public.get_user_org_id(auth.uid()))
  WITH CHECK (organization_id = public.get_user_org_id(auth.uid()));

CREATE POLICY "Org members can delete pending attachments" ON public.pending_attachments
  FOR DELETE TO authenticated
  USING (organization_id = public.get_user_org_id(auth.uid()));