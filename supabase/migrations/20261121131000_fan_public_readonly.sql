-- Explicit privileges override project-wide default grants on new views.
revoke all on public.ac1899_fan_published from anon,authenticated;
grant select on public.ac1899_fan_published to anon,authenticated;
create index ac1899_fan_articles_author on public.ac1899_fan_articles(author_id,updated_at desc);
alter table public.ac1899_fan_articles add constraint fan_submitted_content check(status='draft' or (char_length(trim(title))>=5 and char_length(trim(body))>=100));
