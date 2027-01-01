-- The four-argument RPC checks that the owner is the signed-in user.
drop function if exists public.save_orbital_slot(integer, integer, text);
