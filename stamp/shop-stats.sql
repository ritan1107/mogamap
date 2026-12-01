-- もぐマップ スタンプ：お店用の集計（見るだけ。データは変更しません）
-- お店のPIN（または主催者PIN）が正しいときだけ、そのお店の数字を返します。
create or replace function public.mogu_shop_stats(p_shop_id uuid, p_pin text, p_scope text default 'all')
returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_from timestamptz := '-infinity'; v_to timestamptz := 'infinity'; per public.mogu_rally_period%rowtype; r jsonb; v_name text;
begin
  if public.mogu_guard_locked('shop', p_shop_id::text) then raise exception 'まちがいが続いたため、15分ほどロックしています'; end if;
  if not public.mogu_shop_pin_ok(p_shop_id, p_pin) then raise exception 'PINがちがいます'; end if;
  select name into v_name from public.shops where id = p_shop_id;
  select * into per from public.mogu_rally_period where id;
  if p_scope = 'period' then v_from := coalesce(per.starts_at,'-infinity'); v_to := coalesce(per.ends_at,'infinity'); end if;

  with st as (   -- 対象期間の全スタンプ（人ごとの順番つき）
    select ps.participant_id, ps.shop_id, ps.stamped_at, coalesce(ps.grant_method,'onsite') gm,
           row_number() over (partition by ps.participant_id order by ps.stamped_at) nth
      from public.participant_stamps ps where ps.stamped_at >= v_from and ps.stamped_at <= v_to
  ), me as (select * from st where shop_id = p_shop_id),
  rally as (select s.id, s.name from public.shops s where s.is_published and s.stamp_rally_enabled),
  per_shop as (select r.id, count(st.participant_id) n from rally r left join st on st.shop_id = r.id group by r.id),
  jst as (select (now() at time zone 'Asia/Tokyo')::date today)
  select jsonb_build_object(
    'generated_at', now(), 'scope', p_scope, 'shop_name', v_name,
    'period', jsonb_build_object('starts_at', per.starts_at, 'ends_at', per.ends_at),
    'totals', jsonb_build_object(
      'stamps',  (select count(*) from me),
      'today',   (select count(*) from me, jst where (stamped_at at time zone 'Asia/Tokyo')::date = jst.today),
      'week',    (select count(*) from me where stamped_at > now() - interval '7 days'),
      'month',   (select count(*) from me where stamped_at > now() - interval '30 days'),
      'onsite',  (select count(*) from me where gm = 'onsite'),
      'remote',  (select count(*) from me where gm <> 'onsite'),
      'first_here', (select count(*) from me where nth = 1),             -- このお店が1軒目（ここから参加が始まった）
      'gift_here',  (select count(*) from me where nth % 3 = 0),         -- このお店で3個そろって景品
      'went_on',    (select count(*) from me where exists (select 1 from st s2 where s2.participant_id = me.participant_id and s2.stamped_at > me.stamped_at)), -- ここの後、ほかのお店にも行った人
      'rank',       (select 1 + count(*) from per_shop where n > (select count(*) from me)),
      'rally_shops',(select count(*) from rally),
      'avg_shop',   (select round(avg(n)::numeric,1) from per_shop),
      'all_people', (select count(distinct participant_id) from st)
    ),
    'also', coalesce((   -- ここに来た人が、ほかに行ったお店（コラボ・紹介のヒント）
      select jsonb_agg(x) from (
        select jsonb_build_object('name', s.name, 'people', count(distinct st.participant_id)) x
          from st join public.shops s on s.id = st.shop_id
         where st.shop_id <> p_shop_id and st.participant_id in (select participant_id from me)
         group by s.id, s.name order by count(distinct st.participant_id) desc, s.name limit 5) q), '[]'::jsonb),
    'daily', coalesce((
      select jsonb_agg(jsonb_build_object('date', d::date, 'n',
               (select count(*) from me where (stamped_at at time zone 'Asia/Tokyo')::date = d::date)) order by d)
        from jst, generate_series(jst.today - 29, jst.today, interval '1 day') d), '[]'::jsonb),
    'weekday', (select jsonb_agg((select count(*) from me where extract(dow from stamped_at at time zone 'Asia/Tokyo') = w) order by w) from generate_series(0,6) w),
    'hours',   (select jsonb_agg((select count(*) from me where extract(hour from stamped_at at time zone 'Asia/Tokyo') = h) order by h) from generate_series(0,23) h),
    'recent', coalesce((
      select jsonb_agg(x) from (
        select jsonb_build_object('nickname', coalesce(nullif(rp.nickname,''),'（名前なし）'), 'at', me.stamped_at, 'gm', me.gm, 'nth', me.nth) x
          from me join public.rally_participants rp on rp.id = me.participant_id
         order by me.stamped_at desc limit 15) q), '[]'::jsonb)
  ) into r;
  return r;
end $$;

revoke all on function public.mogu_shop_stats(uuid, text, text) from public;
grant execute on function public.mogu_shop_stats(uuid, text, text) to anon, authenticated;
notify pgrst, 'reload schema';
