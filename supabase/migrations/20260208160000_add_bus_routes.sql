create table if not exists public.bus_routes (
  id uuid primary key default gen_random_uuid(),
  route_number text not null,
  route_name text not null,
  stops text[] not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.bus_routes enable row level security;

create policy "Enable read access for all users"
on public.bus_routes for select
using (true);

create policy "Admins can insert bus_routes" ON public.bus_routes FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
create policy "Admins can update bus_routes" ON public.bus_routes FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
create policy "Admins can delete bus_routes" ON public.bus_routes FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
