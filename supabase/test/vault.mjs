/** A stand-in for Supabase Vault, which the small test database does not have. It keeps the same names and arguments; the "encryption" here only shows that nothing reads the raw column. */
export const VAULT = `
  create schema vault;
  create table vault.secrets(id uuid primary key default gen_random_uuid(), name text unique, description text not null default '', secret text not null);
  create view vault.decrypted_secrets as select id, name, description, secret, convert_from(decode(secret, 'base64'), 'utf8') as decrypted_secret from vault.secrets;
  create function vault.create_secret(new_secret text, new_name text default null, new_description text default '', new_key_id uuid default null) returns uuid language sql as $$
    insert into vault.secrets(secret, name, description) values (encode(convert_to(new_secret, 'utf8'), 'base64'), new_name, new_description) returning id; $$;
  create function vault.update_secret(secret_id uuid, new_secret text default null, new_name text default null, new_description text default null, new_key_id uuid default null) returns void language sql as $$
    update vault.secrets set secret = coalesce(encode(convert_to(new_secret, 'utf8'), 'base64'), secret), name = coalesce(new_name, name) where id = secret_id; $$;
`;
