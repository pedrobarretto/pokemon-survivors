-- Natal 2026's Guerra de Neve (src/data/minigames.ts `GAME_PRESENTS`, POST /realm/game/claim): the event's presents a
-- mini game paid an account on a Brasília day, beside its ₽ (`paid`), for the game's daily cap of presents.
-- Only adds, so the previous API keeps working during a rollout (`if not exists`: another mini game of the event may add the same column).
alter table realm_game_days add column if not exists presents integer not null default 0 check (presents >= 0);
