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
grant execute on all functions in schema pg_temp to authenticated, service_role, anon;

\echo '── deleting an account (src/lib/account.ts relies on these cascades)'
\set A '00000000-0000-0000-0000-00000000ae01'
\set M '00000000-0000-0000-0000-00000000ae02'
insert into auth.users (id, email, raw_user_meta_data) values
  (:'A', 'silme1@example.com', '{"full_name": "Arda"}'),
  (:'M', 'silme2@example.com', '{"full_name": "Mina"}');

set role authenticated;
select pg_temp.login(:'A');
select public.create_group('Hesap silme', null) as gid \gset
select token from public.invites where group_id = :'gid' \gset
select pg_temp.login(:'M');
select public.accept_invite(:'token');
select pg_temp.login(:'A');
select public.save_issue(:'gid', null, 'Sayı', now() + interval '3 days', 'classic',
  '[{"text": "Yazılı soru"}, {"text": "Kim geç kalır?", "kind": "who"}]', true) as iid \gset
select id as q1 from public.issue_questions where issue_id = :'iid' and position = 0 \gset
select id as q2 from public.issue_questions where issue_id = :'iid' and position = 1 \gset
insert into public.responses (issue_question_id, body) values (:'q1', 'Arda yazdı');
insert into public.votes (issue_question_id, voted_user_id) values (:'q2', :'M');
select pg_temp.login(:'M');
insert into public.responses (issue_question_id, body) values (:'q1', 'Mina yazdı');
select pg_temp.login(:'A');
select public.publish_issue(:'iid');
insert into public.comments (response_id, body)
  select id, 'Arda yorum' from public.responses where issue_id = :'iid' and user_id = :'M';
insert into public.reactions (response_id, emoji)
  select id, 'heart' from public.responses where issue_id = :'iid' and user_id = :'M';

reset role;
select pg_temp.login(null);
delete from auth.users where id = :'M';
select pg_temp.expect(not exists (select 1 from public.profiles where id = :'M'), 'the profile is gone');
select pg_temp.expect((select count(*) from public.responses where issue_id = :'iid') = 1, 'only their own answers are removed from the published issue');
select pg_temp.expect(not exists (select 1 from public.votes where voted_user_id = :'M'), 'votes for them are removed');
select pg_temp.expect(not exists (select 1 from public.group_members where user_id = :'M'), 'their membership is removed');
delete from auth.users where id = :'A';
select pg_temp.expect(exists (select 1 from public.issues where id = :'iid'), 'the issue itself stays, even without its creator');
select pg_temp.expect(not exists (select 1 from public.responses where issue_id = :'iid'), 'the last answers are removed');
delete from public.groups where id = :'gid';
\o
\echo 'ALL ACCOUNT DELETION SQL TESTS PASSED'
