-- Luna World 角色設定。只新增，不修改任何既有資料表。
-- 不存實驗組別；participant_id 是匿名研究編號，角色名稱與年齡是虛構角色的資料。
create table public.avatar_profiles (
  participant_id text primary key check (participant_id ~ '^[A-Z0-9][A-Z0-9_-]{2,23}$' and participant_id !~ '^[0-9]{8,}$'),
  avatar_name text not null check (char_length(avatar_name) between 1 and 20),
  avatar_age smallint not null check (avatar_age between 18 and 99),
  preferred_name text not null default '' check (char_length(preferred_name) <= 20),
  appearance_config jsonb not null check (jsonb_typeof(appearance_config) = 'object' and pg_column_size(appearance_config) < 4096),
  clothing_config jsonb not null check (jsonb_typeof(clothing_config) = 'object' and pg_column_size(clothing_config) < 4096),
  personality_config jsonb not null check (jsonb_typeof(personality_config) = 'object' and pg_column_size(personality_config) < 1024),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.avatar_profiles is 'Luna World 虛構角色設定；不含實驗組別，不可當成參與者的真實個人資料';

-- 公開金鑰不能直接讀寫或列出整張表，只能透過下面兩個函式，一次處理一個編號。
alter table public.avatar_profiles enable row level security;
revoke all on public.avatar_profiles from public, anon, authenticated;

create function public.get_avatar_profile(p_id text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('avatar_name', avatar_name, 'avatar_age', avatar_age, 'preferred_name', preferred_name,
    'appearance_config', appearance_config, 'clothing_config', clothing_config, 'personality_config', personality_config)
  from public.avatar_profiles where participant_id = upper(p_id);
$$;

create function public.save_avatar_profile(p_id text, p_name text, p_age int, p_preferred text, p_appearance jsonb, p_clothing jsonb, p_personality jsonb) returns void
language sql security definer set search_path = '' as $$
  insert into public.avatar_profiles as t (participant_id, avatar_name, avatar_age, preferred_name, appearance_config, clothing_config, personality_config)
  values (upper(p_id), p_name, p_age, coalesce(p_preferred, ''), p_appearance, p_clothing, p_personality)
  on conflict (participant_id) do update set avatar_name = excluded.avatar_name, avatar_age = excluded.avatar_age, preferred_name = excluded.preferred_name,
    appearance_config = excluded.appearance_config, clothing_config = excluded.clothing_config, personality_config = excluded.personality_config, updated_at = now();
$$;

revoke all on function public.get_avatar_profile(text) from public;
revoke all on function public.save_avatar_profile(text, text, int, text, jsonb, jsonb, jsonb) from public;
grant execute on function public.get_avatar_profile(text) to anon, authenticated;
grant execute on function public.save_avatar_profile(text, text, int, text, jsonb, jsonb, jsonb) to anon, authenticated;
