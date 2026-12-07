// src/lib/supabase/types.ts
// Typed interfaces for GOVENICS Supabase PostgreSQL tables

export interface ProvenanceFields {
  source_system?: string;
  source_spreadsheet?: string | null;
  source_worksheet?: string | null;
  source_row_number?: number | null;
  source_record_id?: string | null;
  migration_batch_id?: string | null;
  source_timestamp?: string | null;
  raw_payload?: Record<string, unknown>;
}

export interface LeadRecord extends ProvenanceFields {
  id?: string;
  lead_number?: string | null;
  full_name: string;
  email: string;
  phone?: string | null;
  company?: string | null;
  designation?: string | null;
  industry?: string | null;
  company_size?: string | null;
  requirement?: string | null;
  advisory_scope?: string | null;
  preferred_date?: string | null;
  lead_source?: string | null;
  source_page?: string | null;
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
  utm_term?: string | null;
  utm_content?: string | null;
  status?: string;
  ip_location?: string | null;
  ip_address?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface ConsultationRequestRecord extends ProvenanceFields {
  id?: string;
  lead_number?: string | null;
  full_name: string;
  email: string;
  phone?: string | null;
  company?: string | null;
  industry?: string | null;
  company_size?: string | null;
  offerings?: string | null;
  functional_areas?: string | null;
  audit_scope?: string | null;
  timeline?: string | null;
  message?: string | null;
  lead_source?: string | null;
  status?: string;
  ip_location?: string | null;
  ip_address?: string | null;
  created_at?: string;
}

export interface StrategySessionRecord extends ProvenanceFields {
  id?: string;
  lead_number?: string | null;
  booking_reference: string;
  full_name: string;
  business_email: string;
  company?: string | null;
  job_title?: string | null;
  phone?: string | null;
  industry?: string | null;
  area_of_interest?: string | null;
  business_objective?: string | null;
  preferred_date?: string | null;
  time_slot?: string | null;
  time_zone?: string | null;
  duration_minutes?: number | null;
  meeting_format?: string | null;
  video_call_link?: string | null;
  booking_status?: string;
  created_at?: string;
}

export interface TrafficAnalyticsRecord extends ProvenanceFields {
  id?: string;
  session_id?: string | null;
  visitor_id?: string | null;
  page_path?: string | null;
  page_title?: string | null;
  referrer?: string | null;
  traffic_source?: string | null;
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
  organization?: string | null;
  ip_location?: string | null;
  ip_address?: string | null;
  variant?: string | null;
  created_at?: string;
}

export interface BehavioralMetricRecord extends ProvenanceFields {
  id?: string;
  session_id?: string | null;
  visitor_id?: string | null;
  page_url?: string | null;
  page_path?: string | null;
  category?: string | null;
  action?: string | null;
  metric_name?: string | null;
  metric_value?: string | null;
  element_info?: string | null;
  scroll_depth?: number | null;
  time_on_page?: number | null;
  engagement_score?: number | null;
  metadata?: Record<string, unknown>;
  ip_location?: string | null;
  ip_address?: string | null;
  created_at?: string;
}

