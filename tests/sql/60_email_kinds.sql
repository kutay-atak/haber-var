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
create function pg_temp.expect_error(p_sql text, p_label text) returns void language plpgsql as $$
begin
  execute p_sql;
  raise exception 'FAIL (no error): %', p_label;
exception when others then
  if sqlerrm like 'FAIL (no error)%' then raise; end if;
  raise notice 'ok  % → "%"', p_label, sqlerrm;
end $$;
grant execute on all functions in schema pg_temp to authenticated, service_role, anon;

\echo '── email kinds (20261230090000_email_kinds.sql)'
\set A '00000000-0000-0000-0000-00000000af01'
\set B '00000000-0000-0000-0000-00000000af02'
insert into auth.users (id, email) values (:'A', 'tur1@example.com'), (:'B', 'tur2@example.com');
select pg_temp.expect((select email_off = '{}' from public.profiles where id = :'A'), 'everything is on by default');

set role authenticated;
select pg_temp.login(:'A');
update public.profiles set email_off = '{reminder}' where id = :'A';
select pg_temp.expect((select email_off = '{reminder}' from public.profiles where id = :'A'), 'a person can turn off one kind');
select pg_temp.expect_error(format('update public.profiles set email_off = ''{spam}'' where id = %L', :'A'), 'unknown kinds are rejected');
update public.profiles set email_off = '{published}' where id = :'B';
reset role;
select pg_temp.login(null);
select pg_temp.expect((select email_off = '{}' from public.profiles where id = :'B'), 'nobody can change someone else''s choice');
delete from auth.users where id in (:'A', :'B');

\echo ALL EMAIL KIND SQL TESTS PASSED
