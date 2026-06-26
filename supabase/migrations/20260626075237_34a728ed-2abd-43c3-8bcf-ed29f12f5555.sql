
ALTER FUNCTION public.touch_updated_at() SET search_path = public;
REVOKE EXECUTE ON FUNCTION public.match_chunks(vector, int, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.match_chunks(vector, int, uuid) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
