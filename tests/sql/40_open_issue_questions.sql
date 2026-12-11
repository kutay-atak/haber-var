\set ON_ERROR_STOP 1
\set QUIET 1
\o /dev/null

create function pg_temp.expect(p_ok boolean, p_label text) returns void language plpgsql as $$
begin
  if not coalesce(p_ok, false) then raise exception 'FAIL: %', p_label; end if;
  raise notice 'ok  %', p_label;
end $$;

create function pg_temp.login(p_uid text) returns void language sql as $$
  select set_config('request.jwt.claim.sub', coalesce(p_uid, ''), false);
$$;

create function pg_temp.expect_error(p_sql text, p_label text, p_like text default '%') returns void language plpgsql as $$
begin
  execute p_sql;
  raise exception 'FAIL (no error): %', p_label;
exception when others then
  if sqlerrm like 'FAIL (no error)%' then raise; end if;
  if sqlerrm not like p_like then raise exception 'FAIL (wrong error "%"): %', sqlerrm, p_label; end if;
  raise notice 'ok  % → "%"', p_label, sqlerrm;
end $$;

grant execute on all functions in schema pg_temp to authenticated, service_role, anon;

\echo '── adding questions to a running issue (20261211090000_open_issue_questions.sql)'
\set A '00000000-0000-0000-0000-0000000000c1'
\set E '00000000-0000-0000-0000-0000000000c2'
\set M '00000000-0000-0000-0000-0000000000c3'
\set O '00000000-0000-0000-0000-0000000000c4'
insert into auth.users (id, email, raw_user_meta_data) values
  (:'A', 'c1@example.com', '{"full_name": "Aylin"}'),
  (:'E', 'c2@example.com', '{"full_name": "Emre"}'),
  (:'M', 'c3@example.com', '{"full_name": "Melis"}'),
  (:'O', 'c4@example.com', '{"full_name": "Onur"}');
select id as bq from public.question_bank where group_id is null and kind = 'text' order by id limit 1 \gset

set role authenticated;
select pg_temp.login(:'A');
select public.create_group('Sonradan sorular', null) as gid \gset
select token from public.invites where group_id = :'gid' \gset
select pg_temp.login(:'E');
select public.accept_invite(:'token');
select pg_temp.login(:'M');
select public.accept_invite(:'token');
select pg_temp.login(:'A');
update public.group_members set role = 'editor' where group_id = :'gid' and user_id = :'E';
select public.save_issue(:'gid', null, 'Açık sayı', now() + interval '3 days', 'classic',
  '[{"text": "İlk soru"}, {"text": "İkinci soru"}]', true) as iid \gset
select pg_temp.login(:'M');
insert into public.responses (issue_question_id, body)
values ((select id from public.issue_questions where issue_id = :'iid' and position = 0), 'Erken yanıt');

-- ── Kim ekleyebilir ─────────────────────────────────────────────────────────
select pg_temp.expect_error(format($q$select public.add_issue_question(%L, '{"text": "Üyenin sorusu"}')$q$, :'iid'),
  'a member cannot add a question', '%bulunamadı%');
select pg_temp.login(:'E');
select pg_temp.expect_error(format($q$select public.add_issue_question(%L, '{"text": "Editörün sorusu"}')$q$, :'iid'),
  'an editor cannot add a question (editors use the queue)', '%bulunamadı%');
select pg_temp.login(:'O');
select pg_temp.expect_error(format($q$select public.add_issue_question(%L, '{"text": "Yabancının sorusu"}')$q$, :'iid'),
  'an outsider cannot add a question', '%bulunamadı%');

-- ── Yönetici ekler: sona gelir, yanıtlar kalır, herkes yanıtlar ──────────────
select pg_temp.login(:'A');
select public.add_issue_question(:'iid', '{"text": "  Sonradan gelen soru  "}') as nq \gset
select pg_temp.expect((select position from public.issue_questions where id = :'nq') = 2, 'the new question goes after the others');
select pg_temp.expect((select question_text from public.issue_questions where id = :'nq') = 'Sonradan gelen soru', 'question text is trimmed');
select pg_temp.expect((select kind = 'text' and options is null from public.issue_questions where id = :'nq'), 'a written question by default');
select pg_temp.expect((select count(*) from public.issue_questions where issue_id = :'iid' and position < 2 and question_text in ('İlk soru', 'İkinci soru')) = 2,
  'earlier questions keep their place');
select pg_temp.login(:'M');
select pg_temp.expect((select count(*) from public.responses where issue_id = :'iid') = 1, 'the answer written earlier stays');
insert into public.responses (issue_question_id, body) values (:'nq', 'Yeni soruya yanıt');
select pg_temp.expect((select count(*) from public.responses where issue_id = :'iid') = 2, 'members answer the added question');

-- ── Soru tipleri ve havuz ───────────────────────────────────────────────────
select pg_temp.login(:'A');
select public.add_issue_question(:'iid', '{"text": "Kahve mi çay mı?", "kind": "poll", "options": ["Kahve", "Çay"]}') as pq \gset
select pg_temp.expect((select kind = 'poll' and jsonb_array_length(options) = 2 from public.issue_questions where id = :'pq'), 'a poll keeps its options');
select public.add_issue_question(:'iid', '{"text": "Kim en çok güler?", "kind": "who", "options": ["x", "y"]}') as wq \gset
select pg_temp.expect((select kind = 'who' and options is null from public.issue_questions where id = :'wq'), '"most likely to" stores no options');
select public.add_issue_question(:'iid', format('{"text": "Havuzdan bir soru", "source_id": "%s"}', :'bq')::jsonb) as sq \gset
select pg_temp.expect((select source_question_id from public.issue_questions where id = :'sq') = :'bq', 'a pool question remembers where it came from');
select public.add_issue_question(:'iid', '{"text": "Grubun yeni sorusu", "save_to_bank": true}') as gq \gset
select pg_temp.expect(
  (select b.group_id = :'gid' and b.created_by = :'A' and b.text = 'Grubun yeni sorusu'
   from public.issue_questions q join public.question_bank b on b.id = q.source_question_id where q.id = :'gq'),
  '"also save to the pool" adds it to the group''s pool and links it');
select pg_temp.expect_error(format($q$select public.add_issue_question(%L, '{"text": "Kötü anket", "kind": "poll", "options": ["tek"]}')$q$, :'iid'),
  'a poll needs two options', '%check constraint%');
select pg_temp.expect_error(format($q$select public.add_issue_question(%L, '{"text": "a"}')$q$, :'iid'),
  'a question needs at least 3 characters', '%check constraint%');

-- ── En fazla 10 soru ────────────────────────────────────────────────────────
select public.add_issue_question(:'iid', format('{"text": "Dolgu sorusu %s"}', n)::jsonb) from generate_series(1, 3) n;
select pg_temp.expect((select count(*) from public.issue_questions where issue_id = :'iid') = 10, 'questions can be added up to 10');
select pg_temp.expect(
  (select array_agg(position order by position) from public.issue_questions where issue_id = :'iid') = array[0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  'positions stay in order without gaps');
select pg_temp.expect_error(format($q$select public.add_issue_question(%L, '{"text": "On birinci soru", "save_to_bank": true}')$q$, :'iid'),
  'an eleventh question is refused', '%1 ile 10%');
select pg_temp.expect((select count(*) from public.question_bank where group_id = :'gid') = 1,
  'a refused question is not saved to the pool either');

-- ── Sadece devam eden sayıya ────────────────────────────────────────────────
select public.save_issue(:'gid', null, 'Taslak', now() + interval '9 days', 'classic', '[{"text": "Taslak sorusu"}]', false) as did \gset
select pg_temp.expect_error(format($q$select public.add_issue_question(%L, '{"text": "Taslağa soru"}')$q$, :'did'),
  'drafts are edited in the issue form instead', '%devam eden%');
reset role;
update public.issues set deadline_at = now() - interval '1 minute' where id = :'iid';
set role authenticated;
select pg_temp.login(:'A');
select pg_temp.expect_error(format($q$select public.add_issue_question(%L, '{"text": "Geç kalan soru"}')$q$, :'iid'),
  'nothing is added once the deadline has passed', '%devam eden%');
select public.publish_issue(:'iid');
select pg_temp.expect_error(format($q$select public.add_issue_question(%L, '{"text": "Gazeteye soru"}')$q$, :'iid'),
  'nothing is added to a published issue', '%devam eden%');
select pg_temp.expect((select count(*) from public.issue_questions where issue_id = :'iid') = 10, 'the published issue keeps its 10 questions');

reset role;
set role anon;
select pg_temp.expect_error(format($q$select public.add_issue_question(%L, '{"text": "Anonim soru"}')$q$, :'did'),
  'anonymous visitors cannot add questions', '%permission denied%');

\echo ALL OPEN-ISSUE QUESTION SQL TESTS PASSED
