-- Haber Var · e-posta bildirimlerini türüne göre kapatma
-- profiles.email_off: kişinin almak istemediği türler (yeni sayı, hatırlatma, gazete yayında).
-- Boşsa hepsi gelir; bütün e-postaları kapatan email_opt_in anahtarı olduğu gibi kalır.
-- Var olan veri değişmez; tekrar çalıştırmak sorun olmaz.

alter table public.profiles
  add column if not exists email_off text[] not null default '{}';

alter table public.profiles drop constraint if exists profiles_email_off_check;
alter table public.profiles add constraint profiles_email_off_check
  check (email_off <@ array['issue_open', 'reminder', 'published']::text[] and cardinality(email_off) <= 3);
