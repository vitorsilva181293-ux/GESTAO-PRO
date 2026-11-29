-- Migração única para uma instalação pessoal que já executou o schema antigo,
-- no qual as tabelas permitiam acesso público. Crie primeiro a conta pelo app,
-- substitua o e-mail abaixo e rode no SQL Editor do Supabase.
-- A migração atribui os registros existentes à conta indicada.

do $migration$
declare
  email_proprietario text := 'SUBSTITUA_PELO_EMAIL_DA_CONTA';
  id_proprietario uuid;
begin
  select id into id_proprietario from auth.users where lower(email) = lower(email_proprietario) limit 1;
  if id_proprietario is null then
    raise exception 'Conta não encontrada em auth.users. Crie/confirme a conta e substitua o e-mail neste arquivo.';
  end if;

  alter table public.gestao add column if not exists user_id uuid references auth.users(id) on delete cascade;
  alter table public.registros add column if not exists user_id uuid references auth.users(id) on delete cascade;
  alter table public.operacoes add column if not exists user_id uuid references auth.users(id) on delete cascade;

  -- Esta migração é apenas para o banco pessoal antigo, sem usuários proprietários.
  update public.gestao set user_id = id_proprietario where user_id is null;
  update public.registros set user_id = id_proprietario where user_id is null;
  update public.operacoes set user_id = id_proprietario where user_id is null;

  alter table public.gestao alter column user_id set not null;
  alter table public.registros alter column user_id set not null;
  alter table public.operacoes alter column user_id set not null;

  alter table public.gestao drop constraint if exists gestao_pkey;
  alter table public.registros drop constraint if exists registros_pkey;
  alter table public.operacoes drop constraint if exists operacoes_pkey;
  alter table public.gestao add constraint gestao_pkey primary key (user_id, id);
  alter table public.registros add constraint registros_pkey primary key (user_id, id);
  alter table public.operacoes add constraint operacoes_pkey primary key (user_id, id);
end
$migration$;

create index if not exists registros_user_data_idx on public.registros (user_id, data);
create index if not exists operacoes_user_data_idx on public.operacoes (user_id, data desc);

alter table public.gestao enable row level security;
alter table public.registros enable row level security;
alter table public.operacoes enable row level security;
revoke all on public.gestao, public.registros, public.operacoes from anon, public;
grant select, insert, update, delete on public.gestao, public.registros, public.operacoes to authenticated;

drop policy if exists "gestao_all" on public.gestao;
drop policy if exists "registros_all" on public.registros;
drop policy if exists "operacoes_all" on public.operacoes;
drop policy if exists "gestao_select_own" on public.gestao;
drop policy if exists "gestao_insert_own" on public.gestao;
drop policy if exists "gestao_update_own" on public.gestao;
drop policy if exists "gestao_delete_own" on public.gestao;
drop policy if exists "registros_select_own" on public.registros;
drop policy if exists "registros_insert_own" on public.registros;
drop policy if exists "registros_update_own" on public.registros;
drop policy if exists "registros_delete_own" on public.registros;
drop policy if exists "operacoes_select_own" on public.operacoes;
drop policy if exists "operacoes_insert_own" on public.operacoes;
drop policy if exists "operacoes_update_own" on public.operacoes;
drop policy if exists "operacoes_delete_own" on public.operacoes;

create policy "gestao_select_own" on public.gestao for select to authenticated using (auth.uid() = user_id);
create policy "gestao_insert_own" on public.gestao for insert to authenticated with check (auth.uid() = user_id);
create policy "gestao_update_own" on public.gestao for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "gestao_delete_own" on public.gestao for delete to authenticated using (auth.uid() = user_id);
create policy "registros_select_own" on public.registros for select to authenticated using (auth.uid() = user_id);
create policy "registros_insert_own" on public.registros for insert to authenticated with check (auth.uid() = user_id);
create policy "registros_update_own" on public.registros for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "registros_delete_own" on public.registros for delete to authenticated using (auth.uid() = user_id);
create policy "operacoes_select_own" on public.operacoes for select to authenticated using (auth.uid() = user_id);
create policy "operacoes_insert_own" on public.operacoes for insert to authenticated with check (auth.uid() = user_id);
create policy "operacoes_update_own" on public.operacoes for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "operacoes_delete_own" on public.operacoes for delete to authenticated using (auth.uid() = user_id);
