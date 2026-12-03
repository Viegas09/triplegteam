-- =========================================================
-- App TripleG Team: banco de dados no Supabase
-- Como usar: no painel do Supabase, abra "SQL Editor", cole este
-- arquivo inteiro e clique em "Run". Pode rodar de novo sem problema.
-- =========================================================

-- 1. Perfis: um por pessoa que cria conta no app
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text,
  nome        text not null default '',
  telefone    text,
  academia    text not null default 'itapecerica' check (academia in ('itapecerica', 'juquitiba', 'embu')),
  papel       text not null default 'aluno' check (papel in ('aluno', 'professor', 'admin')),
  status      text not null default 'pendente' check (status in ('pendente', 'ativo', 'inativo')),
  faixa       text not null default 'branca',
  grau        int  not null default 0 check (grau between 0 and 6),
  grau_desde  date,
  created_at  timestamptz not null default now()
);

-- 2. Presenças: cada check-in (ou presença marcada pelo professor)
create table if not exists public.presencas (
  id          bigint generated always as identity primary key,
  aluno_id    uuid not null,
  academia    text not null,
  turma       text not null,
  hora        text not null,
  data        date not null default (now() at time zone 'America/Sao_Paulo')::date,
  marcado_por uuid,
  created_at  timestamptz not null default now(),
  constraint presencas_aluno_id_fkey foreign key (aluno_id) references public.profiles (id) on delete cascade,
  constraint presenca_unica unique (aluno_id, data, turma, hora)
);
create index if not exists presencas_aula on public.presencas (academia, data, turma, hora);
create index if not exists presencas_aluno on public.presencas (aluno_id, data desc);

-- 3. Quem é professor ou administrador ativo
create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and papel in ('professor', 'admin') and status = 'ativo');
$$;
create or replace function public.is_ativo() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and status = 'ativo');
$$;
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and papel = 'admin' and status = 'ativo');
$$;

-- 4. Toda conta nova vira um perfil "pendente" (o professor libera no app)
create or replace function public.novo_usuario() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, nome, telefone, academia, faixa, grau)
  values (
    new.id, new.email,
    coalesce(new.raw_user_meta_data ->> 'nome', ''),
    new.raw_user_meta_data ->> 'telefone',
    coalesce(nullif(new.raw_user_meta_data ->> 'academia', ''), 'itapecerica'),
    coalesce(nullif(new.raw_user_meta_data ->> 'faixa', ''), 'branca'),
    least(greatest(coalesce((new.raw_user_meta_data ->> 'grau')::int, 0), 0), 6)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario after insert on auth.users for each row execute function public.novo_usuario();

-- 5. Segurança: cada um só vê o que pode
alter table public.profiles enable row level security;
alter table public.presencas enable row level security;

drop policy if exists "ver perfil" on public.profiles;
create policy "ver perfil" on public.profiles for select using (id = auth.uid() or public.is_staff());

-- o aluno só muda o próprio nome e telefone; faixa, grau, papel e status só pelo professor
revoke update on public.profiles from authenticated;
grant update (nome, telefone) on public.profiles to authenticated;
drop policy if exists "editar meus dados" on public.profiles;
create policy "editar meus dados" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "ver presencas" on public.presencas;
create policy "ver presencas" on public.presencas for select using (aluno_id = auth.uid() or public.is_staff());
drop policy if exists "marcar presenca" on public.presencas;
create policy "marcar presenca" on public.presencas for insert
  with check ((aluno_id = auth.uid() and marcado_por is null and public.is_ativo()) or public.is_staff());
drop policy if exists "tirar presenca" on public.presencas;
create policy "tirar presenca" on public.presencas for delete using (public.is_staff());

-- 6. Ações do professor
create or replace function public.definir_status(aluno uuid, novo_status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'Só professores podem fazer isso.'; end if;
  if novo_status not in ('pendente', 'ativo', 'inativo') then raise exception 'Status inválido.'; end if;
  update profiles set status = novo_status,
    grau_desde = case when novo_status = 'ativo' and grau_desde is null then (now() at time zone 'America/Sao_Paulo')::date else grau_desde end
  where id = aluno;
end;
$$;

create or replace function public.graduar_aluno(aluno uuid, nova_faixa text, novo_grau int) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'Só professores podem graduar.'; end if;
  if nova_faixa not in ('branca','cinza','amarela','laranja','verde','azul','roxa','marrom','preta') then raise exception 'Faixa inválida.'; end if;
  update profiles set faixa = nova_faixa, grau = least(greatest(novo_grau, 0), 6),
    grau_desde = (now() at time zone 'America/Sao_Paulo')::date
  where id = aluno;
end;
$$;

create or replace function public.definir_papel(pessoa uuid, novo_papel text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Só o administrador pode mudar quem é professor.'; end if;
  if novo_papel not in ('aluno', 'professor', 'admin') then raise exception 'Papel inválido.'; end if;
  update profiles set papel = novo_papel where id = pessoa;
end;
$$;

grant execute on function public.definir_status(uuid, text), public.graduar_aluno(uuid, text, int), public.definir_papel(uuid, text) to authenticated;

-- =========================================================
-- 8. METAS, RANKING, AGENDA, MENSALIDADES E AVISOS
-- =========================================================

-- meta própria de um aluno (aulas desde o último grau); vazia = vale a meta padrão
alter table public.profiles add column if not exists meta_aulas int check (meta_aulas is null or meta_aulas > 0);

-- configurações da academia: "metas" (padrão por faixa-grau) e "mensalidade" (valor e dia)
create table if not exists public.config (
  chave text primary key,
  valor jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.config enable row level security;
drop policy if exists "ver config" on public.config;
create policy "ver config" on public.config for select using (public.is_ativo());
drop policy if exists "mudar config" on public.config;
create policy "mudar config" on public.config for all using (public.is_staff()) with check (public.is_staff());

create or replace function public.definir_meta(aluno uuid, aulas int) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'Só professores podem definir metas.'; end if;
  update profiles set meta_aulas = case when aulas is null or aulas <= 0 then null else aulas end where id = aluno;
end;
$$;

-- ranking de check-ins: devolve só nome, faixa, academia e total (nada de dados pessoais)
create or replace function public.ranking(desde date, unidade text default null)
returns table (aluno_id uuid, nome text, faixa text, grau int, academia text, total bigint)
language sql stable security definer set search_path = public as $$
  select p.id, p.nome, p.faixa, p.grau, p.academia, count(*)::bigint
  from presencas pr join profiles p on p.id = pr.aluno_id
  where public.is_ativo() and pr.data >= desde and p.status = 'ativo' and p.papel = 'aluno'
    and (unidade is null or pr.academia = unidade)
  group by p.id, p.nome, p.faixa, p.grau, p.academia
  order by count(*) desc, p.nome
  limit 100;
$$;

-- agendamento de aulas
create table if not exists public.agendamentos (
  id         bigint generated always as identity primary key,
  aluno_id   uuid not null,
  academia   text not null,
  turma      text not null,
  hora       text not null,
  data       date not null,
  created_at timestamptz not null default now(),
  constraint agendamentos_aluno_id_fkey foreign key (aluno_id) references public.profiles (id) on delete cascade,
  constraint agendamento_unico unique (aluno_id, data, turma, hora, academia)
);
create index if not exists agendamentos_aula on public.agendamentos (academia, data, turma, hora);
alter table public.agendamentos enable row level security;
drop policy if exists "ver agendamentos" on public.agendamentos;
create policy "ver agendamentos" on public.agendamentos for select using (aluno_id = auth.uid() or public.is_staff());
drop policy if exists "agendar" on public.agendamentos;
create policy "agendar" on public.agendamentos for insert with check (aluno_id = auth.uid() and public.is_ativo());
drop policy if exists "desagendar" on public.agendamentos;
create policy "desagendar" on public.agendamentos for delete using (aluno_id = auth.uid() or public.is_staff());

-- mensalidades
create table if not exists public.mensalidades (
  id          bigint generated always as identity primary key,
  aluno_id    uuid not null,
  competencia text not null check (competencia ~ '^[0-9]{4}-[0-9]{2}$'),
  valor       numeric(10, 2) not null check (valor >= 0),
  vencimento  date not null,
  pago_em     date,
  created_at  timestamptz not null default now(),
  constraint mensalidades_aluno_id_fkey foreign key (aluno_id) references public.profiles (id) on delete cascade,
  constraint mensalidade_unica unique (aluno_id, competencia)
);
alter table public.mensalidades enable row level security;
drop policy if exists "ver mensalidades" on public.mensalidades;
create policy "ver mensalidades" on public.mensalidades for select using (aluno_id = auth.uid() or public.is_staff());
drop policy if exists "mudar mensalidades" on public.mensalidades;
create policy "mudar mensalidades" on public.mensalidades for all using (public.is_staff()) with check (public.is_staff());

-- gera a mensalidade do mês para todo aluno ativo que ainda não tem; devolve quantas criou
create or replace function public.gerar_mensalidades(comp text) returns int
language plpgsql security definer set search_path = public as $$
declare v numeric; d int; n int;
begin
  if not public.is_staff() then raise exception 'Só professores podem gerar mensalidades.'; end if;
  if comp !~ '^[0-9]{4}-[0-9]{2}$' then raise exception 'Mês inválido.'; end if;
  select (valor ->> 'valor')::numeric, coalesce((valor ->> 'dia')::int, 10) into v, d from config where chave = 'mensalidade';
  if v is null then raise exception 'Defina o valor da mensalidade antes de gerar.'; end if;
  insert into mensalidades (aluno_id, competencia, valor, vencimento)
  select p.id, comp, v, make_date(split_part(comp, '-', 1)::int, split_part(comp, '-', 2)::int, least(greatest(d, 1), 28))
  from profiles p where p.status = 'ativo' and p.papel = 'aluno'
  on conflict (aluno_id, competencia) do nothing;
  get diagnostics n = row_count;
  return n;
end;
$$;

-- avisos para os alunos (academia vazia = todas)
create table if not exists public.avisos (
  id         bigint generated always as identity primary key,
  titulo     text not null check (char_length(titulo) between 1 and 80),
  texto      text check (char_length(texto) <= 500),
  academia   text,
  autor      uuid default auth.uid(),
  created_at timestamptz not null default now()
);
alter table public.avisos enable row level security;
drop policy if exists "ver avisos" on public.avisos;
create policy "ver avisos" on public.avisos for select using (public.is_ativo());
drop policy if exists "publicar avisos" on public.avisos;
create policy "publicar avisos" on public.avisos for insert with check (public.is_staff());
drop policy if exists "apagar avisos" on public.avisos;
create policy "apagar avisos" on public.avisos for delete using (public.is_staff());

grant execute on function public.definir_meta(uuid, int), public.ranking(date, text), public.gerar_mensalidades(text) to authenticated;

-- =========================================================
-- 9. CHECK-IN SÓ PELO QR DO TATAME (sem QR, o professor aprova)
-- =========================================================
alter table public.presencas add column if not exists status text not null default 'confirmada';
do $$ begin
  alter table public.presencas add constraint presenca_status check (status in ('confirmada', 'pendente'));
exception when duplicate_object then null; end $$;

-- código secreto do QR de cada academia: só o servidor lê
create table if not exists public.qr_tokens (
  academia   text primary key,
  token      text not null,
  updated_at timestamptz not null default now()
);
alter table public.qr_tokens enable row level security;  -- sem políticas: ninguém lê direto
revoke all on public.qr_tokens from anon, authenticated;

-- o aluno não grava presença direto: só pelo check-in abaixo
drop policy if exists "marcar presenca" on public.presencas;
create policy "marcar presenca" on public.presencas for insert with check (public.is_staff());
drop policy if exists "aprovar presenca" on public.presencas;
create policy "aprovar presenca" on public.presencas for update using (public.is_staff()) with check (public.is_staff());

create or replace function public.fazer_checkin(p_academia text, p_turma text, p_hora text, p_token text default null) returns text
language plpgsql security definer set search_path = public as $$
declare st text; hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if not public.is_ativo() then raise exception 'Seu acesso ainda não foi liberado.'; end if;
  st := case when p_token is not null and exists (select 1 from qr_tokens where academia = p_academia and token = p_token)
             then 'confirmada' else 'pendente' end;
  insert into presencas (aluno_id, academia, turma, hora, data, status)
  values (auth.uid(), p_academia, p_turma, p_hora, hoje, st)
  on conflict (aluno_id, data, turma, hora)
  do update set status = case when excluded.status = 'confirmada' then 'confirmada' else presencas.status end;
  return (select status from presencas where aluno_id = auth.uid() and data = hoje and turma = p_turma and hora = p_hora);
end;
$$;

create or replace function public.aprovar_presenca(presenca bigint, aprovar boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'Só professores podem aprovar.'; end if;
  if aprovar then update presencas set status = 'confirmada', marcado_por = auth.uid() where id = presenca;
  else delete from presencas where id = presenca and status = 'pendente'; end if;
end;
$$;

create or replace function public.token_qr(unidade text) returns text
language plpgsql security definer set search_path = public as $$
declare t text;
begin
  if not public.is_staff() then raise exception 'Só professores podem ver o QR.'; end if;
  select token into t from qr_tokens where academia = unidade;
  if t is null then
    t := substr(md5(random()::text || clock_timestamp()::text || unidade), 1, 16);
    insert into qr_tokens (academia, token) values (unidade, t);
  end if;
  return t;
end;
$$;

create or replace function public.trocar_token_qr(unidade text) returns text
language plpgsql security definer set search_path = public as $$
declare t text := substr(md5(random()::text || clock_timestamp()::text || unidade), 1, 16);
begin
  if not public.is_staff() then raise exception 'Só professores podem trocar o QR.'; end if;
  insert into qr_tokens (academia, token) values (unidade, t)
  on conflict (academia) do update set token = excluded.token, updated_at = now();
  return t;
end;
$$;

-- ranking conta só presença confirmada
create or replace function public.ranking(desde date, unidade text default null)
returns table (aluno_id uuid, nome text, faixa text, grau int, academia text, total bigint)
language sql stable security definer set search_path = public as $$
  select p.id, p.nome, p.faixa, p.grau, p.academia, count(*)::bigint
  from presencas pr join profiles p on p.id = pr.aluno_id
  where public.is_ativo() and pr.status = 'confirmada' and pr.data >= desde and p.status = 'ativo' and p.papel = 'aluno'
    and (unidade is null or pr.academia = unidade)
  group by p.id, p.nome, p.faixa, p.grau, p.academia
  order by count(*) desc, p.nome
  limit 100;
$$;

grant execute on function public.fazer_checkin(text, text, text, text), public.aprovar_presenca(bigint, boolean),
  public.token_qr(text), public.trocar_token_qr(text) to authenticated;

-- =========================================================
-- 10. QUEM VAI AO TREINO (agenda): só nome, faixa e grau, para alunos ativos
-- =========================================================
create or replace function public.quem_vai(p_academia text, p_data date)
returns table (turma text, hora text, aluno_id uuid, nome text, faixa text, grau int)
language sql stable security definer set search_path = public as $$
  select a.turma, a.hora, p.id, p.nome, p.faixa, p.grau
  from agendamentos a join profiles p on p.id = a.aluno_id
  where public.is_ativo() and a.academia = p_academia and a.data = p_data and p.status = 'ativo'
  order by a.hora, p.nome;
$$;
grant execute on function public.quem_vai(text, date) to authenticated;

-- =========================================================
-- 11. FUNÇÕES SÓ PARA QUEM ESTÁ LOGADO (ninguém de fora chama)
-- =========================================================
revoke execute on function public.is_staff(), public.is_ativo(), public.is_admin(), public.novo_usuario(),
  public.definir_status(uuid, text), public.graduar_aluno(uuid, text, int), public.definir_papel(uuid, text),
  public.definir_meta(uuid, int), public.ranking(date, text), public.gerar_mensalidades(text),
  public.fazer_checkin(text, text, text, text), public.aprovar_presenca(bigint, boolean),
  public.token_qr(text), public.trocar_token_qr(text), public.quem_vai(text, date) from public, anon;
revoke execute on function public.novo_usuario() from authenticated;
grant execute on function public.is_staff(), public.is_ativo(), public.is_admin(),
  public.definir_status(uuid, text), public.graduar_aluno(uuid, text, int), public.definir_papel(uuid, text),
  public.definir_meta(uuid, int), public.ranking(date, text), public.gerar_mensalidades(text),
  public.fazer_checkin(text, text, text, text), public.aprovar_presenca(bigint, boolean),
  public.token_qr(text), public.trocar_token_qr(text), public.quem_vai(text, date) to authenticated;

-- =========================================================
-- 7. PRIMEIRO ADMINISTRADOR (rode depois que o Giba criar a conta no app)
-- Troque o e-mail e rode só estas duas linhas:
--
-- update public.profiles set papel = 'admin', status = 'ativo', grau_desde = current_date
-- where email = 'EMAIL-DO-GIBA@exemplo.com';
--
-- Para tornar Guilherme e Gustavo professores, o mesmo, com papel = 'professor'.
-- =========================================================
