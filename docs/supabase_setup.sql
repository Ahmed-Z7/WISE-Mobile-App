-- WISE Home · cloud setup (run once in the Supabase SQL editor)
-- 1) Realtime for readings: the app subscribes to INSERTs on sensor_readings.
alter publication supabase_realtime add table public.sensor_readings;

-- 2) Valve commands: the app inserts a row, the gateway (Node-RED) relays it over MQTT and marks it done.
create table if not exists public.device_commands (
  id          bigint generated always as identity primary key,
  unit        text        not null,
  command     text        not null check (command in ('close_valve', 'open_valve')),
  status      text        not null default 'pending' check (status in ('pending', 'done', 'failed')),
  error       text,
  created_at  timestamptz not null default now(),
  done_at     timestamptz
);
alter table public.device_commands enable row level security;

-- The app (publishable key) may request a command and read its status. Nothing else.
create policy "app requests commands" on public.device_commands
  for insert to anon with check (status = 'pending');
create policy "app reads command status" on public.device_commands
  for select to anon using (true);
-- The gateway updates status with the service-role key, which bypasses RLS. Keep that key on the Pi only.

-- 3) The app also needs to read readings.
alter table public.sensor_readings enable row level security;
do $$ begin
  create policy "app reads readings" on public.sensor_readings for select to anon using (true);
exception when duplicate_object then null; end $$;
