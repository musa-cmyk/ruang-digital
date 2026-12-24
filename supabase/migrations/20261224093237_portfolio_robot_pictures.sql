-- RUANG DIGITAL — Portfolio: Android works, and pictures shipped with the website by the photo robot (karya/README.md)
-- Uploaded pictures keep their random names; robot pictures are named after the app.

alter table public.portfolio_items drop constraint portfolio_items_category_check;
alter table public.portfolio_items add constraint portfolio_items_category_check check (category in ('website', 'kasir', 'sekolah', 'template', 'android'));

alter table public.portfolio_items drop constraint portfolio_items_image_path_check;
alter table public.portfolio_items add constraint portfolio_items_image_path_check
  check (image_path ~ '^([0-9a-f-]{36}\.(webp|jpg|png)|karya/[a-z0-9][a-z0-9-]{0,59}\.webp)$');
