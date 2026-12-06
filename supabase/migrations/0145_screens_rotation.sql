-- 0145 — Screens: add a `rotate` field so staff can flip the image on the TV side without climbing a
-- ladder. 0° is normal, 90°/270° cover a landscape panel mounted vertically, 180° fixes an
-- upside-down mount.
--
-- Default is 0 for existing rows; portrait-oriented screens get 90 as a sensible default so a new
-- portrait screen "just works" when the TV is landscape-mounted but used vertically.

alter table public.screens
  add column if not exists rotate smallint not null default 0
    check (rotate in (0, 90, 180, 270));

-- Give existing portrait screens 90° as a sensible default — they were almost certainly set up on a
-- landscape panel rotated vertical.
update public.screens
   set rotate = 90
 where orientation = 'portrait' and rotate = 0;
