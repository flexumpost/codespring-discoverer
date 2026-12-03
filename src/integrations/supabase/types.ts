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
      closed_days: {
        Row: {
          created_at: string
          date: string
          id: string
          label: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          id?: string
          label?: string | null
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          label?: string | null
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_templates: {
        Row: {
          audience: string
          body: string
          id: string
          slug: string
          subject: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          audience: string
          body: string
          id?: string
          slug: string
          subject: string
          updated_at?: string
        }
        Update: {
          audience?: string
          body?: string
          id?: string
          slug?: string
          subject?: string
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      login_logs: {
        Row: {
          created_at: string
          email: string
          id: string
          last_seen_at: string
          logged_in_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          last_seen_at?: string
          logged_in_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          last_seen_at?: string
          logged_in_at?: string
          user_id?: string
        }
        Relationships: []
      }
      mail_item_logs: {
        Row: {
          action: string
          created_at: string
          id: string
          mail_item_id: string
          new_value: string | null
          old_value: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          id?: string
          mail_item_id: string
          new_value?: string | null
          old_value?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          id?: string
          mail_item_id?: string
          new_value?: string | null
          old_value?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mail_item_logs_mail_item_id_fkey"
            columns: ["mail_item_id"]
            isOneToOne: false
            referencedRelation: "mail_items"
            referencedColumns: ["id"]
          },
        ]
      }
      mail_items: {
        Row: {
          action_rejected_reason: string | null
          chosen_action: string | null
          created_at: string
          id: string
          is_registered: boolean
          mail_type: Database["public"]["Enums"]["mail_type"]
          note_read: boolean
          notes: string | null
          operator_id: string
          photo_url: string | null
          pickup_date: string | null
          porto_option: string | null
          received_at: string
          scan_url: string | null
          scanned_at: string | null
          sender_name: string | null
          stamp_number: number | null
          status: Database["public"]["Enums"]["mail_status"]
          tenant_id: string | null
          tracking_number: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          action_rejected_reason?: string | null
          chosen_action?: string | null
          created_at?: string
          id?: string
          is_registered?: boolean
          mail_type?: Database["public"]["Enums"]["mail_type"]
          note_read?: boolean
          notes?: string | null
          operator_id: string
          photo_url?: string | null
          pickup_date?: string | null
          porto_option?: string | null
          received_at?: string
          scan_url?: string | null
          scanned_at?: string | null
          sender_name?: string | null
          stamp_number?: number | null
          status?: Database["public"]["Enums"]["mail_status"]
          tenant_id?: string | null
          tracking_number?: string | null
          updated_at?: string
        }
        Update: {
          action_rejected_reason?: string | null
          chosen_action?: string | null
          created_at?: string
          id?: string
          is_registered?: boolean
          mail_type?: Database["public"]["Enums"]["mail_type"]
          note_read?: boolean
          notes?: string | null
          operator_id?: string
          photo_url?: string | null
          pickup_date?: string | null
          porto_option?: string | null
          received_at?: string
          scan_url?: string | null
          scanned_at?: string | null
          sender_name?: string | null
          stamp_number?: number | null
          status?: Database["public"]["Enums"]["mail_status"]
          tenant_id?: string | null
          tracking_number?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "mail_items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      new_mail_batches: {
        Row: {
          created_at: string
          due_at: string
          error_message: string | null
          id: string
          kind: string
          locked_at: string | null
          mail_item_ids: string[]
          status: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          due_at?: string
          error_message?: string | null
          id?: string
          kind?: string
          locked_at?: string | null
          mail_item_ids?: string[]
          status?: string
          tenant_id: string
        }
        Update: {
          created_at?: string
          due_at?: string
          error_message?: string | null
          id?: string
          kind?: string
          locked_at?: string | null
          mail_item_ids?: string[]
          status?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "new_mail_batches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      new_mail_deliveries: {
        Row: {
          batch_id: string
          channel: string
          error_message: string | null
          id: string
          provider_id: string | null
          recipient: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          channel: string
          error_message?: string | null
          id?: string
          provider_id?: string | null
          recipient: string
          status?: string
          updated_at?: string
        }
        Update: {
          batch_id?: string
          channel?: string
          error_message?: string | null
          id?: string
          provider_id?: string | null
          recipient?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "new_mail_deliveries_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "new_mail_batches"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          mail_item_id: string | null
          message: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          mail_item_id?: string | null
          message: string
          title: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          mail_item_id?: string | null
          message?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_mail_item_id_fkey"
            columns: ["mail_item_id"]
            isOneToOne: false
            referencedRelation: "mail_items"
            referencedColumns: ["id"]
          },
        ]
      }
      officernd_invoice_log: {
        Row: {
          created_at: string
          flag_after: boolean | null
          flag_before: boolean | null
          id: string
          invoice_id: string | null
          new_status: string | null
          note: string | null
          old_status: string | null
          source: string
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          flag_after?: boolean | null
          flag_before?: boolean | null
          id?: string
          invoice_id?: string | null
          new_status?: string | null
          note?: string | null
          old_status?: string | null
          source?: string
          tenant_id?: string | null
        }
        Update: {
          created_at?: string
          flag_after?: boolean | null
          flag_before?: boolean | null
          id?: string
          invoice_id?: string | null
          new_status?: string | null
          note?: string | null
          old_status?: string | null
          source?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "officernd_invoice_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      officernd_invoices: {
        Row: {
          amount: number | null
          created_at: string
          due_date: string | null
          id: string
          invoice_id: string
          member_email: string | null
          member_id: string | null
          raw: Json | null
          status: string
          team_id: string | null
          tenant_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          created_at?: string
          due_date?: string | null
          id?: string
          invoice_id: string
          member_email?: string | null
          member_id?: string | null
          raw?: Json | null
          status: string
          team_id?: string | null
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number | null
          created_at?: string
          due_date?: string | null
          id?: string
          invoice_id?: string
          member_email?: string | null
          member_id?: string | null
          raw?: Json | null
          status?: string
          team_id?: string | null
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "officernd_invoices_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      officernd_settings: {
        Row: {
          enabled: boolean
          id: number
          org_slug: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          id?: number
          org_slug?: string | null
          updated_at?: string
        }
        Update: {
          enabled?: boolean
          id?: number
          org_slug?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      officernd_sync_log: {
        Row: {
          amount_text: string | null
          charge_id: string | null
          created_at: string
          error_message: string | null
          id: string
          mail_item_id: string
          member_id: string | null
          plan_name: string | null
          plan_type: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          amount_text?: string | null
          charge_id?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          mail_item_id: string
          member_id?: string | null
          plan_name?: string | null
          plan_type?: string | null
          status?: string
        }
        Update: {
          amount_text?: string | null
          charge_id?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          mail_item_id?: string
          member_id?: string | null
          plan_name?: string | null
          plan_type?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "officernd_sync_log_mail_item_id_fkey"
            columns: ["mail_item_id"]
            isOneToOne: false
            referencedRelation: "mail_items"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_tokens: {
        Row: {
          created_at: string
          email: string
          expires_at: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          expires_at: string
          token?: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          expires_at?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      operator_administrators: {
        Row: {
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "operator_administrators_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      pricing_settings: {
        Row: {
          category: string
          field_key: string
          field_value: string
          id: string
          tier: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          field_key: string
          field_value: string
          id?: string
          tier: string
          updated_at?: string
        }
        Update: {
          category?: string
          field_key?: string
          field_value?: string
          id?: string
          tier?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          first_name: string | null
          id: string
          last_name: string | null
          tour_completed_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          first_name?: string | null
          id: string
          last_name?: string | null
          tour_completed_at?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          first_name?: string | null
          id?: string
          last_name?: string | null
          tour_completed_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      returned_letters: {
        Row: {
          created_at: string
          email_body: string
          email_sent_at: string | null
          email_subject: string
          id: string
          mail_item_ids: string[]
          operator_id: string
          photo_path: string
          recipient_name: string
          responded_at: string | null
          sent_address: string
          shipment_numbers: number[]
          shipment_snapshot: NonNullable<Json>
          status: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email_body: string
          email_sent_at?: string | null
          email_subject: string
          id?: string
          mail_item_ids?: string[]
          operator_id: string
          photo_path: string
          recipient_name?: string
          responded_at?: string | null
          sent_address: string
          shipment_numbers?: number[]
          shipment_snapshot?: NonNullable<Json>
          status?: string
          tenant_id: string
        }
        Update: {
          created_at?: string
          email_body?: string
          email_sent_at?: string | null
          email_subject?: string
          id?: string
          mail_item_ids?: string[]
          operator_id?: string
          photo_path?: string
          recipient_name?: string
          responded_at?: string | null
          sent_address?: string
          shipment_numbers?: number[]
          shipment_snapshot?: NonNullable<Json>
          status?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "returned_letters_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      scheduled_type_changes: {
        Row: {
          created_at: string
          created_by: string
          effective_date: string
          executed_at: string | null
          id: string
          new_tenant_type_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          effective_date: string
          executed_at?: string | null
          id?: string
          new_tenant_type_id: string
          tenant_id: string
        }
        Update: {
          created_at?: string
          created_by?: string
          effective_date?: string
          executed_at?: string | null
          id?: string
          new_tenant_type_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "scheduled_type_changes_new_tenant_type_id_fkey"
            columns: ["new_tenant_type_id"]
            isOneToOne: false
            referencedRelation: "tenant_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scheduled_type_changes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      sms_preferences: {
        Row: {
          enabled: boolean
          phone_number: string | null
          prompted_at: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          phone_number?: string | null
          prompted_at?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          enabled?: boolean
          phone_number?: string | null
          prompted_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sms_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      tenant_types: {
        Row: {
          allowed_actions: NonNullable<Json>
          created_at: string
          description: string | null
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          allowed_actions?: NonNullable<Json>
          created_at?: string
          description?: string | null
          id?: string
          name: string
        }
        Update: {
          allowed_actions?: NonNullable<Json>
          created_at?: string
          description?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      tenant_users: {
        Row: {
          created_at: string
          id: string
          tenant_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          tenant_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_users_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenants: {
        Row: {
          address: string | null
          billed_by_company: string | null
          billed_by_email: string | null
          company_name: string
          contact_email: string | null
          contact_first_name: string | null
          contact_last_name: string | null
          contact_phone: string | null
          created_at: string
          default_mail_action: string | null
          default_mail_pickup_hour: number | null
          default_mail_pickup_weekday: number
          default_package_action: string | null
          default_package_pickup_hour: number | null
          default_package_pickup_weekday: number
          has_unpaid_invoice: boolean
          id: string
          is_active: boolean
          is_partner: boolean
          shipping_address: string | null
          shipping_address_2: string | null
          shipping_city: string | null
          shipping_co: string | null
          shipping_confirmed: boolean
          shipping_country: string | null
          shipping_recipient: string | null
          shipping_state: string | null
          shipping_zip: string | null
          tenant_type_id: string
          updated_at: string
          user_id: string | null
          welcome_email_sent_at: string | null
          zoho_account_id: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          billed_by_company?: string | null
          billed_by_email?: string | null
          company_name: string
          contact_email?: string | null
          contact_first_name?: string | null
          contact_last_name?: string | null
          contact_phone?: string | null
          created_at?: string
          default_mail_action?: string | null
          default_mail_pickup_hour?: number | null
          default_mail_pickup_weekday?: number
          default_package_action?: string | null
          default_package_pickup_hour?: number | null
          default_package_pickup_weekday?: number
          has_unpaid_invoice?: boolean
          id?: string
          is_active?: boolean
          is_partner?: boolean
          shipping_address?: string | null
          shipping_address_2?: string | null
          shipping_city?: string | null
          shipping_co?: string | null
          shipping_confirmed?: boolean
          shipping_country?: string | null
          shipping_recipient?: string | null
          shipping_state?: string | null
          shipping_zip?: string | null
          tenant_type_id: string
          updated_at?: string
          user_id?: string | null
          welcome_email_sent_at?: string | null
          zoho_account_id?: string | null
        }
        Update: {
          address?: string | null
          billed_by_company?: string | null
          billed_by_email?: string | null
          company_name?: string
          contact_email?: string | null
          contact_first_name?: string | null
          contact_last_name?: string | null
          contact_phone?: string | null
          created_at?: string
          default_mail_action?: string | null
          default_mail_pickup_hour?: number | null
          default_mail_pickup_weekday?: number
          default_package_action?: string | null
          default_package_pickup_hour?: number | null
          default_package_pickup_weekday?: number
          has_unpaid_invoice?: boolean
          id?: string
          is_active?: boolean
          is_partner?: boolean
          shipping_address?: string | null
          shipping_address_2?: string | null
          shipping_city?: string | null
          shipping_co?: string | null
          shipping_confirmed?: boolean
          shipping_country?: string | null
          shipping_recipient?: string | null
          shipping_state?: string | null
          shipping_zip?: string | null
          tenant_type_id?: string
          updated_at?: string
          user_id?: string | null
          welcome_email_sent_at?: string | null
          zoho_account_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tenants_tenant_type_id_fkey"
            columns: ["tenant_type_id"]
            isOneToOne: false
            referencedRelation: "tenant_types"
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
          role: Database["public"]["Enums"]["app_role"]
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
      zoho_webhook_logs: {
        Row: {
          address_transfer_status: string | null
          company_name: string | null
          contact_email: string | null
          error_message: string | null
          id: string
          payload: Json | null
          raw_status: string | null
          received_at: string
          resolved_action: string
          success: boolean
          tenant_id: string | null
          tenant_type_name: string | null
          welcome_email_status: string | null
        }
        ComputedFields: never
        Insert: {
          address_transfer_status?: string | null
          company_name?: string | null
          contact_email?: string | null
          error_message?: string | null
          id?: string
          payload?: Json | null
          raw_status?: string | null
          received_at?: string
          resolved_action: string
          success?: boolean
          tenant_id?: string | null
          tenant_type_name?: string | null
          welcome_email_status?: string | null
        }
        Update: {
          address_transfer_status?: string | null
          company_name?: string | null
          contact_email?: string | null
          error_message?: string | null
          id?: string
          payload?: Json | null
          raw_status?: string | null
          received_at?: string
          resolved_action?: string
          success?: boolean
          tenant_id?: string | null
          tenant_type_name?: string | null
          welcome_email_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "zoho_webhook_logs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      archive_mail_item: { Args: { _id: string }; Returns: string }
      claim_new_mail_batches: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          due_at: string
          error_message: string | null
          id: string
          kind: string
          locked_at: string | null
          mail_item_ids: string[]
          status: string
          tenant_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "new_mail_batches"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      email_queue_dispatch: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      get_login_logs: {
        Args: {
          _limit?: number
          _offset?: number
          _role: string
          _search?: string
        }
        Returns: {
          email: string
          id: string
          last_seen_at: string
          logged_in_at: string
          total_count: number
          user_id: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_operator: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_operator_administrator: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      mail_item_operator_fields_unchanged: {
        Args: {
          _id: string
          _is_registered: boolean
          _mail_type: string
          _operator_id: string
          _photo_url: string
          _porto_option: string
          _received_at: string
          _scan_url: string
          _scanned_at: string
          _sender_name: string
          _stamp_number: number
          _status: string
          _tenant_id: string
          _tracking_number: string
        }
        Returns: boolean
      }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      my_tenant_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
      next_default_pickup:
        | {
            Args: { _hour: number; _is_package: boolean; _tier: string }
            Returns: string
          }
        | {
            Args: {
              _hour: number
              _is_package: boolean
              _tier: string
              _weekday: number
            }
            Returns: string
          }
      owned_tenant_ids: { Args: { _user_id: string }; Returns: string[] }
      pause_idle_new_mail_worker: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      restore_archived_mail_item: { Args: { _id: string }; Returns: string }
      tenant_type_matches: {
        Args: { _tenant_id: string; _tenant_type_id: string }
        Returns: boolean
      }
      tenant_type_unchanged: {
        Args: { _id: string; _tenant_type_id: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "operator" | "tenant"
      mail_status:
        | "ny"
        | "afventer_handling"
        | "ulaest"
        | "laest"
        | "arkiveret"
        | "sendt_med_dao"
        | "sendt_med_postnord"
        | "sendt_retur"
      mail_type: "brev" | "pakke"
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
      app_role: ["operator", "tenant"],
      mail_status: [
        "ny",
        "afventer_handling",
        "ulaest",
        "laest",
        "arkiveret",
        "sendt_med_dao",
        "sendt_med_postnord",
        "sendt_retur",
      ],
      mail_type: ["brev", "pakke"],
    },
  },
} as const
