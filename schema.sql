-- Gestão PRO — schema seguro com isolamento por usuário.
-- Rode em um projeto Supabase novo. A aplicação exige sessão autenticada.

create table if not exists public.gestao (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null default 'principal',
  nome text not null default 'Minha Gestão',
  saldo_inicial numeric not null default 0,
  meta_percentual numeric not null default 20,
  stop_percentual numeric not null default 10,
  data_inicial date not null default current_date,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  primary key (user_id, id)
);

create table if not exists public.registros (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  data date not null,
  -- Único campo persistido do fluxo "saldo final"; a banca é derivada no app.
  resultado_real numeric not null default 0,
  observacao text,
  created_at timestamptz default now(),
  primary key (user_id, id)
);

create table if not exists public.operacoes (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  data date not null,
  descricao text not null default '',
  valor numeric not null default 0,
  tipo text not null default 'operacao' check (tipo in ('operacao', 'saque')),
  created_at timestamptz default now(),
  primary key (user_id, id)
);

create index if not exists registros_user_data_idx on public.registros (user_id, data);
create index if not exists operacoes_user_data_idx on public.operacoes (user_id, data desc);

alter table public.gestao enable row level security;
alter table public.registros enable row level security;
alter table public.operacoes enable row level security;
revoke all on public.gestao, public.registros, public.operacoes from anon, public;
grant select, insert, update, delete on public.gestao, public.registros, public.operacoes to authenticated;

-- Políticas somente para sessões autenticadas e sempre limitadas ao próprio usuário.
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
