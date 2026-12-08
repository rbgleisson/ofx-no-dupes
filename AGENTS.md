# Architecture Rules
- Enforce month closure in database triggers for financial writes (both old and new periods) and use an organization-scoped RPC for closure/reopening; client controls are not security boundaries.
- Pay and reverse installments atomically through an authenticated RPC so a closed month cannot leave an orphan payment or partially reversed installment.

- Keep the bank-available closing separate from the org non-transfer subtotal; calculate only non-investment accounts with statement anchors through the selected period end and disclose statement/history differences rather than writing artificial adjustments — bank liquidity and operating cashflow are distinct.

- Persist every user-edited monthly opening balance in `monthly_opening_balances`, even when equal to the fallback; months without a saved value default to the bank-available balance at the prior month end (fetchMonthlyOpeningBalance, shared by screen, summary and Excel) — keeps the opening reconcilable with the banks.
- With an account filter, the main-screen block anchors on the latest bank statement balance (account_statement_balances, from OFX LEDGERBAL or manual) and sums all that account's transactions — keeps per-account balances reconcilable with the bank.
- Month Entradas/Saídas use splitMonthCashflow (src/lib/monthComposition.ts) everywhere on screen and summary; closures snapshot month balance via close_month_with_snapshot RPC — one rule prevents card/summary drift.
- Catalog list search (categories, chart of accounts) goes through filterCatalog (src/lib/catalogSearch.ts), accent- and case-insensitive over name plus code — one matcher keeps every registry lookup behaving the same.
- The receipt inbox (pending_attachments, src/lib/pendingAttachments.ts, /app/anexos) stays separate from the manual attachment flow (attachmentStore.ts, TransactionFormDialog) — the user asked that those not change.
- process-inbox-attachment runs with the caller's JWT (anon key + Authorization, verify_jwt = true), never the service role; matching rules live in supabase/functions/_shared/inboxMatching.ts and are unit-tested from src/test — RLS stays the security boundary and the rules stay testable.
- Receipt AI extraction (prompt + model) lives only in supabase/functions/_shared/receiptExtraction.ts, used by extract-attachment-data and process-inbox-attachment through @lovable.dev/ai-gateway — one prompt/model for both entry points.
- Browser checks must set localStorage `ofx_browser_storage_version` before opening the app — runBrowserStorageMaintenance wipes a restored session on a fresh browser.
