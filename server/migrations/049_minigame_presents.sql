-- Natal 2026's mini games at the Realm's winter stall (src/data/minigames.ts: Gelo Liso, Entrega Expressa) pay the
-- event's presents beside the ₽, each under a daily cap of its own (`presentsFor`, `presentsCapped`): what a game
-- paid an account in presents on a Brasília day, beside what it paid in ₽. Only adds a column with a default, so
-- the previous API keeps working during a rollout.
alter table realm_game_days add column if not exists presents integer not null default 0 check (presents >= 0);
