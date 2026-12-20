-- Papertrail schema (reconstructed from the working project; run in Supabase SQL editor)

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  email text,
  created_at timestamptz default now()
);

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Untitled document',
  content jsonb not null default '{"type": "doc", "content": [{"type": "paragraph"}]}'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.document_shares (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  permission text not null check (permission in ('viewer','editor')),
  created_at timestamptz default now()
);
create unique index if not exists document_shares_doc_user_key
  on public.document_shares (document_id, user_id);

-- Create a profile row on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, new.email, split_part(new.email, '@', 1))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Access helpers
create or replace function public.is_document_owner(doc_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.documents where id = doc_id and owner_id = (select auth.uid()));
$$;

create or replace function public.has_document_access(doc_id uuid, required_permission text default 'viewer')
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_document_owner(doc_id)
    or exists (
      select 1 from public.document_shares
      where document_id = doc_id and user_id = (select auth.uid())
        and (required_permission = 'viewer' or permission = 'editor')
    );
$$;

create or replace function public.get_document_role(p_document_id uuid)
returns text language sql stable security definer set search_path = public as $$
  select case
    when exists (select 1 from documents where id = p_document_id and owner_id = auth.uid()) then 'owner'
    when has_document_access(p_document_id, 'editor') then 'editor'
    when has_document_access(p_document_id, 'viewer') then 'viewer'
    else null end;
$$;

-- Sharing RPCs
create or replace function public.share_document(p_document_id uuid, p_email text, p_permission text)
returns void language plpgsql security definer set search_path = '' as $$
declare target uuid;
begin
  if auth.uid() is null then raise exception 'Unauthorized'; end if;
  if not public.is_document_owner(p_document_id) then raise exception 'Only the owner can share this document.'; end if;
  if p_permission not in ('viewer','editor') then raise exception 'Invalid permission.'; end if;
  select id into target from public.profiles where lower(email) = lower(trim(p_email));
  if target is null then raise exception 'No user found with that email.'; end if;
  if target = auth.uid() then raise exception 'You already own this document.'; end if;
  insert into public.document_shares (document_id, user_id, permission)
  values (p_document_id, target, p_permission)
  on conflict (document_id, user_id) do update set permission = excluded.permission;
end $$;

create or replace function public.list_document_shares(p_document_id uuid)
returns table (user_id uuid, email text, display_name text, permission text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_document_owner(p_document_id) then raise exception 'Only the owner can view sharing.'; end if;
  return query
    select s.user_id, p.email, p.display_name, s.permission
    from public.document_shares s join public.profiles p on p.id = s.user_id
    where s.document_id = p_document_id order by s.created_at;
end $$;

create or replace function public.unshare_document(p_document_id uuid, p_user_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_document_owner(p_document_id) then raise exception 'Only the owner can change sharing.'; end if;
  delete from public.document_shares where document_id = p_document_id and user_id = p_user_id;
end $$;

-- RLS
alter table public.documents enable row level security;
alter table public.document_shares enable row level security;
alter table public.profiles enable row level security;

create policy "documents_insert_own" on public.documents for insert to authenticated
  with check (auth.uid() = owner_id);
create policy "documents_select_own_or_shared" on public.documents for select to authenticated
  using (owner_id = (select auth.uid()) or public.has_document_access(id, 'viewer'::text));
create policy "documents_update_owner_or_editor" on public.documents for update to authenticated
  using (public.has_document_access(id, 'editor'::text))
  with check (public.has_document_access(id, 'editor'::text));
create policy "documents_delete_owner" on public.documents for delete to authenticated
  using (public.is_document_owner(id));

create policy "shares_select_own" on public.document_shares for select to authenticated
  using (user_id = (select auth.uid()));
create policy "profiles_select_own" on public.profiles for select to authenticated
  using (id = (select auth.uid()));

grant select, insert, update, delete on public.documents to authenticated;
grant select on public.document_shares to authenticated;
grant select on public.profiles to authenticated;
revoke all on function public.share_document(uuid,text,text) from public, anon;
revoke all on function public.list_document_shares(uuid) from public, anon;
revoke all on function public.unshare_document(uuid,uuid) from public, anon;
grant execute on function public.share_document(uuid,text,text) to authenticated;
grant execute on function public.list_document_shares(uuid) to authenticated;
grant execute on function public.unshare_document(uuid,uuid) to authenticated;
grant execute on function public.get_document_role(uuid) to authenticated;
grant execute on function public.has_document_access(uuid,text) to authenticated;
grant execute on function public.is_document_owner(uuid) to authenticated;
