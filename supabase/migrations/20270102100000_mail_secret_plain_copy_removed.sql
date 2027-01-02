-- RUANG DIGITAL — The plain copy of the Gmail app password is removed (OWNER, 2 January 2027)
-- Only after a letter was sent with the password from the vault.
do $$
declare a record;
begin
  for a in select secret_id from private.mail_accounts loop
    if not exists (select 1 from vault.secrets s where s.id = a.secret_id) then raise exception 'A mailbox has no password in the vault yet.'; end if;
  end loop;
end;
$$;
alter table private.mail_accounts drop column secret, alter column secret_id set not null;
-- Dropping a column leaves the old values in the file on disk. This writes the table anew without them.
cluster private.mail_accounts using mail_accounts_pkey;
