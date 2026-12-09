-- Joiner survey: one more question, "How many troops can you send in one
-- rally?" (the player's deployment capacity, as the game shows it when they
-- join a rally), and whether they plan to use the game's +20 % deployment
-- capacity buff, which lasts 12 hours (the +10 % buff and pet skills last 2
-- hours, not a whole battle, so they aren't asked). The council's battle
-- groups use the two as the most a player is asked to send.
--
--   * kvk_joiner_responses.march_capacity  a whole number of troops, or null:
--                                          an answer from before the question,
--                                          or "I can't play", which isn't asked.
--   * kvk_joiner_responses.march_buff      0 or 20: the buff in percent the
--                                          player plans to use; 0 = none.
--
--   * kvk_joiner_responses.rally_capacity  a whole number of troops, or null:
--                                          the player can also lead a rally,
--                                          and this is what their rally holds
--                                          in the battle, every buff counted.
--                                          Null = not a rally leader.
--
--   Additive and idempotent. The code works before this lands: it reads the
--   rows with `*` and stores an answer without the columns while they are
--   missing.

alter table public.kvk_joiner_responses add column if not exists march_capacity integer;
alter table public.kvk_joiner_responses add column if not exists march_buff smallint not null default 0;
alter table public.kvk_joiner_responses add column if not exists rally_capacity integer;
