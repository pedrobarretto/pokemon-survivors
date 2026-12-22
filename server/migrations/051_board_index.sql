-- The solo boards read from an index alone (`ranked` and `standingOf` in server/src/ranking.ts). `runs_mode_period` found a
-- period's runs but not what ranks them, so a board fetched every one from the table: tens of thousands of scattered pages for
-- a season. `runs_board` takes its place (same keys) and carries the columns a board ranks by; its predicate is the runs that
-- count on the boards (`counts` in ranking.ts repeats it).
--
-- Building it blocks writes to `runs` (never reads) until this transaction ends, so on a big table make it beforehand, by hand
-- and outside a transaction (server/README.md, "Indexes on big tables"): this file then finds it there and builds nothing.
create index if not exists runs_board on runs (mode, difficulty, started_at) include (user_id, survived, id, starter)
  where finished_at is not null and verified is not false and not unlisted;
drop index if exists runs_mode_period;
