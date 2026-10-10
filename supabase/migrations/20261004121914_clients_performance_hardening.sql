-- RUANG DIGITAL — MIGRATION: 20261004104637_clients_performance_hardening.sql
-- Description: Covering indexes for foreign keys on public.clients to satisfy Performance Advisor
-- Requirements: Unindexed foreign keys optimization for clients_created_by_fkey and clients_updated_by_fkey

create index if not exists idx_clients_created_by
  on public.clients (created_by);

create index if not exists idx_clients_updated_by
  on public.clients (updated_by);
