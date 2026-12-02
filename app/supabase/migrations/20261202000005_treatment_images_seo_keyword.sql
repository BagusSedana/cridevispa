-- 005: treatment photos (admin reference) and article focus keyword (SEO assistant).
-- Treatment photos reuse the public 'article-images' bucket under the 'treatments/' prefix;
-- its existing admin-only write policies already cover that path.
alter table treatments add column if not exists image_url text;
alter table articles add column if not exists focus_keyword text;
