-- The pledge's tier a Patreon charge's gems (`donations.gems`) were counted by, written by the API since Natal 2026's
-- `GEM_PATREON`. Null on a charge recorded before it, whose gems are the amounts of then (550, 1200, 2600): the amount
-- alone can't tell them apart (1,200 was Gold's and is now Supporter's). Read by the top-up run by hand
-- (`src/patreonTopUp.ts`). It pays nothing by itself.
alter table donations add column gems_tier text;
