-- もぐマップ スタンプ：コミュニティID（UW.ID）＋あいことばでログイン／ゲストの紹介者
-- 新しい表1つと関数を足すだけ。今あるスタンプ・参加者のデータは変更しません。

-- ゲストの紹介者（だれに紹介されたか）
create table if not exists public.mogu_referrals (
  participant_id uuid primary key references public.rally_participants(id) on delete cascade,
  referrer_name  text not null,
  created_at     timestamptz not null default now()
);
alter table public.mogu_referrals enable row level security;
revoke all on public.mogu_referrals from anon, authenticated;

-- UW.ID の書き方のゆれをそろえる（"UW-90453" と "90453" を同じにする）
create or replace function public.mogu_norm_uw(p text)
returns text language sql immutable set search_path = public as $$
  select regexp_replace(regexp_replace(upper(coalesce(p,'')), '[^0-9A-Z]', '', 'g'), '^UW', '')
$$;

-- コミュニティID＋あいことばでログイン
-- 同じUW.IDで何度か登録されている場合は、あいことばが合う中でスタンプが一番多い参加者に入る
-- 返す message：'ok' / 'not_registered'（あいことばが決まっている登録がない）/ まちがい・ロックの文
create or replace function public.mogu_login_uw(p_uw_id text, p_pin text)
returns table (ok boolean, message text, participant_id text, participant_token text, nickname text, entry_id text, uw_id text)
language plpgsql security definer set search_path = public as $$
declare v_norm text := public.mogu_norm_uw(p_uw_id); r record; v_found boolean := false;
begin
  if v_norm = '' then return query select false, 'コミュニティIDを入れてください', null::text, null::text, null::text, null::text, null::text; return; end if;
  if public.mogu_guard_locked('uwlogin', v_norm) then
    return query select false, 'まちがいが多いので、15分ほどしてからもう一度試してください', null::text, null::text, null::text, null::text, null::text; return;
  end if;
  for r in
    select l.participant_id pid, l.participant_token tok, l.entry_id eid, l.salt, l.pin_hash, rp.nickname nick, rp.uw_id uw,
           (select count(*) from public.participant_stamps ps where ps.participant_id = rp.id) n
      from public.mogu_logins l join public.rally_participants rp on rp.id::text = l.participant_id
     where public.mogu_norm_uw(rp.uw_id) = v_norm
     order by n desc, rp.created_at
  loop
    v_found := true;
    if r.pin_hash = encode(sha256(convert_to(r.salt || coalesce(p_pin,''), 'UTF8')), 'hex') then
      perform public.mogu_guard_clear('uwlogin', v_norm);
      return query select true, 'ok'::text, r.pid, r.tok, r.nick, r.eid, r.uw; return;
    end if;
  end loop;
  if not v_found then
    -- 'no_pin'：このIDで登録はあるが、あいことばが未設定（前のスマホで決めてもらう）
    return query select false, case when exists (select 1 from public.rally_participants rp where public.mogu_norm_uw(rp.uw_id) = v_norm)
      then 'no_pin' else 'not_registered' end::text, null::text, null::text, null::text, null::text, null::text; return;
  end if;
  perform public.mogu_guard_fail('uwlogin', v_norm, 5, 15);
  perform pg_sleep(0.4);
  return query select false, 'コミュニティIDかあいことばがちがいます', null::text, null::text, null::text, null::text, null::text;
end $$;

-- ゲストの紹介者を記録（本人だけ）
create or replace function public.mogu_set_referrer(p_participant_id uuid, p_participant_token uuid, p_name text)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_name text := left(btrim(coalesce(p_name,'')), 40);
begin
  if not exists (select 1 from public.rally_participants where id = p_participant_id and participant_token = p_participant_token) then
    raise exception '参加情報を確認できません';
  end if;
  if v_name = '' then delete from public.mogu_referrals where participant_id = p_participant_id; return true; end if;
  insert into public.mogu_referrals(participant_id, referrer_name) values (p_participant_id, v_name)
  on conflict (participant_id) do update set referrer_name = excluded.referrer_name;
  return true;
end $$;

-- 主催者：会員／ゲストの人数と、紹介者ランキング
create or replace function public.mogu_admin_referrals(p_admin_pin text)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public.verify_organizer_pin(p_admin_pin) then raise exception '主催者PINが違います'; end if;
  return jsonb_build_object(
    'members', (select count(*) from public.rally_participants where coalesce(uw_id,'') <> ''),
    'guests',  (select count(*) from public.rally_participants where coalesce(uw_id,'') = ''),
    'referred',(select count(*) from public.mogu_referrals),
    'ranking', coalesce((select jsonb_agg(x) from (
        select jsonb_build_object('name', min(r.referrer_name), 'people', count(*),
               'stamps', sum((select count(*) from public.participant_stamps ps where ps.participant_id = r.participant_id))) x
          from public.mogu_referrals r group by lower(btrim(r.referrer_name)) order by count(*) desc limit 20) q), '[]'::jsonb));
end $$;

grant execute on function public.mogu_login_uw(text, text) to anon, authenticated;
grant execute on function public.mogu_set_referrer(uuid, uuid, text) to anon, authenticated;
grant execute on function public.mogu_admin_referrals(text) to anon, authenticated;
notify pgrst, 'reload schema';
