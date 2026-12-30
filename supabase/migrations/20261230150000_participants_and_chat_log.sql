-- 研究編號與組別。和角色資料（avatar_profiles）分開存；公開金鑰不能直接讀取這張表。
-- 編號另外產生，不寫在這個公開的程式庫裡。
create table public.participants (
  participant_id text primary key check (participant_id ~ '^[A-Z0-9][A-Z0-9_-]{2,23}$'),
  experiment_group text not null check (experiment_group in ('A', 'B')),
  created_at timestamptz not null default now()
);
comment on table public.participants is '匿名研究編號與實驗組別；TEST 開頭是測試用';
alter table public.participants enable row level security;
revoke all on public.participants from public, anon, authenticated;

-- 只新增可留空的欄位，舊紀錄與兩個正式網站照常運作
alter table public.chat_log
  add column participant_id text references public.participants (participant_id),
  add column experiment_group text check (experiment_group in ('A', 'B')),
  add column session_id text check (char_length(session_id) <= 64),
  add column sources text check (char_length(sources) <= 2000);

-- 網頁直接新增的紀錄不能自填編號或組別，只有下面的函式可以
drop policy "public insert chat_log" on public.chat_log;
create policy "public insert chat_log" on public.chat_log for insert to anon, authenticated
  with check (char_length(question) between 1 and 5000 and char_length(answer) <= 30000
    and participant_id is null and experiment_group is null and session_id is null and sources is null);

create function public.participant_group(p_id text) returns text
language sql stable security definer set search_path = '' as $$
  select experiment_group from public.participants where participant_id = upper(p_id);
$$;

-- 組別由資料庫依編號填入；編號不存在時回傳 false，不寫入
create function public.log_world_chat(p_id text, p_session text, p_question text, p_answer text, p_sources text) returns boolean
language sql security definer set search_path = '' as $$
  with saved as (
    insert into public.chat_log (question, answer, has_db, participant_id, experiment_group, session_id, sources)
    select p_question, p_answer, coalesce(p_sources, '') <> '', participant_id, experiment_group, p_session, p_sources
    from public.participants
    where participant_id = upper(p_id) and char_length(p_question) between 1 and 5000 and char_length(p_answer) <= 30000
    returning 1)
  select exists (select 1 from saved);
$$;
revoke all on function public.participant_group(text), public.log_world_chat(text, text, text, text, text) from public;
grant execute on function public.participant_group(text), public.log_world_chat(text, text, text, text, text) to anon, authenticated;
