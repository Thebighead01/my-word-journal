-- RLS and trigger tests. Any failed assertion aborts with an error.
\set ON_ERROR_STOP 1

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'ada@example.com'),
  ('22222222-2222-2222-2222-222222222222', 'tunde@example.com'),
  ('33333333-3333-3333-3333-333333333333', 'admin@example.com');
update public.profiles set role = 'admin' where id = '33333333-3333-3333-3333-333333333333';

-- Helper: act as a signed-in user
create or replace function pg_temp.act_as(uid text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', uid, false);
  execute 'set role authenticated';
end $$;

-- 1. New users get a profile and reminder settings
do $$ begin
  assert (select count(*) from public.profiles) = 3, 'profiles not created';
  assert (select count(*) from public.reminder_settings) = 3, 'reminder settings not created';
end $$;

-- 2. Ada writes an entry; Tunde cannot see or change it
select pg_temp.act_as('11111111-1111-1111-1111-111111111111');
insert into public.entries (id, type, title, body_text, body_json)
values ('aaaaaaaa-0000-0000-0000-000000000001', 'word', 'Wait on me', 'Be still and wait.', '{"t":1}');
reset role;

select pg_temp.act_as('22222222-2222-2222-2222-222222222222');
do $$ begin
  assert (select count(*) from public.entries) = 0, 'Tunde can see Ada''s entry';
end $$;
update public.entries set title = 'hacked' where id = 'aaaaaaaa-0000-0000-0000-000000000001';
delete from public.entries where id = 'aaaaaaaa-0000-0000-0000-000000000001';
do $$ begin
  begin
    insert into public.entries (id, user_id, body_text)
    values ('aaaaaaaa-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'forged');
    raise exception 'Tunde inserted an entry for Ada';
  exception when insufficient_privilege then null; -- expected: RLS violation
  end;
end $$;
reset role;
do $$ begin
  assert (select title from public.entries where id = 'aaaaaaaa-0000-0000-0000-000000000001') = 'Wait on me',
    'Tunde changed Ada''s entry';
end $$;

-- 3. Editing keeps the previous version
select pg_temp.act_as('11111111-1111-1111-1111-111111111111');
update public.entries set title = 'Wait on me, and I will answer', body_json = '{"t":2}'
where id = 'aaaaaaaa-0000-0000-0000-000000000001';
do $$ begin
  assert (select version from public.entries where id = 'aaaaaaaa-0000-0000-0000-000000000001') = 2, 'version not bumped';
  assert (select count(*) from public.entry_versions) = 1, 'old version not kept';
  assert (select snapshot->>'title' from public.entry_versions limit 1) = 'Wait on me', 'snapshot wrong';
end $$;

-- 4. A user cannot make themselves admin
do $$ begin
  begin
    update public.profiles set role = 'admin' where id = '11111111-1111-1111-1111-111111111111';
    raise exception 'user changed own role';
  exception when insufficient_privilege then null;
  end;
end $$;
update public.profiles set display_name = 'Ada', timezone = 'Africa/Lagos' where id = '11111111-1111-1111-1111-111111111111';
do $$ begin
  begin
    update public.profiles set timezone = 'Mars/Olympus' where id = '11111111-1111-1111-1111-111111111111';
    raise exception 'invalid timezone accepted';
  exception when check_violation then null;
  end;
end $$;

-- 5. Only promise-type entries can be marked fulfilled
do $$ begin
  begin
    insert into public.entries (id, type, body_text, fulfilled_at)
    values ('aaaaaaaa-0000-0000-0000-000000000003', 'prayer', 'x', current_date);
    raise exception 'prayer marked fulfilled';
  exception when check_violation then null;
  end;
end $$;

-- 6. Users cannot write memories or usage themselves
do $$ begin
  begin
    insert into public.memories (user_id, surfaced_on, interval_label, entry_ids)
    values ('11111111-1111-1111-1111-111111111111', current_date, '1 year', array['aaaaaaaa-0000-0000-0000-000000000001'::uuid]);
    raise exception 'user inserted a memory';
  exception when insufficient_privilege then null;
  end;
end $$;

-- 7. Storage: own folder only
insert into storage.objects (bucket_id, name) values ('journal-media', '11111111-1111-1111-1111-111111111111/a.webp');
do $$ begin
  begin
    insert into storage.objects (bucket_id, name) values ('journal-media', '22222222-2222-2222-2222-222222222222/b.webp');
    raise exception 'wrote into another user''s folder';
  exception when insufficient_privilege then null;
  end;
end $$;

-- 8. Non-admins cannot call admin functions
do $$ begin
  begin
    perform * from public.admin_overview();
    raise exception 'non-admin read the overview';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

-- 9. Admins see counts and account status, but no entries
select pg_temp.act_as('33333333-3333-3333-3333-333333333333');
do $$ begin
  assert (select count(*) from public.entries) = 0, 'admin can read entries';
  assert (select count(*) from public.entry_versions) = 0, 'admin can read versions';
  assert (select entries_total from public.admin_overview()) = 1, 'overview count wrong';
  assert (select entry_count from public.admin_account_status('ADA@example.com')) = 1, 'status lookup wrong';
end $$;
update public.app_limits set value = 1200 where key = 'transcription_seconds_per_day';
reset role;
do $$ begin
  assert (select value from public.app_limits where key = 'transcription_seconds_per_day') = 1200, 'admin could not change a limit';
end $$;

-- 9b. The bin: entries deleted over 30 days ago are purged; recent ones stay
insert into public.entries (id, user_id, body_text, deleted_at) values
  ('bbbbbbbb-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', 'old', now() - interval '31 days'),
  ('bbbbbbbb-0000-0000-0000-000000000002', '22222222-2222-2222-2222-222222222222', 'recent', now() - interval '2 days');
select public.purge_expired_bin();
do $$ begin
  assert (select count(*) from public.entries where id = 'bbbbbbbb-0000-0000-0000-000000000001') = 0, 'expired bin entry not purged';
  assert (select count(*) from public.entries where id = 'bbbbbbbb-0000-0000-0000-000000000002') = 1, 'recent bin entry purged';
end $$;
select pg_temp.act_as('22222222-2222-2222-2222-222222222222');
do $$ begin
  begin
    perform public.purge_expired_bin();
    raise exception 'user could run the purge';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

-- 10. Deleting an account removes everything
select pg_temp.act_as('11111111-1111-1111-1111-111111111111');
select public.delete_my_account();
reset role;
do $$ begin
  assert (select count(*) from auth.users where id = '11111111-1111-1111-1111-111111111111') = 0, 'auth user remains';
  assert (select count(*) from public.entries where user_id = '11111111-1111-1111-1111-111111111111') = 0, 'entries remain';
  assert (select count(*) from public.entry_versions where user_id = '11111111-1111-1111-1111-111111111111') = 0, 'versions remain';
  assert (select count(*) from public.profiles where id = '11111111-1111-1111-1111-111111111111') = 0, 'profile remains';
end $$;

select 'ALL RLS TESTS PASSED' as result;
