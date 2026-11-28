alter table public.ac1899_news_queue
  add column if not exists publication_checked_at timestamptz,
  add column if not exists publication_outcome text;
