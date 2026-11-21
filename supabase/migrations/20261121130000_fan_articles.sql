-- Invited contributors can submit; only Rabdo's existing admin role can publish.
create table public.ac1899_fan_contributors (
 user_id uuid primary key references auth.users(id) on delete cascade,
 author_name text not null check(char_length(author_name) between 2 and 60),
 active boolean not null default true,
 created_at timestamptz not null default now()
);
create table public.ac1899_fan_invites (
 id uuid primary key default gen_random_uuid(), email text not null,
 author_name text not null check(char_length(author_name) between 2 and 60),
 token_hash text not null unique, created_by uuid not null references auth.users(id),
 created_at timestamptz not null default now(), expires_at timestamptz not null default now()+interval '7 days',
 accepted_at timestamptz, revoked_at timestamptz
);
create table public.ac1899_fan_articles (
 id uuid primary key default gen_random_uuid(), author_id uuid not null references public.ac1899_fan_contributors(user_id),
 title text not null default '' check(char_length(title)<=160),
 summary text not null default '' check(char_length(summary)<=350),
 body text not null default '' check(char_length(body)<=30000),
 image_url text not null default '' check(image_url='' or (image_url ~ '^https://[^/@[:space:]]+/' and char_length(image_url)<=2000)),
 status text not null default 'draft' check(status in ('draft','pending','changes_requested','published')),
 review_note text not null default '' check(char_length(review_note)<=2000),
 version integer not null default 1,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 submitted_at timestamptz, published_at timestamptz, reviewed_by uuid references auth.users(id)
);
create index ac1899_fan_articles_public_date on public.ac1899_fan_articles(published_at desc) where status='published';
alter table public.ac1899_fan_invites enable row level security;
alter table public.ac1899_fan_contributors enable row level security;
alter table public.ac1899_fan_articles enable row level security;
revoke all on public.ac1899_fan_invites,public.ac1899_fan_contributors,public.ac1899_fan_articles from anon,authenticated;
grant select on public.ac1899_fan_invites,public.ac1899_fan_contributors,public.ac1899_fan_articles to authenticated;
create policy fan_invites_admin_read on public.ac1899_fan_invites for select to authenticated using(public.ac1899_is_admin());
create policy fan_contributors_private_read on public.ac1899_fan_contributors for select to authenticated using(user_id=auth.uid() or public.ac1899_is_admin());
create policy fan_articles_private_read on public.ac1899_fan_articles for select to authenticated using(author_id=auth.uid() or public.ac1899_is_admin());
-- Public projection intentionally excludes invitation emails, drafts and review notes.
create view public.ac1899_fan_published with(security_barrier=true) as
 select a.id,a.title,a.summary,a.body,a.image_url,a.published_at,a.updated_at,c.author_name
 from public.ac1899_fan_articles a join public.ac1899_fan_contributors c on c.user_id=a.author_id
 where a.status='published' and a.published_at<=now();
grant select on public.ac1899_fan_published to anon,authenticated;

create function public.ac1899_fan_invite(p_email text,p_author_name text) returns jsonb
language plpgsql security definer set search_path=public,extensions as $$
declare secret text; invite_id uuid; address text:=lower(trim(p_email)); author text:=trim(p_author_name);
begin
 if auth.uid() is null or not public.ac1899_is_admin() then raise exception 'Accesso riservato a Rabdo'; end if;
 if address is null or address !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' or char_length(address)>254
 or author is null or char_length(author) not between 2 and 60 then raise exception 'Controlla email e nome autore'; end if;
 secret:=encode(extensions.gen_random_bytes(32),'hex');
 update public.ac1899_fan_invites set revoked_at=now() where email=address and accepted_at is null and revoked_at is null;
 insert into public.ac1899_fan_invites(email,author_name,token_hash,created_by)
 values(address,author,encode(extensions.digest(secret,'sha256'),'hex'),auth.uid()) returning id into invite_id;
 return jsonb_build_object('id',invite_id,'token',secret,'expires_at',now()+interval '7 days');
end $$;

create function public.ac1899_fan_accept(p_token text) returns void
language plpgsql security definer set search_path=public,extensions as $$
declare invitation public.ac1899_fan_invites; address text;
begin
 if auth.uid() is null then raise exception 'Accedi con la mail invitata'; end if;
 select lower(email) into address from auth.users where id=auth.uid() and email_confirmed_at is not null;
 if address is null then raise exception 'Conferma prima la tua email'; end if;
 if p_token is null or p_token !~ '^[a-f0-9]{64}$' then raise exception 'Invito non valido'; end if;
 select * into invitation from public.ac1899_fan_invites where token_hash=encode(extensions.digest(p_token,'sha256'),'hex') for update;
 if not found or invitation.revoked_at is not null or invitation.expires_at<=now() or invitation.accepted_at is not null
 then raise exception 'Invito scaduto, revocato o già utilizzato. Chiedi un nuovo invito a Rabdo'; end if;
 if invitation.email<>address then raise exception 'Questo invito è destinato a un’altra email. Accedi con la mail invitata'; end if;
 insert into public.ac1899_fan_contributors(user_id,author_name,active) values(auth.uid(),invitation.author_name,true)
 on conflict(user_id) do update set author_name=excluded.author_name,active=true;
 update public.ac1899_fan_invites set accepted_at=now() where id=invitation.id;
end $$;

create function public.ac1899_fan_save(p_id uuid,p_version integer,p_title text,p_summary text,p_body text,p_image_url text,p_submit boolean)
returns public.ac1899_fan_articles language plpgsql security definer set search_path=public as $$
declare article public.ac1899_fan_articles; result public.ac1899_fan_articles;
begin
 -- Serialize with revocation to prevent a revoked contributor saving concurrently.
 perform 1 from public.ac1899_fan_contributors where user_id=auth.uid() and active for update;
 if not found then raise exception 'Scrittura riservata ai tifosi invitati da Rabdo'; end if;
 if p_title is null or p_summary is null or p_body is null or p_image_url is null or p_submit is null
 or char_length(trim(p_title))>160 or char_length(trim(p_summary))>350 or char_length(p_body)>30000
 or char_length(p_image_url)>2000 or (p_image_url<>'' and p_image_url !~ '^https://[^/@[:space:]]+/')
 then raise exception 'Controlla i campi e il link HTTPS della foto'; end if;
 if p_submit and (char_length(trim(p_title))<5 or char_length(trim(p_body))<100) then raise exception 'Per inviare servono titolo (almeno 5 caratteri) e articolo (almeno 100 caratteri)'; end if;
 if p_id is not null then
  select * into article from public.ac1899_fan_articles where id=p_id and author_id=auth.uid() for update;
  if not found or article.status not in ('draft','changes_requested') then raise exception 'Articolo non modificabile: attendi la revisione di Rabdo'; end if;
  if article.version<>p_version or p_version is null then raise exception 'La bozza è cambiata. Ricarica prima di salvare'; end if;
  update public.ac1899_fan_articles set title=trim(p_title),summary=trim(p_summary),body=trim(p_body),image_url=trim(p_image_url),
   status=case when p_submit then 'pending' else 'draft' end,version=version+1,updated_at=now(),
   submitted_at=case when p_submit then now() else submitted_at end
   where id=p_id returning * into result;
 else
  insert into public.ac1899_fan_articles(author_id,title,summary,body,image_url,status,submitted_at)
  values(auth.uid(),trim(p_title),trim(p_summary),trim(p_body),trim(p_image_url),case when p_submit then 'pending' else 'draft' end,case when p_submit then now() else null end) returning * into result;
 end if;
 return result;
end $$;

create function public.ac1899_fan_review(p_id uuid,p_version integer,p_action text,p_note text default '')
returns void language plpgsql security definer set search_path=public as $$
declare article public.ac1899_fan_articles;
begin
 if auth.uid() is null or not public.ac1899_is_admin() then raise exception 'Solo Rabdo può approvare gli articoli'; end if;
 if p_action is null or p_action not in ('publish','changes','withdraw') or p_note is null or char_length(p_note)>2000 then raise exception 'Revisione non valida'; end if;
 select * into article from public.ac1899_fan_articles where id=p_id for update;
 if not found or p_version is null or article.version<>p_version then raise exception 'Articolo aggiornato: ricarica prima di approvare'; end if;
 if p_action in ('publish','changes') and article.status<>'pending' then raise exception 'Solo gli articoli inviati possono essere revisionati'; end if;
 if p_action='withdraw' and article.status<>'published' then raise exception 'Articolo non pubblicato'; end if;
 if p_action='publish' and not exists(select 1 from public.ac1899_fan_contributors where user_id=article.author_id and active)
 then raise exception 'Autore non più abilitato'; end if;
 update public.ac1899_fan_articles set status=case when p_action='publish' then 'published' else 'changes_requested' end,
 review_note=trim(p_note),reviewed_by=auth.uid(),updated_at=now(),version=version+1,
 published_at=case when p_action='publish' then now() else null end where id=p_id;
end $$;

create function public.ac1899_fan_revoke(p_invite_id uuid default null,p_user_id uuid default null) returns void
language plpgsql security definer set search_path=public as $$
begin
 if auth.uid() is null or not public.ac1899_is_admin() then raise exception 'Accesso riservato a Rabdo'; end if;
 if p_invite_id is not null then update public.ac1899_fan_invites set revoked_at=now() where id=p_invite_id; end if;
 if p_user_id is not null then
  update public.ac1899_fan_contributors set active=false where user_id=p_user_id;
  update public.ac1899_fan_invites set revoked_at=now() where email=(select lower(email) from auth.users where id=p_user_id) and revoked_at is null;
 end if;
end $$;
revoke all on function public.ac1899_fan_invite(text,text),public.ac1899_fan_accept(text),public.ac1899_fan_save(uuid,integer,text,text,text,text,boolean),public.ac1899_fan_review(uuid,integer,text,text),public.ac1899_fan_revoke(uuid,uuid) from public,anon;
grant execute on function public.ac1899_fan_invite(text,text),public.ac1899_fan_accept(text),public.ac1899_fan_save(uuid,integer,text,text,text,text,boolean),public.ac1899_fan_review(uuid,integer,text,text),public.ac1899_fan_revoke(uuid,uuid) to authenticated;
