-- Restrict reservation creation to the validated existing RPC functions.
-- No reservation rows, existing RPCs, SELECT permissions or status updates change.
REVOKE INSERT ON TABLE public.reservations FROM anon, authenticated, PUBLIC;
DO $block$
DECLARE columns_sql text;
BEGIN
  SELECT string_agg(quote_ident(attname), ', ' ORDER BY attnum)
    INTO columns_sql
    FROM pg_attribute
   WHERE attrelid = 'public.reservations'::regclass
     AND attnum > 0 AND NOT attisdropped;
  EXECUTE 'REVOKE INSERT (' || columns_sql ||
          ') ON TABLE public.reservations FROM anon, authenticated, PUBLIC';
  IF has_any_column_privilege('anon', 'public.reservations', 'INSERT')
     OR has_any_column_privilege('authenticated', 'public.reservations', 'INSERT') THEN
    RAISE EXCEPTION 'Reservation direct INSERT remains reachable; aborting';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
    WHERE n.nspname='public' AND p.proname='create_public_reservation'
      AND p.prosecdef AND pg_get_userbyid(p.proowner)='postgres'
      AND has_function_privilege('anon',p.oid,'EXECUTE')
      AND has_function_privilege('authenticated',p.oid,'EXECUTE')
  ) THEN
    RAISE EXCEPTION 'Validated public booking RPC is unavailable; aborting';
  END IF;
END
$block$;

-- Match the submitted conversation property to its actual reservation.
ALTER POLICY afra_conversation_start ON public.afra_conversations
WITH CHECK (
  guest_user_id = (SELECT auth.uid())
  AND EXISTS (
    SELECT 1 FROM public.reservations AS r
    JOIN public.properties AS p ON p.id=r.property_id
    WHERE r.id=afra_conversations.reservation_id
      AND r.property_id=afra_conversations.property_id
      AND r.guest_user_id=(SELECT auth.uid())
      AND p.owner_id=afra_conversations.owner_user_id
      AND r.status IN ('pending','confirmed')
      AND r.payment_status IN ('unpaid','receipt_submitted','paid')
  )
);
