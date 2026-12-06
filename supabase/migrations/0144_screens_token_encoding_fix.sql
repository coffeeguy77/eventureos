-- 0144 — Screens: fix token default encoding for Postgres < 15.
-- Original 0143 used encode(…, 'base64url') which only exists on Postgres 15+. On older clusters any
-- insert into `screens` fails with "unrecognized encoding: base64url". Switch to hex (universally
-- supported) with 16 bytes = 32 hex chars, still unguessable.
--
-- Safe to run any time: it only replaces the default and backfills any NULL/invalid existing tokens.

alter table public.screens
  alter column token set default encode(extensions.gen_random_bytes(16), 'hex');

-- If any screens were created with a short/empty token somehow, give them a proper one.
update public.screens
   set token = encode(extensions.gen_random_bytes(16), 'hex')
 where token is null or length(token) < 6;
