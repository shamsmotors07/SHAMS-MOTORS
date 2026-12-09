-- SHAMS MOTORS: run this entire file once in Supabase Dashboard > SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.vehicles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null,
  model text not null,
  price numeric(14,2) not null check (price > 0),
  year integer not null,
  location text not null,
  phone text not null,
  details text default '',
  photos jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.vehicles enable row level security;

drop policy if exists "Vehicles are viewable by everyone" on public.vehicles;
create policy "Vehicles are viewable by everyone"
on public.vehicles for select using (true);

drop policy if exists "Signed-in users can add their own vehicles" on public.vehicles;
create policy "Signed-in users can add their own vehicles"
on public.vehicles for insert to authenticated
with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own vehicles" on public.vehicles;
create policy "Users can delete their own vehicles"
on public.vehicles for delete to authenticated
using (auth.uid() = user_id);

drop policy if exists "Users can update their own vehicles" on public.vehicles;
create policy "Users can update their own vehicles"
on public.vehicles for update to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

-- Public vehicle photos. Uploads are restricted to a folder named with the user's auth UID.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('vehicle-photos', 'vehicle-photos', true, 5242880, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set public = true, file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif'];

drop policy if exists "Vehicle photos are publicly viewable" on storage.objects;
create policy "Vehicle photos are publicly viewable"
on storage.objects for select
using (bucket_id = 'vehicle-photos');

drop policy if exists "Users upload photos into their own folder" on storage.objects;
create policy "Users upload photos into their own folder"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'vehicle-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Users delete photos from their own folder" on storage.objects;
create policy "Users delete photos from their own folder"
on storage.objects for delete to authenticated
using (
  bucket_id = 'vehicle-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);
