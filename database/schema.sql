-- Schema do banco de dados do FindRisc (PostgreSQL / Supabase)
--
-- Observação: este arquivo foi reconstruído a partir das consultas SQL
-- presentes em backend/app.py, pois o script original de criação das
-- tabelas não foi preservado. Ele reproduz as tabelas, colunas e
-- restrições que o código do servidor espera encontrar.

create table if not exists usuarios (
    id              bigint generated always as identity primary key,
    usuario         text not null unique,
    senha_hash      text not null,
    consentimento_em timestamptz not null default now(),
    versao_termos   text not null
);

create table if not exists avaliacoes (
    id         bigint generated always as identity primary key,
    usuario_id bigint not null references usuarios (id) on delete cascade,
    peso       numeric,
    altura     numeric,
    cintura    numeric,
    imc        numeric,
    score      integer,
    nivel      text,
    fatores    jsonb,
    criado_em  timestamptz not null default now()
);

create index if not exists idx_avaliacoes_usuario
    on avaliacoes (usuario_id, criado_em desc);
