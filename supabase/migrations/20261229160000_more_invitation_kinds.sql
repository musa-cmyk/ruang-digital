-- RUANG DIGITAL — Graduations, thanksgivings and religious gatherings also have designs now.
alter table public.invitations drop constraint invitations_kind_check;
alter table public.invitations add constraint invitations_kind_check check (kind in ('NIKAH', 'ULTAH', 'AQIQAH', 'KHITAN', 'WISUDA', 'SYUKUR', 'KAJIAN', 'UMUM'));
