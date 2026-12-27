export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.2";
  };
  public: {
    Tables: {
      audit_logs: {
        Row: {
          action: string;
          actor_id: string;
          actor_name: string;
          actor_role: string;
          created_at: string;
          id: string;
          metadata: string;
          target_id: string;
          target_label: string;
          target_table: string;
        };
        Insert: {
          action: string;
          actor_id: string;
          actor_name: string;
          actor_role: string;
          created_at?: string;
          id: string;
          metadata?: string;
          target_id: string;
          target_label: string;
          target_table: string;
        };
        Update: {
          action?: string;
          actor_id?: string;
          actor_name?: string;
          actor_role?: string;
          created_at?: string;
          id?: string;
          metadata?: string;
          target_id?: string;
          target_label?: string;
          target_table?: string;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          accent_color: string;
          created_at: string;
          description: string;
          id: string;
          name: string;
          short_name: string;
          slug: string;
          sort_order: number;
        };
        Insert: {
          accent_color?: string;
          created_at?: string;
          description?: string;
          id: string;
          name: string;
          short_name: string;
          slug: string;
          sort_order?: number;
        };
        Update: {
          accent_color?: string;
          created_at?: string;
          description?: string;
          id?: string;
          name?: string;
          short_name?: string;
          slug?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      contact_messages: {
        Row: {
          channel: string;
          created_at: string;
          id: string;
          message: string;
          sender_email: string;
          sender_name: string;
          status: string;
        };
        Insert: {
          channel: string;
          created_at?: string;
          id: string;
          message: string;
          sender_email: string;
          sender_name: string;
          status?: string;
        };
        Update: {
          channel?: string;
          created_at?: string;
          id?: string;
          message?: string;
          sender_email?: string;
          sender_name?: string;
          status?: string;
        };
        Relationships: [];
      };
      disputes: {
        Row: {
          claim_type: string;
          created_at: string;
          details: string;
          entity_name: string | null;
          id: string;
          incident_id: string;
          incident_title: string;
          proof_file_name: string | null;
          proof_storage_path: string | null;
          public_response: string | null;
          requester_capacity: string;
          requester_email: string;
          requester_name: string;
          resolved_at: string | null;
          resolved_by: string | null;
          resolved_by_name: string | null;
          status: string;
          tracking_code: string;
        };
        Insert: {
          claim_type: string;
          created_at?: string;
          details: string;
          entity_name?: string | null;
          id: string;
          incident_id: string;
          incident_title: string;
          proof_file_name?: string | null;
          proof_storage_path?: string | null;
          public_response?: string | null;
          requester_capacity: string;
          requester_email: string;
          requester_name: string;
          resolved_at?: string | null;
          resolved_by?: string | null;
          resolved_by_name?: string | null;
          status?: string;
          tracking_code: string;
        };
        Update: {
          claim_type?: string;
          created_at?: string;
          details?: string;
          entity_name?: string | null;
          id?: string;
          incident_id?: string;
          incident_title?: string;
          proof_file_name?: string | null;
          proof_storage_path?: string | null;
          public_response?: string | null;
          requester_capacity?: string;
          requester_email?: string;
          requester_name?: string;
          resolved_at?: string | null;
          resolved_by?: string | null;
          resolved_by_name?: string | null;
          status?: string;
          tracking_code?: string;
        };
        Relationships: [
          {
            foreignKeyName: "disputes_incident_id_fkey";
            columns: ["incident_id"];
            isOneToOne: false;
            referencedRelation: "incidents";
            referencedColumns: ["id"];
          },
        ];
      };
      entities: {
        Row: {
          aliases: string[];
          cac_number: string | null;
          cac_prefix: string | null;
          city: string | null;
          created_at: string;
          entity_type: string;
          id: string;
          import_batch_id: string | null;
          industry: string;
          license_number: string | null;
          logo_url: string | null;
          name: string;
          photo_source: string | null;
          photo_url: string | null;
          photo_verified: boolean;
          primary_state: string;
          professional_body: string | null;
          public_photo_source: string | null;
          public_photo_url: string | null;
          slug: string;
          summary: string;
          updated_at: string;
        };
        Insert: {
          aliases?: string[];
          cac_number?: string | null;
          cac_prefix?: string | null;
          city?: string | null;
          created_at?: string;
          entity_type: string;
          id: string;
          import_batch_id?: string | null;
          industry?: string;
          license_number?: string | null;
          logo_url?: string | null;
          name: string;
          photo_source?: string | null;
          photo_url?: string | null;
          photo_verified?: boolean;
          primary_state: string;
          professional_body?: string | null;
          slug: string;
          summary?: string;
          updated_at?: string;
        };
        Update: {
          aliases?: string[];
          cac_number?: string | null;
          cac_prefix?: string | null;
          city?: string | null;
          created_at?: string;
          entity_type?: string;
          id?: string;
          import_batch_id?: string | null;
          industry?: string;
          license_number?: string | null;
          logo_url?: string | null;
          name?: string;
          photo_source?: string | null;
          photo_url?: string | null;
          photo_verified?: boolean;
          primary_state?: string;
          professional_body?: string | null;
          slug?: string;
          summary?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "entities_import_batch_id_fkey";
            columns: ["import_batch_id"];
            isOneToOne: false;
            referencedRelation: "import_batches";
            referencedColumns: ["id"];
          },
        ];
      };
      import_batches: {
        Row: {
          batch_code: string;
          created_at: string;
          created_entity_ids: string[];
          file_name: string;
          id: string;
          imported_by: string | null;
          imported_by_name: string;
          imported_by_role: string;
          imported_count: number;
          imported_incident_ids: string[];
          matched_entity_count: number;
          rolled_back: boolean;
          rolled_back_at: string | null;
          skipped_count: number;
          target_status: string;
          total_rows: number;
        };
        Insert: {
          batch_code: string;
          created_at?: string;
          created_entity_ids?: string[];
          file_name: string;
          id: string;
          imported_by?: string | null;
          imported_by_name: string;
          imported_by_role: string;
          imported_count?: number;
          imported_incident_ids?: string[];
          matched_entity_count?: number;
          rolled_back?: boolean;
          rolled_back_at?: string | null;
          skipped_count?: number;
          target_status: string;
          total_rows?: number;
        };
        Update: {
          batch_code?: string;
          created_at?: string;
          created_entity_ids?: string[];
          file_name?: string;
          id?: string;
          imported_by?: string | null;
          imported_by_name?: string;
          imported_by_role?: string;
          imported_count?: number;
          imported_incident_ids?: string[];
          matched_entity_count?: number;
          rolled_back?: boolean;
          rolled_back_at?: string | null;
          skipped_count?: number;
          target_status?: string;
          total_rows?: number;
        };
        Relationships: [];
      };
      incident_entities: {
        Row: {
          entity_id: string;
          incident_id: string;
          role: string;
        };
        Insert: {
          entity_id: string;
          incident_id: string;
          role?: string;
        };
        Update: {
          entity_id?: string;
          incident_id?: string;
          role?: string;
        };
        Relationships: [
          {
            foreignKeyName: "incident_entities_entity_id_fkey";
            columns: ["entity_id"];
            isOneToOne: false;
            referencedRelation: "entities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "incident_entities_incident_id_fkey";
            columns: ["incident_id"];
            isOneToOne: false;
            referencedRelation: "incidents";
            referencedColumns: ["id"];
          },
        ];
      };
      incidents: {
        Row: {
          approved_by: string | null;
          category_id: string;
          checklist_completed: Json | null;
          dossier_code: string;
          entities: Json;
          evidence: Json;
          featured: boolean;
          id: string;
          import_batch_id: string | null;
          incident_date: string;
          judicial_metadata: Json | null;
          moderator_notes: string | null;
          official_response: Json | null;
          published_at: string | null;
          reference_count: number;
          slug: string;
          state: string;
          status: string;
          submitted_by: string | null;
          submitted_by_label: string;
          summary: string;
          tags: string[];
          timeline: Json;
          title: string;
          updated_at: string;
          verification_tier: string;
        };
        Insert: {
          approved_by?: string | null;
          category_id: string;
          checklist_completed?: Json | null;
          dossier_code: string;
          entities?: Json;
          evidence?: Json;
          featured?: boolean;
          id: string;
          import_batch_id?: string | null;
          incident_date: string;
          judicial_metadata?: Json | null;
          moderator_notes?: string | null;
          official_response?: Json | null;
          published_at?: string | null;
          reference_count?: number;
          slug: string;
          state: string;
          status?: string;
          submitted_by?: string | null;
          submitted_by_label?: string;
          summary: string;
          tags?: string[];
          timeline?: Json;
          title: string;
          updated_at?: string;
          verification_tier?: string;
        };
        Update: {
          approved_by?: string | null;
          category_id?: string;
          checklist_completed?: Json | null;
          dossier_code?: string;
          entities?: Json;
          evidence?: Json;
          featured?: boolean;
          id?: string;
          import_batch_id?: string | null;
          incident_date?: string;
          judicial_metadata?: Json | null;
          moderator_notes?: string | null;
          official_response?: Json | null;
          published_at?: string | null;
          reference_count?: number;
          slug?: string;
          state?: string;
          status?: string;
          submitted_by?: string | null;
          submitted_by_label?: string;
          summary?: string;
          tags?: string[];
          timeline?: Json;
          title?: string;
          updated_at?: string;
          verification_tier?: string;
        };
        Relationships: [
          {
            foreignKeyName: "incidents_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "incidents_import_batch_id_fkey";
            columns: ["import_batch_id"];
            isOneToOne: false;
            referencedRelation: "import_batches";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          email: string;
          email_verified: boolean;
          full_name: string;
          id: string;
          is_suspended: boolean;
          last_active_at: string;
          location: string | null;
          organization_or_beat: string | null;
          role: string;
          two_factor_enabled: boolean;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          email: string;
          email_verified?: boolean;
          full_name: string;
          id: string;
          is_suspended?: boolean;
          last_active_at?: string;
          location?: string | null;
          organization_or_beat?: string | null;
          role?: string;
          two_factor_enabled?: boolean;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          email?: string;
          email_verified?: boolean;
          full_name?: string;
          id?: string;
          is_suspended?: boolean;
          last_active_at?: string;
          location?: string | null;
          organization_or_beat?: string | null;
          role?: string;
          two_factor_enabled?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      site_settings: {
        Row: {
          dispute_sla_days: number;
          featured_incident_ids: string[];
          id: number;
          maintenance_banner: string;
          max_evidence_files_per_submission: number;
          max_file_size_mb: number;
          max_pending_per_contributor: number;
          ndpa_redaction_strict_mode: boolean;
          require_2fa_for_staff: boolean;
          updated_at: string;
        };
        Insert: {
          dispute_sla_days?: number;
          featured_incident_ids?: string[];
          id?: number;
          maintenance_banner?: string;
          max_evidence_files_per_submission?: number;
          max_file_size_mb?: number;
          max_pending_per_contributor?: number;
          ndpa_redaction_strict_mode?: boolean;
          require_2fa_for_staff?: boolean;
          updated_at?: string;
        };
        Update: {
          dispute_sla_days?: number;
          featured_incident_ids?: string[];
          id?: number;
          maintenance_banner?: string;
          max_evidence_files_per_submission?: number;
          max_file_size_mb?: number;
          max_pending_per_contributor?: number;
          ndpa_redaction_strict_mode?: boolean;
          require_2fa_for_staff?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
