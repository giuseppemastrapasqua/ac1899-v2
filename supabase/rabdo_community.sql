-- RABDO Community: additive only; all write access is server-side.
begin;
create table if not exists public.rabdo_polls (
  id text primary key check (char_length(id) between 2 and 100),
  question text not null check (char_length(question) between 5 and 240),
  options text[] not null check (cardinality(options) between 2 and 5),
  video_url text,
  opens_at timestamptz not null default now(),
  closes_at timestamptz not null,
  created_at timestamptz not null default now(),
  check (closes_at > opens_at)
);
create table if not exists public.rabdo_poll_votes (
  poll_id text not null references public.rabdo_polls(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  choice integer not null check (choice between 0 and 4),
  created_at timestamptz not null default now(),
  primary key (poll_id,user_id)
);
create table if not exists public.rabdo_predictions (
  match_id text not null check (char_length(match_id) between 1 and 80),
  user_id uuid not null references auth.users(id) on delete cascade,
  kickoff timestamptz not null,
  home_goals smallint not null check(home_goals between 0 and 20),
  away_goals smallint not null check(away_goals between 0 and 20),
  created_at timestamptz not null default now(),
  primary key(match_id,user_id),
  check (created_at < kickoff)
);
create table if not exists public.rabdo_questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  question text not null check (char_length(question) between 10 and 500),
  status text not null default 'new' check(status in ('new','read','selected')),
  created_at timestamptz not null default now()
);
create index if not exists rabdo_questions_user_date on public.rabdo_questions(user_id,created_at desc);
create index if not exists rabdo_predictions_user on public.rabdo_predictions(user_id);
create index if not exists rabdo_poll_votes_user on public.rabdo_poll_votes(user_id);
alter table public.rabdo_polls enable row level security;
alter table public.rabdo_poll_votes enable row level security;
alter table public.rabdo_predictions enable row level security;
alter table public.rabdo_questions enable row level security;
revoke all on public.rabdo_polls,public.rabdo_poll_votes,public.rabdo_predictions,public.rabdo_questions from public,anon,authenticated;
grant select,insert,update,delete on public.rabdo_polls,public.rabdo_poll_votes,public.rabdo_predictions,public.rabdo_questions to service_role;
create or replace view public.rabdo_poll_totals with (security_invoker=true) as
select poll_id, choice, count(*)::integer as votes from public.rabdo_poll_votes group by poll_id, choice;
create or replace view public.rabdo_prediction_leaderboard with (security_invoker=true) as
with results as (
  select distinct on (m->>'id')
    m->>'id' as match_id,
    (m->>'homeGoals')::integer as hg,
    (m->>'awayGoals')::integer as ag
  from public.ac1899_sport_snapshot s,
       lateral jsonb_array_elements(coalesce(s.payload->'matches','[]'::jsonb)) m
  where s.id='serie-a-2026' and m->>'finished'='true'
    and jsonb_typeof(m->'homeGoals')='number' and jsonb_typeof(m->'awayGoals')='number'
  order by m->>'id'
), scored as (
  select p.user_id,
    case when p.home_goals=r.hg and p.away_goals=r.ag then 3
         when sign(p.home_goals-p.away_goals)=sign(r.hg-r.ag) then 1 else 0 end as points,
    case when p.home_goals=r.hg and p.away_goals=r.ag then 1 else 0 end as exact
  from public.rabdo_predictions p join results r on r.match_id=p.match_id
)
select cp.nickname, sum(scored.points)::integer as points, sum(scored.exact)::integer as exact, count(*)::integer as played
from scored join public.community_profiles cp on cp.id=scored.user_id
group by scored.user_id, cp.nickname;
revoke all on public.rabdo_poll_totals,public.rabdo_prediction_leaderboard from public,anon,authenticated;
grant select on public.rabdo_poll_totals,public.rabdo_prediction_leaderboard to service_role;
insert into public.rabdo_polls(id,question,options,video_url,opens_at,closes_at)
values ('ep3-27-varela-diallo','Se il Milan potesse fare un solo grande investimento, chi sceglieresti?',array['Gustavo Varela','Amad Diallo','Un difensore'],'https://youtu.be/-VJUfdacnvA','2027-01-02T00:00:00+01:00','2027-01-05T00:00:00+01:00')
on conflict(id) do nothing;
commit;
