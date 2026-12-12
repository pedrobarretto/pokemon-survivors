-- Natal 2026's Chalé do Delibird (src/data/chaletGifts.ts, src/game/chaletGifts.ts, server/src/christmasGifts.ts).
-- Only adds, so the previous API keeps working during a rollout.

-- Every present an account opened: the box (b01…b14, or golden) and the Brasília day it was opened on.
create table christmas_gifts (
  user_id text not null references users (id) on delete cascade,
  box text not null,
  day date not null,
  opened_at timestamptz not null default now(),
  primary key (user_id, box)
);
-- One wrapped box a day per account (the golden one doesn't count as the day's).
create unique index christmas_gifts_daily on christmas_gifts (user_id, day) where box <> 'golden';

-- Like every table: RLS on and no grants for Supabase's Data API roles (they exist only on Supabase).
alter table christmas_gifts enable row level security;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on table christmas_gifts from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke all on table christmas_gifts from authenticated;
  end if;
end
$$;
