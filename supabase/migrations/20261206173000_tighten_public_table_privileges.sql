-- These functions are only needed by table triggers, never by client RPC calls.
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.set_updated_at() from public, anon, authenticated;

-- Replace any project-level default grants with the minimum needed by the app.
revoke all on table
  public.profiles,
  public.bytes,
  public.bookmarks,
  public.streaks,
  public.byte_progress
from public, anon, authenticated;

grant select on public.bytes to anon, authenticated;
grant select on public.profiles, public.bookmarks, public.streaks, public.byte_progress to authenticated;
grant insert, delete on public.bookmarks to authenticated;
grant insert, update on public.streaks, public.byte_progress to authenticated;
grant update (first_name, last_name, phone, profile_picture) on public.profiles to authenticated;
grant insert, update, delete on public.bytes to authenticated;

create index bookmarks_byte_id_idx on public.bookmarks (byte_id);
create index byte_progress_byte_id_idx on public.byte_progress (byte_id);
