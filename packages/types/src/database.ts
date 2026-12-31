/**
 * @file packages/types/src/database.ts
 * @description Canonical generated Supabase Database types for Ruang Digital
 * Schema source: Current development schema (migrations through 20261003131455)
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      workspaces: {
        Row: {
          id: string;
          name: string;
          slug: string;
          currency: string;
          timezone: string;
          locale: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          currency?: string;
          timezone?: string;
          locale?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          currency?: string;
          timezone?: string;
          locale?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      user_profiles: {
        Row: {
          id: string;
          workspace_id: string;
          auth_user_id: string;
          name: string;
          email: string;
          role: string;
          status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          auth_user_id: string;
          name: string;
          email: string;
          role?: string;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          auth_user_id?: string;
          name?: string;
          email?: string;
          role?: string;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'user_profiles_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
        ];
      };
      business_profiles: {
        Row: {
          id: string;
          workspace_id: string;
          business_name: string;
          legal_name: string | null;
          email: string;
          phone: string;
          whatsapp_number: string | null;
          address: string;
          logo_url: string | null;
          website_url: string | null;
          tax_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          business_name: string;
          legal_name?: string | null;
          email: string;
          phone: string;
          whatsapp_number?: string | null;
          address: string;
          logo_url?: string | null;
          website_url?: string | null;
          tax_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          business_name?: string;
          legal_name?: string | null;
          email?: string;
          phone?: string;
          whatsapp_number?: string | null;
          address?: string;
          logo_url?: string | null;
          website_url?: string | null;
          tax_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'business_profiles_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: true;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
        ];
      };
      bank_accounts: {
        Row: {
          id: string;
          workspace_id: string;
          bank_name: string;
          account_number: string;
          account_holder_name: string;
          branch: string | null;
          is_default: boolean;
          status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          bank_name: string;
          account_number: string;
          account_holder_name: string;
          branch?: string | null;
          is_default?: boolean;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          bank_name?: string;
          account_number?: string;
          account_holder_name?: string;
          branch?: string | null;
          is_default?: boolean;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'bank_accounts_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
        ];
      };
      app_settings: {
        Row: {
          id: string;
          workspace_id: string;
          key: string;
          value: Json;
          description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          key: string;
          value?: Json;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          key?: string;
          value?: Json;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'app_settings_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
        ];
      };
      audit_logs: {
        Row: {
          id: string;
          workspace_id: string;
          actor_id: string | null;
          action: string;
          entity_type: string;
          entity_id: string | null;
          before_state: Json | null;
          after_state: Json | null;
          reason: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          actor_id?: string | null;
          action: string;
          entity_type: string;
          entity_id?: string | null;
          before_state?: Json | null;
          after_state?: Json | null;
          reason?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          actor_id?: string | null;
          action?: string;
          entity_type?: string;
          entity_id?: string | null;
          before_state?: Json | null;
          after_state?: Json | null;
          reason?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'audit_logs_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
        ];
      };
      clients: {
        Row: {
          id: string;
          workspace_id: string;
          name: string;
          type: 'INDIVIDUAL' | 'COMPANY' | 'ORGANIZATION';
          email: string | null;
          phone: string | null;
          address: string | null;
          tax_id: string | null;
          status: 'ACTIVE' | 'ARCHIVED';
          notes: string | null;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
          archived_at: string | null;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          name: string;
          type: 'INDIVIDUAL' | 'COMPANY' | 'ORGANIZATION';
          email?: string | null;
          phone?: string | null;
          address?: string | null;
          tax_id?: string | null;
          status?: 'ACTIVE' | 'ARCHIVED';
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
          archived_at?: string | null;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          name?: string;
          type?: 'INDIVIDUAL' | 'COMPANY' | 'ORGANIZATION';
          email?: string | null;
          phone?: string | null;
          address?: string | null;
          tax_id?: string | null;
          status?: 'ACTIVE' | 'ARCHIVED';
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
          archived_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'clients_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
        ];
      };
      client_contacts: {
        Row: {
          id: string;
          client_id: string;
          name: string;
          position: string | null;
          email: string | null;
          phone: string | null;
          is_primary: boolean;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          client_id: string;
          name: string;
          position?: string | null;
          email?: string | null;
          phone?: string | null;
          is_primary?: boolean;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          client_id?: string;
          name?: string;
          position?: string | null;
          email?: string | null;
          phone?: string | null;
          is_primary?: boolean;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'client_contacts_client_id_fkey';
            columns: ['client_id'];
            isOneToOne: false;
            referencedRelation: 'clients';
            referencedColumns: ['id'];
          },
        ];
      };
      client_communications: {
        Row: {
          id: string;
          client_id: string;
          project_id: string | null;
          lead_id: string | null;
          channel: string;
          type: 'INBOUND' | 'OUTBOUND';
          summary: string;
          follow_up_date: string | null;
          communication_at: string;
          created_at: string;
          created_by: string;
        };
        Insert: {
          id?: string;
          client_id: string;
          project_id?: string | null;
          lead_id?: string | null;
          channel: string;
          type: 'INBOUND' | 'OUTBOUND';
          summary: string;
          follow_up_date?: string | null;
          communication_at?: string;
          created_at?: string;
          created_by?: string;
        };
        Update: {
          id?: string;
          client_id?: string;
          project_id?: string | null;
          lead_id?: string | null;
          channel?: string;
          type?: 'INBOUND' | 'OUTBOUND';
          summary?: string;
          follow_up_date?: string | null;
          communication_at?: string;
          created_at?: string;
          created_by?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'client_communications_client_id_fkey';
            columns: ['client_id'];
            isOneToOne: false;
            referencedRelation: 'clients';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'client_communications_lead_id_fkey';
            columns: ['lead_id'];
            isOneToOne: false;
            referencedRelation: 'leads';
            referencedColumns: ['id'];
          },
        ];
      };
      inbound_requests: {
        Row: {
          id: string;
          workspace_id: string;
          source:
            | 'WEBSITE'
            | 'RFQ'
            | 'WHATSAPP'
            | 'INSTAGRAM'
            | 'REFERRAL'
            | 'PHONE'
            | 'MEETING'
            | 'MANUAL';
          sender_name: string;
          sender_email: string | null;
          sender_phone: string | null;
          company_name: string | null;
          service_id: string | null;
          service_package_id: string | null;
          budget_range: string | null;
          message: string;
          raw_payload: Json | null;
          status: 'NEW' | 'REVIEWED' | 'CONVERTED' | 'REJECTED' | 'ARCHIVED';
          converted_client_id: string | null;
          converted_lead_id: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          created_at: string;
          tracking_token: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          source:
            | 'WEBSITE'
            | 'RFQ'
            | 'WHATSAPP'
            | 'INSTAGRAM'
            | 'REFERRAL'
            | 'PHONE'
            | 'MEETING'
            | 'MANUAL';
          sender_name: string;
          sender_email?: string | null;
          sender_phone?: string | null;
          company_name?: string | null;
          service_id?: string | null;
          service_package_id?: string | null;
          budget_range?: string | null;
          message: string;
          raw_payload?: Json | null;
          status?: 'NEW' | 'REVIEWED' | 'CONVERTED' | 'REJECTED' | 'ARCHIVED';
          converted_client_id?: string | null;
          converted_lead_id?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          source?:
            | 'WEBSITE'
            | 'RFQ'
            | 'WHATSAPP'
            | 'INSTAGRAM'
            | 'REFERRAL'
            | 'PHONE'
            | 'MEETING'
            | 'MANUAL';
          sender_name?: string;
          sender_email?: string | null;
          sender_phone?: string | null;
          company_name?: string | null;
          service_id?: string | null;
          service_package_id?: string | null;
          budget_range?: string | null;
          message?: string;
          raw_payload?: Json | null;
          status?: 'NEW' | 'REVIEWED' | 'CONVERTED' | 'REJECTED' | 'ARCHIVED';
          converted_client_id?: string | null;
          converted_lead_id?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'inbound_requests_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'inbound_requests_converted_client_id_fkey';
            columns: ['converted_client_id'];
            isOneToOne: false;
            referencedRelation: 'clients';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'inbound_requests_converted_lead_id_fkey';
            columns: ['converted_lead_id'];
            isOneToOne: false;
            referencedRelation: 'leads';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'inbound_requests_service_id_fkey';
            columns: ['service_id'];
            isOneToOne: false;
            referencedRelation: 'services';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'inbound_requests_service_package_id_fkey';
            columns: ['service_package_id'];
            isOneToOne: false;
            referencedRelation: 'service_packages';
            referencedColumns: ['id'];
          },
        ];
      };
      leads: {
        Row: {
          id: string;
          workspace_id: string;
          inbound_request_id: string | null;
          client_id: string | null;
          title: string;
          contact_name: string;
          contact_email: string | null;
          contact_phone: string | null;
          company_name: string | null;
          source:
            | 'WEBSITE'
            | 'RFQ'
            | 'WHATSAPP'
            | 'REFERRAL'
            | 'INSTAGRAM'
            | 'PHONE'
            | 'MEETING'
            | 'MANUAL';
          status:
            | 'NEW'
            | 'CONTACTED'
            | 'DISCUSSION'
            | 'QUALIFIED'
            | 'QUOTATION'
            | 'CONVERTED'
            | 'NOT_QUALIFIED'
            | 'LOST';
          estimated_value: number | null;
          follow_up_date: string | null;
          lost_reason: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
          archived_at: string | null;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          inbound_request_id?: string | null;
          client_id?: string | null;
          title: string;
          contact_name: string;
          contact_email?: string | null;
          contact_phone?: string | null;
          company_name?: string | null;
          source:
            | 'WEBSITE'
            | 'RFQ'
            | 'WHATSAPP'
            | 'REFERRAL'
            | 'INSTAGRAM'
            | 'PHONE'
            | 'MEETING'
            | 'MANUAL';
          status?:
            | 'NEW'
            | 'CONTACTED'
            | 'DISCUSSION'
            | 'QUALIFIED'
            | 'QUOTATION'
            | 'CONVERTED'
            | 'NOT_QUALIFIED'
            | 'LOST';
          estimated_value?: number | null;
          follow_up_date?: string | null;
          lost_reason?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
          archived_at?: string | null;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          inbound_request_id?: string | null;
          client_id?: string | null;
          title?: string;
          contact_name?: string;
          contact_email?: string | null;
          contact_phone?: string | null;
          company_name?: string | null;
          source?:
            | 'WEBSITE'
            | 'RFQ'
            | 'WHATSAPP'
            | 'REFERRAL'
            | 'INSTAGRAM'
            | 'PHONE'
            | 'MEETING'
            | 'MANUAL';
          status?:
            | 'NEW'
            | 'CONTACTED'
            | 'DISCUSSION'
            | 'QUALIFIED'
            | 'QUOTATION'
            | 'CONVERTED'
            | 'NOT_QUALIFIED'
            | 'LOST';
          estimated_value?: number | null;
          follow_up_date?: string | null;
          lost_reason?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
          archived_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'leads_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'leads_inbound_request_id_fkey';
            columns: ['inbound_request_id'];
            isOneToOne: true;
            referencedRelation: 'inbound_requests';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'leads_client_id_fkey';
            columns: ['client_id'];
            isOneToOne: false;
            referencedRelation: 'clients';
            referencedColumns: ['id'];
          },
        ];
      };
      number_sequences: {
        Row: {
          id: string;
          workspace_id: string;
          sequence_key: string;
          prefix: string;
          next_value: number;
          padding: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          sequence_key: string;
          prefix: string;
          next_value?: number;
          padding?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          sequence_key?: string;
          prefix?: string;
          next_value?: number;
          padding?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'number_sequences_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
        ];
      };
      services: {
        Row: {
          id: string;
          workspace_id: string;
          name: string;
          category: string;
          internal_description: string | null;
          public_title: string | null;
          public_description: string | null;
          pricing_type: 'FIXED' | 'STARTING_FROM' | 'REQUEST_QUOTATION';
          starting_price: number | null;
          estimated_duration_days: number | null;
          default_revision_cycles: number;
          is_public: boolean;
          is_active: boolean;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
          archived_at: string | null;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          name: string;
          category: string;
          internal_description?: string | null;
          public_title?: string | null;
          public_description?: string | null;
          pricing_type: 'FIXED' | 'STARTING_FROM' | 'REQUEST_QUOTATION';
          starting_price?: number | null;
          estimated_duration_days?: number | null;
          default_revision_cycles?: number;
          is_public?: boolean;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
          archived_at?: string | null;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          name?: string;
          category?: string;
          internal_description?: string | null;
          public_title?: string | null;
          public_description?: string | null;
          pricing_type?: 'FIXED' | 'STARTING_FROM' | 'REQUEST_QUOTATION';
          starting_price?: number | null;
          estimated_duration_days?: number | null;
          default_revision_cycles?: number;
          is_public?: boolean;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
          archived_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'services_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
        ];
      };
      service_packages: {
        Row: {
          id: string;
          workspace_id: string;
          service_id: string;
          name: string;
          internal_description: string | null;
          public_description: string | null;
          pricing_type: 'FIXED' | 'STARTING_FROM' | 'REQUEST_QUOTATION';
          price: number | null;
          estimated_duration_days: number | null;
          revision_cycles: number;
          is_public: boolean;
          is_active: boolean;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
          archived_at: string | null;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          service_id: string;
          name: string;
          internal_description?: string | null;
          public_description?: string | null;
          pricing_type: 'FIXED' | 'STARTING_FROM' | 'REQUEST_QUOTATION';
          price?: number | null;
          estimated_duration_days?: number | null;
          revision_cycles?: number;
          is_public?: boolean;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
          archived_at?: string | null;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          service_id?: string;
          name?: string;
          internal_description?: string | null;
          public_description?: string | null;
          pricing_type?: 'FIXED' | 'STARTING_FROM' | 'REQUEST_QUOTATION';
          price?: number | null;
          estimated_duration_days?: number | null;
          revision_cycles?: number;
          is_public?: boolean;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
          archived_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'service_packages_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'service_packages_service_id_fkey';
            columns: ['service_id'];
            isOneToOne: false;
            referencedRelation: 'services';
            referencedColumns: ['id'];
          },
        ];
      };
      service_package_features: {
        Row: {
          id: string;
          service_package_id: string;
          feature: string;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          service_package_id: string;
          feature: string;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          service_package_id?: string;
          feature?: string;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'service_package_features_service_package_id_fkey';
            columns: ['service_package_id'];
            isOneToOne: false;
            referencedRelation: 'service_packages';
            referencedColumns: ['id'];
          },
        ];
      };
      site_visits: {
        Row: { workspace_id: string; day: string; path: string; visitors: number };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      cash_entries: {
        Row: import('./index').CashEntryRead;
        Insert: Pick<import('./index').CashEntryRead, 'workspace_id' | 'direction' | 'entry_date' | 'description' | 'category' | 'amount' | 'project_id' | 'note'>;
        Update: Partial<Pick<import('./index').CashEntryRead, 'entry_date' | 'description' | 'category' | 'amount' | 'project_id' | 'note'>>;
        Relationships: [];
      };
      work_records: {
        Row: import('./index').WorkRecordRead;
        Insert: import('./index').WorkRecordValues & Pick<import('./index').WorkRecordRead, 'workspace_id' | 'kind'>;
        Update: Partial<import('./index').WorkRecordValues>;
        Relationships: [];
      };
      briefs: {
        Row: import('./index').BriefRead;
        Insert: Pick<import('./index').BriefRead, 'workspace_id' | 'title' | 'service'> & Partial<Pick<import('./index').BriefRead, 'status' | 'inbound_request_id' | 'lead_id' | 'client_id' | 'answers' | 'outline'>>;
        Update: Partial<Pick<import('./index').BriefRead, 'title' | 'service' | 'status' | 'lead_id' | 'client_id' | 'answers' | 'outline'>>;
        Relationships: [];
      };
      credit_notes: {
        Row: import('./index').CreditNoteRead;
        Insert: Record<string, never>;
        Update: Record<string, never>;
        Relationships: [];
      };
      e_wallets: {
        Row: import('./index').EWalletRead & { id: string; workspace_id: string; created_at: string; updated_at: string };
        Insert: Record<string, never>;
        Update: Record<string, never>;
        Relationships: [];
      };
      store_products: {
        Row: import('./index').StoreProductRead;
        Insert: Omit<import('./index').StoreProductRead, 'id' | 'is_published' | 'published_at' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<import('./index').StoreProductRead, 'id' | 'workspace_id' | 'published_at' | 'created_at' | 'updated_at'>>;
        Relationships: [];
      };
      testimonials: {
        Row: import('./index').TestimonialRead;
        Insert: Pick<import('./index').TestimonialRead, 'workspace_id' | 'recipient_name'> & Partial<Pick<import('./index').TestimonialRead, 'author_name' | 'author_role' | 'quote' | 'avatar' | 'allowed' | 'portfolio_item_id' | 'project_id'>>;
        Update: Partial<Pick<import('./index').TestimonialRead, 'author_name' | 'author_role' | 'quote' | 'avatar' | 'allowed' | 'is_published' | 'portfolio_item_id'>>;
        Relationships: [];
      };
      work_ratings: {
        Row: import('./index').WorkRatingRead;
        Insert: never;
        Update: never;
        Relationships: [];
      };
      price_list: {
        Row: import('./index').PriceListRead;
        Insert: Omit<import('./index').PriceListRead, 'updated_at'>;
        Update: Partial<Omit<import('./index').PriceListRead, 'updated_at'>>;
        Relationships: [];
      };
      box_items: {
        Row: import('./index').BoxItemRead;
        Insert: Pick<import('./index').BoxItemRead, 'workspace_id' | 'code' | 'kind' | 'title'> & Partial<Omit<import('./index').BoxItemRead, 'id' | 'created_at' | 'updated_at'>>;
        Update: Partial<Omit<import('./index').BoxItemRead, 'id' | 'workspace_id' | 'created_at'>>;
        Relationships: [];
      };
      client_mails: {
        Row: import('./index').ClientMailRead;
        Insert: never;
        Update: never;
        Relationships: [];
      };
      project_receipts: {
        Row: import('./index').ProjectReceiptRead;
        Insert: never;
        Update: never;
        Relationships: [];
      };
      push_devices: {
        Row: import('./index').PushDeviceRead;
        Insert: never;
        Update: never;
        Relationships: [];
      };
      demos: {
        Row: import('./index').DemoRead;
        Insert: never;
        Update: never;
        Relationships: [];
      };
      purchases: {
        Row: import('./index').PurchaseRead;
        Insert: never;
        Update: never;
        Relationships: [];
      };
      box_keys: {
        Row: import('./index').BoxKeyRead;
        Insert: never;
        Update: Partial<Pick<import('./index').BoxKeyRead, 'holder' | 'is_closed'>>;
        Relationships: [];
      };
      invitations: {
        Row: import('./index').InvitationRead;
        Insert: never;
        Update: Pick<import('./index').InvitationRead, 'is_hidden'>;
        Relationships: [];
      };
      work_feedback: {
        Row: import('./index').WorkFeedbackRead;
        Insert: never;
        Update: Pick<import('./index').WorkFeedbackRead, 'status'>;
        Relationships: [];
      };
      portfolio_items: {
        Row: import('./index').PortfolioItemRead;
        Insert: Pick<import('./index').PortfolioItemRead, 'workspace_id' | 'project_id' | 'title' | 'category' | 'summary' | 'live_url' | 'image_path' | 'phone_image_path' | 'story_problem' | 'story_built' | 'story_result' | 'client_allowed' | 'is_free'>;
        Update: Partial<Pick<import('./index').PortfolioItemRead, 'title' | 'category' | 'summary' | 'live_url' | 'image_path' | 'phone_image_path' | 'story_problem' | 'story_built' | 'story_result' | 'client_allowed' | 'is_published' | 'is_featured' | 'is_free'>>;
        Relationships: [];
      };
      projects: {
        Row: import('./index').ProjectRead;
        Insert: never;
        Update: Partial<Pick<import('./index').ProjectRead, 'name' | 'description' | 'start_date' | 'deadline' | 'client_note' | 'inbound_request_id'>>;
        Relationships: [];
      };
      milestones: {
        Row: import('./index').MilestoneRead;
        Insert: Pick<import('./index').MilestoneRead, 'project_id' | 'name' | 'weight' | 'sort_order'>;
        Update: Partial<Pick<import('./index').MilestoneRead, 'name' | 'weight' | 'is_done' | 'sort_order'>>;
        Relationships: [];
      };
      tasks: {
        Row: import('./index').TaskRead;
        Insert: Pick<import('./index').TaskRead, 'project_id' | 'milestone_id' | 'title' | 'priority' | 'due_date'>;
        Update: Partial<Pick<import('./index').TaskRead, 'milestone_id' | 'title' | 'status' | 'priority' | 'due_date' | 'blocker_reason'>>;
        Relationships: [];
      };
      invoices: {
        Row: import('./index').InvoiceRead;
        Insert: never;
        Update: never;
        Relationships: [];
      };
      invoice_items: {
        Row: import('./index').InvoiceItemRead;
        Insert: never;
        Update: never;
        Relationships: [];
      };
      payments: {
        Row: import('./index').PaymentRead;
        Insert: never;
        Update: never;
        Relationships: [];
      };
      payment_allocations: {
        Row: import('./index').PaymentAllocationRead;
        Insert: never;
        Update: never;
        Relationships: [];
      };
      quotations: {
        Row: {
          id: string;
          workspace_id: string;
          client_id: string | null;
          lead_id: string | null;
          quotation_number: string | null;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          client_id?: string | null;
          lead_id?: string | null;
          quotation_number?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          client_id?: string | null;
          lead_id?: string | null;
          quotation_number?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'quotations_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'quotations_client_id_fkey';
            columns: ['client_id'];
            isOneToOne: false;
            referencedRelation: 'clients';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'quotations_lead_id_fkey';
            columns: ['lead_id'];
            isOneToOne: false;
            referencedRelation: 'leads';
            referencedColumns: ['id'];
          },
        ];
      };
      quotation_versions: {
        Row: {
          id: string;
          quotation_id: string;
          version_number: number;
          status:
            | 'DRAFT'
            | 'ISSUED'
            | 'SENT'
            | 'NEGOTIATION'
            | 'ACCEPTED'
            | 'REJECTED'
            | 'EXPIRED'
            | 'CANCELLED'
            | 'SUPERSEDED';
          scope: string | null;
          timeline: string | null;
          payment_terms: string | null;
          revision_terms: string | null;
          valid_until: string | null;
          subtotal: number;
          discount: number;
          tax: number;
          total: number;
          created_at: string;
          created_by: string | null;
        };
        Insert: {
          id?: string;
          quotation_id: string;
          version_number: number;
          status?:
            | 'DRAFT'
            | 'ISSUED'
            | 'SENT'
            | 'NEGOTIATION'
            | 'ACCEPTED'
            | 'REJECTED'
            | 'EXPIRED'
            | 'CANCELLED'
            | 'SUPERSEDED';
          scope?: string | null;
          timeline?: string | null;
          payment_terms?: string | null;
          revision_terms?: string | null;
          valid_until?: string | null;
          subtotal?: number;
          discount?: number;
          tax?: number;
          total?: number;
          created_at?: string;
          created_by?: string | null;
        };
        Update: {
          id?: string;
          quotation_id?: string;
          version_number?: number;
          status?:
            | 'DRAFT'
            | 'ISSUED'
            | 'SENT'
            | 'NEGOTIATION'
            | 'ACCEPTED'
            | 'REJECTED'
            | 'EXPIRED'
            | 'CANCELLED'
            | 'SUPERSEDED';
          scope?: string | null;
          timeline?: string | null;
          payment_terms?: string | null;
          revision_terms?: string | null;
          valid_until?: string | null;
          subtotal?: number;
          discount?: number;
          tax?: number;
          total?: number;
          created_at?: string;
          created_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'quotation_versions_quotation_id_fkey';
            columns: ['quotation_id'];
            isOneToOne: false;
            referencedRelation: 'quotations';
            referencedColumns: ['id'];
          },
        ];
      };
      quotation_items: {
        Row: {
          id: string;
          quotation_version_id: string;
          service_id: string | null;
          service_package_id: string | null;
          description: string;
          quantity: number;
          unit: string;
          unit_price: number;
          discount: number;
          total: number;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          quotation_version_id: string;
          service_id?: string | null;
          service_package_id?: string | null;
          description: string;
          quantity?: number;
          unit?: string;
          unit_price: number;
          discount?: number;
          total?: number;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          quotation_version_id?: string;
          service_id?: string | null;
          service_package_id?: string | null;
          description?: string;
          quantity?: number;
          unit?: string;
          unit_price?: number;
          discount?: number;
          total?: number;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'quotation_items_quotation_version_id_fkey';
            columns: ['quotation_version_id'];
            isOneToOne: false;
            referencedRelation: 'quotation_versions';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'quotation_items_service_id_fkey';
            columns: ['service_id'];
            isOneToOne: false;
            referencedRelation: 'services';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'quotation_items_service_package_id_fkey';
            columns: ['service_package_id'];
            isOneToOne: false;
            referencedRelation: 'service_packages';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      project_overview: {
        Row: import('./index').ProjectOverview;
        Relationships: [];
      };
      invoice_overview: {
        Row: import('./index').InvoiceOverview;
        Relationships: [];
      };
    };
    Functions: {
      create_project: {
        Args: { p_client_id: string; p_quotation_version_id: string | null; p_name: string; p_description: string | null; p_start_date: string | null; p_deadline: string | null; p_milestones: string[] };
        Returns: string;
      };
      ensure_push_keys: { Args: { p_public: string | null; p_private: string | null }; Returns: string | null };
      save_push_device: { Args: { p_endpoint: string; p_p256dh: string; p_auth: string; p_label: string }; Returns: string };
      get_my_push_targets: { Args: Record<string, never>; Returns: unknown };
      get_invoice_sheet: { Args: { p_invoice_id: string }; Returns: unknown };
      get_mail_account: { Args: Record<string, never>; Returns: string | null };
      save_mail_account: { Args: { p_address: string; p_secret: string }; Returns: undefined };
      remove_mail_account: { Args: Record<string, never>; Returns: undefined };
      due_client_mails: { Args: Record<string, never>; Returns: string[] };
      line_up_client_mail: { Args: { p_kind: string; p_ref: string | null }; Returns: { status: 'READY' | 'NO_ACCOUNT' | 'NO_ADDRESS'; id?: string } };
      confirm_purchase: { Args: { p_id: string; p_method: string }; Returns: { status: string } };
      set_demo: { Args: { p_id: string; p_action: string }; Returns: string };
      finish_demo: { Args: { p_id: string; p_model: string | null; p_page: string | null }; Returns: string };
      show_demo: { Args: { p_id: string; p_name: string | null }; Returns: string };
      delete_demo: { Args: { p_id: string }; Returns: string };
      cancel_purchase: { Args: { p_id: string }; Returns: string };
      create_box_key: { Args: { p_holder: string; p_codes: string[]; p_all_templates: boolean; p_price: number }; Returns: string };
      activate_invitation: { Args: { p_id: string; p_price: number }; Returns: string };
      issue_credit_note: { Args: { p_invoice_id: string; p_amount: number; p_reason: string }; Returns: string };
      delete_invoice: { Args: { p_invoice_id: string }; Returns: undefined };
      delete_quotation: { Args: { p_quotation_id: string }; Returns: undefined };
      mark_practice: { Args: { p_kind: 'invoice' | 'quotation'; p_id: string; p_practice: boolean }; Returns: undefined };
      delete_archived_record: { Args: { p_kind: 'clients' | 'leads' | 'inbound_requests'; p_id: string }; Returns: undefined };
      set_e_wallet_shown: { Args: { p_provider: import('./index').EWalletRead['provider']; p_shown: boolean }; Returns: undefined };
      save_e_wallet: { Args: { p_provider: import('./index').EWalletRead['provider']; p_number: string; p_holder: string; p_active: boolean }; Returns: undefined };
      set_owner_mfa_required: { Args: { p_required: boolean }; Returns: boolean };
      set_project_status: { Args: { p_project_id: string; p_status: string; p_note: string | null }; Returns: undefined };
      save_invoice_draft: {
        Args: { p_invoice_id: string | null; p_client_id: string | null; p_due_date: string | null; p_notes: string | null; p_items: Json };
        Returns: string;
      };
      create_invoice_from_quotation: {
        Args: { p_version_id: string; p_percent: number | null; p_due_date: string | null };
        Returns: string;
      };
      issue_invoice: { Args: { p_invoice_id: string }; Returns: string };
      void_invoice: { Args: { p_invoice_id: string; p_reason: string }; Returns: undefined };
      record_invoice_payment: {
        Args: { p_request_id: string; p_invoice_id: string; p_amount: number; p_method: string; p_paid_on: string; p_reference: string | null };
        Returns: string;
      };
      reverse_payment: { Args: { p_payment_id: string; p_reason: string }; Returns: undefined };
      get_owner_auth_context: {
        Args: Record<string, never>;
        Returns: Json;
      };
      convert_inbound_to_lead: {
        Args: {
          p_inbound_request_id: string;
          p_title: string;
          p_client_id?: string | null;
          p_estimated_value?: number | null;
          p_follow_up_date?: string | null;
          p_notes?: string | null;
        };
        Returns: Json;
      };
      create_quotation_draft: {
        Args: {
          p_client_id?: string | null;
          p_lead_id?: string | null;
        };
        Returns: Json;
      };
      create_quotation_version: {
        Args: {
          p_quotation_id: string;
          p_source_version_id?: string | null;
        };
        Returns: Json;
      };
      issue_quotation_version: {
        Args: {
          p_version_id: string;
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

export type Tables<
  PublicTableNameOrOptions extends
    | keyof (Database['public']['Tables'] & Database['public']['Views'])
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof (Database[PublicTableNameOrOptions['schema']]['Tables'] &
        Database[PublicTableNameOrOptions['schema']]['Views'])
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? (Database[PublicTableNameOrOptions['schema']]['Tables'] &
      Database[PublicTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : PublicTableNameOrOptions extends keyof (Database['public']['Tables'] &
        Database['public']['Views'])
    ? (Database['public']['Tables'] &
        Database['public']['Views'])[PublicTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  PublicTableNameOrOptions extends
    | keyof Database['public']['Tables']
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions['schema']]['Tables']
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : PublicTableNameOrOptions extends keyof Database['public']['Tables']
    ? Database['public']['Tables'][PublicTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  PublicTableNameOrOptions extends
    | keyof Database['public']['Tables']
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions['schema']]['Tables']
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : PublicTableNameOrOptions extends keyof Database['public']['Tables']
    ? Database['public']['Tables'][PublicTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;
