-- Keep the public profile email in sync when Supabase Auth verifies a change.
drop trigger on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert or update of email on auth.users
  for each row execute function public.handle_new_user();

create unique index profiles_email_unique_idx on public.profiles (lower(email));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'profile-photos',
  'profile-photos',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

insert into public.bytes (
  title, summary, example, category, date_published,
  quiz_question, quiz_options, quiz_correct_answer, tags
)
values
  (
    'Make the next step easy to start',
    'A plan tied to a specific cue is easier to act on than a vague goal. Naming the moment and the next step reduces the friction of getting started.',
    'Instead of saying “I’ll read more,” choose “After I make tea at 8 p.m., I’ll read two pages.” The cue makes the intention easier to remember.',
    'Habits', now() - interval '2 days',
    'Which plan connects an action to a clear cue?',
    array['Read whenever I have time', 'After tea, read two pages', 'Read a whole book tonight'],
    'After tea, read two pages', array['planning', 'consistency']
  ),
  (
    'Give new ideas room to stick',
    'Spacing short practice sessions over several days helps ideas stay available longer than cramming them into one long session. Return to a topic before it feels completely familiar.',
    'Review a new idea for five minutes tomorrow, again in three days, and once more next week. Each return gives your memory another chance to retrieve it.',
    'Learning', now() - interval '1 day',
    'Which schedule gives a new idea more spaced practice?',
    array['One long session tonight', 'A short review today and later this week', 'Wait until the exam'],
    'A short review today and later this week', array['memory', 'learning']
  ),
  (
    'Name what you are feeling',
    'Putting a feeling into a few words can create a moment of distance from it. That pause may help you notice what you need before choosing how to respond.',
    'Instead of “Everything is going wrong,” try “I’m feeling overwhelmed because this deadline is close.” Then pick one next step you can finish.',
    'Reflection', now(),
    'What is a useful first step when a feeling feels overwhelming?',
    array['Ignore it completely', 'Name the feeling and its trigger', 'Solve every problem at once'],
    'Name the feeling and its trigger', array['reflection', 'emotions']
  );

create policy "Users can upload their own profile photos"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Users can remove their own profile photos"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
