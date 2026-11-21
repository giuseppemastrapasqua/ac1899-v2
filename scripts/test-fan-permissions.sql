-- Transactional integration test: no users, invites, drafts or publications survive.
begin;
create temp table fan_test_state(key text primary key,value text);
grant all on fan_test_state to authenticated,anon;
insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) values
('00000000-0000-4000-8000-000000001891','fan-test-one@example.invalid',now(),'{"nickname":"fantest1891"}'),
('00000000-0000-4000-8000-000000001892','fan-test-two@example.invalid',now(),'{"nickname":"fantest1892"}');
-- Use the real admin row email, never assume the editorial delivery mailbox is admin.
select set_config('request.jwt.claims',(select json_build_object('sub',u.id,'email',u.email,'role','authenticated')::text from auth.users u join public.admins a on lower(a.email)=lower(u.email) limit 1),true);
set local role authenticated;
insert into fan_test_state values('invite',(public.ac1899_fan_invite('fan-test-one@example.invalid','Autore prova'))->>'token');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000001892","email":"fan-test-two@example.invalid","role":"authenticated"}',true);
do $$ begin
 begin perform public.ac1899_fan_accept((select value from fan_test_state where key='invite'));raise exception 'TEST FAIL: wrong email accepted';exception when raise_exception then if sqlerrm like 'TEST FAIL:%' then raise;end if;end;
 begin perform public.ac1899_fan_invite('x@example.invalid','Abusivo');raise exception 'TEST FAIL: nonadmin invite';exception when raise_exception then if sqlerrm like 'TEST FAIL:%' then raise;end if;end;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000001891","email":"fan-test-one@example.invalid","role":"authenticated"}',true);
select public.ac1899_fan_accept((select value from fan_test_state where key='invite'));
do $$ begin
 begin perform public.ac1899_fan_accept((select value from fan_test_state where key='invite'));raise exception 'TEST FAIL: reused invite';exception when raise_exception then if sqlerrm like 'TEST FAIL:%' then raise;end if;end;
end $$;
insert into fan_test_state select 'article',(public.ac1899_fan_save(null,null,'TITOLO DI PROVA','Introduzione',repeat('Contenuto originale di prova. ',8),'',false)).id::text;
do $$ begin
 if (select count(*) from public.ac1899_fan_articles where id=(select value::uuid from fan_test_state where key='article'))<>1 then raise exception 'TEST FAIL: own draft unreadable';end if;
 begin update public.ac1899_fan_articles set status='published' where id=(select value::uuid from fan_test_state where key='article');raise exception 'TEST FAIL: direct publish allowed';exception when insufficient_privilege then null;end;
 perform public.ac1899_fan_save((select value::uuid from fan_test_state where key='article'),1,'TITOLO DI PROVA','Introduzione',repeat('Contenuto originale di prova. ',8),'',true);
 begin perform public.ac1899_fan_save((select value::uuid from fan_test_state where key='article'),2,'Cambio non permesso','',repeat('Test ',30),'',false);raise exception 'TEST FAIL: pending edit allowed';exception when raise_exception then if sqlerrm like 'TEST FAIL:%' then raise;end if;end;
 begin perform public.ac1899_fan_review((select value::uuid from fan_test_state where key='article'),2,'publish','');raise exception 'TEST FAIL: self approval allowed';exception when raise_exception then if sqlerrm like 'TEST FAIL:%' then raise;end if;end;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000001892","email":"fan-test-two@example.invalid","role":"authenticated"}',true);
do $$ begin
 if exists(select 1 from public.ac1899_fan_articles where id=(select value::uuid from fan_test_state where key='article')) then raise exception 'TEST FAIL: another draft visible';end if;
 if exists(select 1 from public.ac1899_fan_invites) then raise exception 'TEST FAIL: invitations leaked';end if;
end $$;
set local role anon;
do $$ begin
 if exists(select 1 from public.ac1899_fan_published where id=(select value::uuid from fan_test_state where key='article')) then raise exception 'TEST FAIL: pending is public';end if;
 begin perform count(*) from public.ac1899_fan_articles;raise exception 'TEST FAIL: anon reads private table';exception when insufficient_privilege then null;end;
end $$;
set local role postgres;
select set_config('request.jwt.claims',(select json_build_object('sub',u.id,'email',u.email,'role','authenticated')::text from auth.users u join public.admins a on lower(a.email)=lower(u.email) limit 1),true);
set local role authenticated;
select public.ac1899_fan_review((select value::uuid from fan_test_state where key='article'),2,'changes','Approfondisci il testo.');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000001891","email":"fan-test-one@example.invalid","role":"authenticated"}',true);
select public.ac1899_fan_save((select value::uuid from fan_test_state where key='article'),3,'TITOLO RIVISTO','Introduzione',repeat('Contenuto originale rivisto. ',8),'',true);
set local role postgres;
select set_config('request.jwt.claims',(select json_build_object('sub',u.id,'email',u.email,'role','authenticated')::text from auth.users u join public.admins a on lower(a.email)=lower(u.email) limit 1),true);
set local role authenticated;
do $$ begin
 begin perform public.ac1899_fan_review((select value::uuid from fan_test_state where key='article'),2,'publish','');raise exception 'TEST FAIL: stale approval';exception when raise_exception then if sqlerrm like 'TEST FAIL:%' then raise;end if;end;
 perform public.ac1899_fan_review((select value::uuid from fan_test_state where key='article'),4,'publish','');
end $$;
set local role anon;
do $$ begin
 if not exists(select 1 from public.ac1899_fan_published where id=(select value::uuid from fan_test_state where key='article')) then raise exception 'TEST FAIL: approved article not public';end if;
end $$;
set local role postgres;
select set_config('request.jwt.claims',(select json_build_object('sub',u.id,'email',u.email,'role','authenticated')::text from auth.users u join public.admins a on lower(a.email)=lower(u.email) limit 1),true);
set local role authenticated;
select public.ac1899_fan_revoke(null,'00000000-0000-4000-8000-000000001891');
select public.ac1899_fan_review((select value::uuid from fan_test_state where key='article'),5,'withdraw','Ritirato');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000001891","email":"fan-test-one@example.invalid","role":"authenticated"}',true);
do $$ begin
 begin perform public.ac1899_fan_save(null,null,'NON AUTORIZZATO','',repeat('Test ',30),'',true);raise exception 'TEST FAIL: revoked author can write';exception when raise_exception then if sqlerrm like 'TEST FAIL:%' then raise;end if;end;
end $$;
set local role anon;
do $$ begin
 if exists(select 1 from public.ac1899_fan_published where id=(select value::uuid from fan_test_state where key='article')) then raise exception 'TEST FAIL: withdrawn article still public';end if;
end $$;
rollback;
select 'PASS: invite email binding/reuse, private drafts, no direct writes/self-approval, locked pending, revision, stale approval, publication, revocation and withdrawal' result;
