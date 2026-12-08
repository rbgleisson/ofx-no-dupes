export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      account_adjustments: {
        Row: {
          account_id: string
          created_at: string
          delta: number
          id: string
          new_balance: number
          note: string | null
          organization_id: string
          previous_balance: number
          transaction_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          delta: number
          id?: string
          new_balance: number
          note?: string | null
          organization_id: string
          previous_balance: number
          transaction_id?: string | null
          user_id: string
        }
        Update: {
          account_id?: string
          created_at?: string
          delta?: number
          id?: string
          new_balance?: number
          note?: string | null
          organization_id?: string
          previous_balance?: number
          transaction_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_adjustments_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_adjustments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_adjustments_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      account_statement_balances: {
        Row: {
          account_id: string
          balance: number
          balance_date: string
          created_at: string
          id: string
          organization_id: string
          source: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          balance: number
          balance_date: string
          created_at?: string
          id?: string
          organization_id: string
          source?: string
        }
        Update: {
          account_id?: string
          balance?: number
          balance_date?: string
          created_at?: string
          id?: string
          organization_id?: string
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_statement_balances_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_statement_balances_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      accounts: {
        Row: {
          color: string
          created_at: string
          id: string
          is_manual: boolean
          kind: string
          name: string
          opening_balance: number
          opening_balance_date: string | null
          organization_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          id?: string
          is_manual?: boolean
          kind?: string
          name: string
          opening_balance?: number
          opening_balance_date?: string | null
          organization_id?: string | null
          user_id?: string | null
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          is_manual?: boolean
          kind?: string
          name?: string
          opening_balance?: number
          opening_balance_date?: string | null
          organization_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "accounts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      attachment_links: {
        Row: {
          account_id: string | null
          attachment_url: string | null
          category_id: string | null
          chart_account_id: string | null
          created_at: string
          fit_id: string
          id: string
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          attachment_url?: string | null
          category_id?: string | null
          chart_account_id?: string | null
          created_at?: string
          fit_id: string
          id?: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          attachment_url?: string | null
          category_id?: string | null
          chart_account_id?: string | null
          created_at?: string
          fit_id?: string
          id?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "attachment_links_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attachment_links_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attachment_links_chart_account_id_fkey"
            columns: ["chart_account_id"]
            isOneToOne: false
            referencedRelation: "chart_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attachment_links_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      authorized_emails: {
        Row: {
          created_at: string
          created_by: string | null
          email: string
          id: string
          organization_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          email: string
          id?: string
          organization_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          email?: string
          id?: string
          organization_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "authorized_emails_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          code: string | null
          color: string
          created_at: string
          id: string
          name: string
          organization_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          code?: string | null
          color?: string
          created_at?: string
          id?: string
          name: string
          organization_id?: string | null
          user_id?: string | null
        }
        Update: {
          code?: string | null
          color?: string
          created_at?: string
          id?: string
          name?: string
          organization_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "categories_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      chart_accounts: {
        Row: {
          code: string
          created_at: string
          id: string
          name: string
          organization_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          name: string
          organization_id?: string | null
          user_id?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          name?: string
          organization_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chart_accounts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      contatos_recorrentes: {
        Row: {
          categoria_id: string | null
          created_at: string
          documento: string
          documento_digits: string | null
          id: string
          nome: string
          organization_id: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          categoria_id?: string | null
          created_at?: string
          documento: string
          documento_digits?: never
          id?: string
          nome: string
          organization_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          categoria_id?: string | null
          created_at?: string
          documento?: string
          documento_digits?: never
          id?: string
          nome?: string
          organization_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contatos_recorrentes_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contatos_recorrentes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      installments: {
        Row: {
          account_id: string | null
          amount: number
          category_id: string | null
          created_at: string
          description: string
          due_date: string
          group_id: string
          id: string
          installment_number: number
          invoice_number: string | null
          is_paid: boolean
          notes: string | null
          organization_id: string | null
          paid_at: string | null
          total_installments: number
          transaction_id: string | null
          type: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          amount: number
          category_id?: string | null
          created_at?: string
          description: string
          due_date: string
          group_id?: string
          id?: string
          installment_number?: number
          invoice_number?: string | null
          is_paid?: boolean
          notes?: string | null
          organization_id?: string | null
          paid_at?: string | null
          total_installments?: number
          transaction_id?: string | null
          type?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          account_id?: string | null
          amount?: number
          category_id?: string | null
          created_at?: string
          description?: string
          due_date?: string
          group_id?: string
          id?: string
          installment_number?: number
          invoice_number?: string | null
          is_paid?: boolean
          notes?: string | null
          organization_id?: string | null
          paid_at?: string | null
          total_installments?: number
          transaction_id?: string | null
          type?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "installments_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "installments_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "installments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "installments_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      investment_positions: {
        Row: {
          account_id: string
          aplicado_no_mes: number
          created_at: string
          id: string
          month: number
          organization_id: string
          rendimento_mes: number
          saldo_anterior: number
          saldo_atual: number
          updated_at: string
          updated_by: string | null
          year: number
        }
        ComputedFields: never
        Insert: {
          account_id: string
          aplicado_no_mes?: number
          created_at?: string
          id?: string
          month: number
          organization_id: string
          rendimento_mes?: number
          saldo_anterior?: number
          saldo_atual?: number
          updated_at?: string
          updated_by?: string | null
          year: number
        }
        Update: {
          account_id?: string
          aplicado_no_mes?: number
          created_at?: string
          id?: string
          month?: number
          organization_id?: string
          rendimento_mes?: number
          saldo_anterior?: number
          saldo_atual?: number
          updated_at?: string
          updated_by?: string | null
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "investment_positions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "investment_positions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      login_attempts: {
        Row: {
          created_at: string
          email: string
          id: string
          ip: string | null
          success: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          ip?: string | null
          success?: boolean
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          ip?: string | null
          success?: boolean
        }
        Relationships: []
      }
      month_closures: {
        Row: {
          closed_at: string
          closed_by: string
          closed_month_balance: number | null
          closed_total_with_investments: number | null
          month: number
          organization_id: string
          year: number
        }
        ComputedFields: never
        Insert: {
          closed_at?: string
          closed_by: string
          closed_month_balance?: number | null
          closed_total_with_investments?: number | null
          month: number
          organization_id: string
          year: number
        }
        Update: {
          closed_at?: string
          closed_by?: string
          closed_month_balance?: number | null
          closed_total_with_investments?: number | null
          month?: number
          organization_id?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "month_closures_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      monthly_opening_balances: {
        Row: {
          amount: number
          created_at: string
          id: string
          month: number
          organization_id: string
          updated_at: string
          updated_by: string | null
          year: number
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          id?: string
          month: number
          organization_id: string
          updated_at?: string
          updated_by?: string | null
          year: number
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          month?: number
          organization_id?: string
          updated_at?: string
          updated_by?: string | null
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "monthly_opening_balances_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          accountant_columns: Json | null
          accountant_debit_code: string
          accountant_email: string | null
          created_at: string
          id: string
          name: string
          owner_id: string
          plan_status: string
        }
        ComputedFields: never
        Insert: {
          accountant_columns?: Json | null
          accountant_debit_code?: string
          accountant_email?: string | null
          created_at?: string
          id?: string
          name: string
          owner_id: string
          plan_status?: string
        }
        Update: {
          accountant_columns?: Json | null
          accountant_debit_code?: string
          accountant_email?: string | null
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
          plan_status?: string
        }
        Relationships: []
      }
      pending_attachments: {
        Row: {
          candidate_ids: string[] | null
          created_at: string | null
          error_message: string | null
          extracted_amount: number | null
          extracted_date: string | null
          extracted_memo: string | null
          extracted_month: number | null
          extracted_name: string | null
          file_hash: string | null
          file_name: string | null
          file_path: string
          id: string
          mime_type: string | null
          organization_id: string
          source: string
          status: string
          suggested_transaction_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          candidate_ids?: string[] | null
          created_at?: string | null
          error_message?: string | null
          extracted_amount?: number | null
          extracted_date?: string | null
          extracted_memo?: string | null
          extracted_month?: number | null
          extracted_name?: string | null
          file_hash?: string | null
          file_name?: string | null
          file_path: string
          id?: string
          mime_type?: string | null
          organization_id: string
          source?: string
          status?: string
          suggested_transaction_id?: string | null
          user_id?: string | null
        }
        Update: {
          candidate_ids?: string[] | null
          created_at?: string | null
          error_message?: string | null
          extracted_amount?: number | null
          extracted_date?: string | null
          extracted_memo?: string | null
          extracted_month?: number | null
          extracted_name?: string | null
          file_hash?: string | null
          file_name?: string | null
          file_path?: string
          id?: string
          mime_type?: string | null
          organization_id?: string
          source?: string
          status?: string
          suggested_transaction_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pending_attachments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pending_attachments_suggested_transaction_id_fkey"
            columns: ["suggested_transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
          organization_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          id?: string
          organization_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
          organization_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          account_id: string | null
          amount: number
          attachment_url: string | null
          category_id: string | null
          chart_account_id: string | null
          created_at: string
          date: string
          description: string
          fit_id: string | null
          id: string
          is_transfer: boolean
          is_verified: boolean
          memo: string | null
          organization_id: string | null
          transfer_group_id: string | null
          type: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          amount: number
          attachment_url?: string | null
          category_id?: string | null
          chart_account_id?: string | null
          created_at?: string
          date: string
          description: string
          fit_id?: string | null
          id?: string
          is_transfer?: boolean
          is_verified?: boolean
          memo?: string | null
          organization_id?: string | null
          transfer_group_id?: string | null
          type?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          account_id?: string | null
          amount?: number
          attachment_url?: string | null
          category_id?: string | null
          chart_account_id?: string | null
          created_at?: string
          date?: string
          description?: string
          fit_id?: string | null
          id?: string
          is_transfer?: boolean
          is_verified?: boolean
          memo?: string | null
          organization_id?: string | null
          transfer_group_id?: string | null
          type?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "transactions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_chart_account_id_fkey"
            columns: ["chart_account_id"]
            isOneToOne: false
            referencedRelation: "chart_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      user_permissions: {
        Row: {
          can_backup: boolean
          can_clear_all: boolean
          can_create_transactions: boolean
          can_delete_transactions: boolean
          can_edit_transactions: boolean
          can_export: boolean
          can_import: boolean
          can_manage_accounts: boolean
          can_manage_categories: boolean
          can_manage_chart_accounts: boolean
          can_view_totals: boolean
          created_at: string
          id: string
          is_active: boolean
          organization_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          can_backup?: boolean
          can_clear_all?: boolean
          can_create_transactions?: boolean
          can_delete_transactions?: boolean
          can_edit_transactions?: boolean
          can_export?: boolean
          can_import?: boolean
          can_manage_accounts?: boolean
          can_manage_categories?: boolean
          can_manage_chart_accounts?: boolean
          can_view_totals?: boolean
          created_at?: string
          id?: string
          is_active?: boolean
          organization_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          can_backup?: boolean
          can_clear_all?: boolean
          can_create_transactions?: boolean
          can_delete_transactions?: boolean
          can_edit_transactions?: boolean
          can_export?: boolean
          can_import?: boolean
          can_manage_accounts?: boolean
          can_manage_categories?: boolean
          can_manage_chart_accounts?: boolean
          can_view_totals?: boolean
          created_at?: string
          id?: string
          is_active?: boolean
          organization_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_permissions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      assert_financial_month_open: {
        Args: { _date: string; _historical?: boolean; _org: string }
        Returns: undefined
      }
      can_access_transaction_doc: { Args: { _name: string }; Returns: boolean }
      can_upload_transaction_doc: { Args: { _name: string }; Returns: boolean }
      close_month_with_snapshot: {
        Args: {
          _month: number
          _month_balance: number
          _organization_id: string
          _total_with_investments: number
          _year: number
        }
        Returns: undefined
      }
      get_master_org_id: { Args: Record<PropertyKey, never>; Returns: string }
      get_org_member_label: { Args: { _user_id: string }; Returns: string }
      get_user_org_id: { Args: { _user_id: string }; Returns: string }
      get_user_permissions: { Args: { _user_id: string }; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_email_authorized: { Args: { _email: string }; Returns: boolean }
      is_org_owner: {
        Args: { _org_id: string; _user_id: string }
        Returns: boolean
      }
      is_super_admin: { Args: { _user_id: string }; Returns: boolean }
      list_all_users: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          email: string
          id: string
        }[]
      }
      list_org_users: {
        Args: { _org_id: string }
        Returns: {
          created_at: string
          email: string
          id: string
        }[]
      }
      set_installment_paid: {
        Args: { _id: string; _paid: boolean }
        Returns: undefined
      }
      set_month_closed: {
        Args: {
          _closed: boolean
          _month: number
          _organization_id: string
          _year: number
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "user" | "super_admin" | "owner"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user", "super_admin", "owner"],
    },
  },
} as const
