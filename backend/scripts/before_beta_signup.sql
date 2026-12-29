-- Install in the dedicated SkillSync Supabase project, then select this function
-- under Authentication > Hooks > Before User Created.
begin;
create or replace function public.skillsync_before_beta_signup(event jsonb)
returns jsonb language sql stable security invoker set search_path = ''
as $$
  select case when event #>> '{user,user_metadata,adult_beta_terms}' = '2026-12-22'
    then '{}'::jsonb
    else '{"error":{"http_code":403,"message":"Confirm adult eligibility and accept the SkillSync beta terms before registering."}}'::jsonb
  end
$$;
revoke all on function public.skillsync_before_beta_signup(jsonb) from public, anon, authenticated;
grant usage on schema public to supabase_auth_admin;
grant execute on function public.skillsync_before_beta_signup(jsonb) to supabase_auth_admin;
commit;
