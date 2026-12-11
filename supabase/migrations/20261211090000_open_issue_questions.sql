-- Haber Var · devam eden bir sayıya soru ekleme
-- Yöneticiler, süre dolmadan, açık sayının sonuna yeni bir soru ekleyebilir (bir sayıda en fazla
-- 10 soru). Yazılmış yanıtlar ve verilmiş oylar olduğu gibi kalır. Veri değişmez; tekrar
-- çalıştırmak sorun olmaz.

-- p_question: {"text", "kind", "options", "source_id", "save_to_bank"}. save_to_bank: kendi yazılan
-- soru grubun soru havuzuna da kaydedilir; aynı işlemde olduğu için ekleme olmazsa o da olmaz.
create or replace function public.add_issue_question(p_issue_id uuid, p_question jsonb)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  v_issue public.issues;
  v_count int;
  v_position int;
  v_kind text := coalesce(nullif(p_question ->> 'kind', ''), 'text');
  v_text text := trim(p_question ->> 'text');
  v_options jsonb := case when v_kind = 'poll' then p_question -> 'options' end;
  v_source uuid := nullif(p_question ->> 'source_id', '')::uuid;
  v_id uuid;
begin
  -- Sayının satırı kilitlenir: aynı anda eklenen iki soru aynı sırayı almaz, 10 sınırı aşılmaz.
  select * into v_issue from public.issues where id = p_issue_id for update;
  if not found or not public.is_admin(v_issue.group_id) then
    raise exception 'Sayı bulunamadı.';
  end if;
  if v_issue.status <> 'open' or v_issue.deadline_at <= now() then
    raise exception 'Sadece devam eden bir sayıya soru eklenebilir.';
  end if;

  select count(*), coalesce(max(position) + 1, 0) into v_count, v_position
  from public.issue_questions where issue_id = p_issue_id;
  if v_count >= 10 then
    raise exception 'Bir sayıda 1 ile 10 arasında soru olmalı.';
  end if;

  if v_source is null and coalesce((p_question ->> 'save_to_bank')::boolean, false) then
    insert into public.question_bank (group_id, text, kind, options, created_by)
    values (v_issue.group_id, v_text, v_kind, v_options, auth.uid())
    returning id into v_source;
  end if;

  insert into public.issue_questions (issue_id, position, question_text, source_question_id, kind, options)
  values (p_issue_id, v_position, v_text, v_source, v_kind, v_options)
  returning id into v_id;
  return v_id;
end;
$$;

revoke execute on function public.add_issue_question(uuid, jsonb) from public, anon;
grant execute on function public.add_issue_question(uuid, jsonb) to authenticated;
