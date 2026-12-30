-- 知識庫：公開只能讀
drop policy "public read write db_entries" on public.db_entries;
create policy "public read db_entries" on public.db_entries for select to anon, authenticated using (true);
revoke insert, update, delete, truncate on public.db_entries from anon, authenticated;
-- 對話紀錄：公開只能新增，不能看、改、刪
drop policy "public read write chat_log" on public.chat_log;
create policy "public insert chat_log" on public.chat_log for insert to anon, authenticated
  with check (char_length(question) between 1 and 5000 and char_length(answer) <= 30000);
revoke update, delete, truncate on public.chat_log from anon, authenticated;
-- 其他資料表：收回用不到的寫入權（列級規則原本就擋著）
revoke all on public.db_entries_backup_20260813_pre_medical_answer from anon, authenticated;
revoke insert, update, delete, truncate on public.rag_chunks_v2, public.rag_sources_v2 from anon, authenticated;

-- 復原方式：
-- drop policy "public read db_entries" on public.db_entries;
-- create policy "public read write db_entries" on public.db_entries for all using (true) with check (true);
-- drop policy "public insert chat_log" on public.chat_log;
-- create policy "public read write chat_log" on public.chat_log for all using (true) with check (true);
-- grant all on public.db_entries, public.chat_log to anon, authenticated;
