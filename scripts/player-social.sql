create table public.ac1899_player_social (
 id uuid primary key default gen_random_uuid(),
 player text not null check(char_length(player) between 3 and 80),
 handle text not null default '' check(char_length(handle)<=80),
 title text not null check(char_length(title) between 8 and 160),
 context text not null check(char_length(context) between 20 and 1800),
 platform text not null check(platform in ('Instagram','X','Facebook','TikTok')),
 url text not null unique check(url ~ '^https://(www[.])?(instagram[.]com|x[.]com|facebook[.]com|tiktok[.]com)/'),
 post_date date,
 status text not null default 'draft' check(status in ('draft','published')),
 featured boolean not null default false,
 verified boolean not null default false,
 published_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check(status <> 'published' or (verified and published_at is not null))
);
alter table public.ac1899_player_social enable row level security;
grant select on public.ac1899_player_social to anon, authenticated;
grant insert, update on public.ac1899_player_social to authenticated;
create policy "Published player posts are public" on public.ac1899_player_social for select to anon, authenticated
 using(status='published' and verified and published_at<=now());
create policy "Editors read player posts" on public.ac1899_player_social for select to authenticated using(public.ac1899_is_admin());
create policy "Editors insert player posts" on public.ac1899_player_social for insert to authenticated with check(public.ac1899_is_admin());
create policy "Editors update player posts" on public.ac1899_player_social for update to authenticated using(public.ac1899_is_admin()) with check(public.ac1899_is_admin());
create index ac1899_player_social_publication on public.ac1899_player_social(published_at desc) where status='published';
create index ac1899_player_social_player on public.ac1899_player_social(player);
