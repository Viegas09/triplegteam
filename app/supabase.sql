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
-- 7. PRIMEIRO ADMINISTRADOR (rode depois que o Giba criar a conta no app)
-- Troque o e-mail e rode só estas duas linhas:
--
-- update public.profiles set papel = 'admin', status = 'ativo', grau_desde = current_date
-- where email = 'EMAIL-DO-GIBA@exemplo.com';
--
-- Para tornar Guilherme e Gustavo professores, o mesmo, com papel = 'professor'.
-- =========================================================
