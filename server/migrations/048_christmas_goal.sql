-- Community goals the API sums over every stored save (server/src/communityGoals.ts): Natal 2026's Meta da
-- comunidade (`natal2026`, the presents of every account, each up to a cap). `total` is the highest sum ever seen, so
-- a stage once reached stays reached (a ban or a reset save can lower the live sum); `community_goal_stages` keeps
-- when each stage was first reached. A push vouches for the stages' gifts from `total` (one row read), never from a
-- fresh sum. Only adds, so the previous API keeps working during a rollout.
create table if not exists community_goals (
  goal text primary key,
  total bigint not null default 0 check (total >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists community_goal_stages (
  goal text not null references community_goals (goal) on delete cascade,
  stage integer not null check (stage > 0),
  reached_at timestamptz not null default now(),
  primary key (goal, stage)
);

-- Furniture bought with Natal's presents at Delibird's stall (`POST /christmas/stall/furniture`): out of the stored
-- save's presents, like `coins` out of its wallet.
alter table furniture_buys drop constraint if exists furniture_buys_pay_check;
alter table furniture_buys add constraint furniture_buys_pay_check check (pay in ('gems', 'coins', 'presents'));

-- Like every table: RLS on and no grants for Supabase's Data API roles (they exist only on Supabase).
alter table community_goals enable row level security;
alter table community_goal_stages enable row level security;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on table community_goals, community_goal_stages from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke all on table community_goals, community_goal_stages from authenticated;
  end if;
end
$$;
