-- Joiner survey: one more question, "Do you have Alliance Auto-Help?" (it
-- comes with the game's Ultra Value Monthly Card and helps allies by itself
-- while the player is online, which shortens their healing in a battle).
--
--   * kvk_joiner_responses.auto_help  true / false as the player answered.
--                                     An answer from before the question
--                                     counts as "no" (the owner's call, Dec
--                                     2026: no third state to manage), and so
--                                     does "I can't play", which isn't asked.
--
--   Additive and idempotent. The code works before this lands: it reads the
--   rows with `*` and stores an answer without the column while it is missing.

alter table public.kvk_joiner_responses add column if not exists auto_help boolean not null default false;
