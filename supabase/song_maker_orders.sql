-- 학생 주문서를 24시간 보관하고 구글로 로그인한 담당 선생님만 조회하고 관리하도록 설정한다.
create table public.song_maker_orders (
  id uuid primary key,
  created_at timestamptz not null default now(),
  room text not null check (room ~ '^[0-9A-Za-z가-힣_-]{1,20}$'),
  artist text not null check (length(trim(artist)) between 1 and 12),
  title text not null check (length(trim(title)) between 1 and 100),
  mood text not null check (length(mood) between 1 and 40),
  genre text not null check (length(genre) between 1 and 40),
  inst text[] not null check (cardinality(inst) between 1 and 2 and array_ndims(inst)=1 and array_position(inst,null) is null and length(array_to_string(inst,',')) <= 100),
  voice text not null check (length(voice) between 1 and 80),
  style text not null check (length(style) between 1 and 1000),
  lyrics text not null check (length(lyrics) between 1 and 3000),
  gemini text not null check (length(gemini) between 1 and 6000),
  done boolean not null default false
);
create index song_maker_orders_created_at on public.song_maker_orders(created_at);
alter table public.song_maker_orders enable row level security;
revoke all on public.song_maker_orders from public, anon, authenticated;
grant insert(id,room,artist,title,mood,genre,inst,voice,style,lyrics,gemini)
  on public.song_maker_orders to anon, authenticated;
grant select, update(done), delete on public.song_maker_orders to authenticated;

do $setup$
declare teacher_id uuid;
begin
  select i.user_id into strict teacher_id from auth.identities i
  where i.provider='google' and lower(i.identity_data->>'email')='egibynote105g@gmail.com'
    and i.identity_data->>'email_verified'='true';
  execute format($ddl$
    create function public.song_maker_is_teacher() returns boolean
    language sql stable security invoker set search_path = '' as $fn$
      select coalesce(
        auth.uid()=%L::uuid and lower(auth.jwt()->>'email')='egibynote105g@gmail.com'
        and auth.jwt()->'app_metadata'->'providers'='["google"]'::jsonb
        and auth.jwt()->'amr' @> '[{"method":"oauth"}]'::jsonb, false)
    $fn$ $ddl$, teacher_id);
end $setup$;
revoke all on function public.song_maker_is_teacher() from public, anon;
grant execute on function public.song_maker_is_teacher() to authenticated;

create policy song_submit on public.song_maker_orders for insert to anon, authenticated with check (done=false and created_at=now());
create policy song_teacher_read on public.song_maker_orders for select to authenticated
using ((select public.song_maker_is_teacher()) and created_at > now() - interval '24 hours');
create policy song_teacher_mark on public.song_maker_orders for update to authenticated
using ((select public.song_maker_is_teacher()) and created_at > now() - interval '24 hours')
with check ((select public.song_maker_is_teacher()) and created_at > now() - interval '24 hours');
create policy song_teacher_delete on public.song_maker_orders for delete to authenticated
using ((select public.song_maker_is_teacher()) and created_at > now() - interval '24 hours');
select cron.schedule('song-maker-remove-expired','* * * * *',
  $$delete from public.song_maker_orders where created_at <= now() - interval '24 hours'$$);
