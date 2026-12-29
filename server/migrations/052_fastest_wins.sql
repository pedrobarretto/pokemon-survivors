-- The fastest win boards (WAV-274, `ranked` and `winLines` in server/src/ranking.ts). Only adds, so the previous API and
-- verifier keep working during a rollout.
--   won: the run's clock when Mewtwo fell, as the verifier's re-simulation read it. Never the game's word: the boards rank only this.
--   won_said: what the game said it was, while the run waits for that check. It only decides which replays are worth checking.
-- Both are null on every run from before: a checked run's replay is gone, so its win can't be timed.
alter table runs
  add column if not exists won double precision,
  add column if not exists won_said double precision;

-- What those boards read (`won is not null`), and what a new win is placed against (either one). Small: only wins checked or waiting.
-- Building it reads the whole table and blocks writes to `runs` until this transaction ends, so on a big table make it beforehand,
-- by hand (server/README.md, "Indexes on big tables"): this file then finds it there and builds nothing.
create index if not exists runs_wins on runs (mode, difficulty, started_at) include (user_id, won, id)
  where won is not null or won_said is not null;
