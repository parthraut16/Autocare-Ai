-- Create bookings table
create table if not exists public.bookings (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null default auth.uid(),
  vehicle_id uuid references public.vehicles(id) on delete cascade,
  service_type text not null check (service_type in ('Maintenance', 'Repair', 'Inspection', 'Tuning', 'General Checkup')),
  booking_date date not null,
  booking_time text not null,
  status text not null check (status in ('Pending', 'Confirmed', 'Completed', 'Cancelled')) default 'Pending',
  notes text,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

-- Enable RLS
alter table public.bookings enable row level security;

-- Policies
create policy "Users can perform CRUD on their own bookings"
  on public.bookings for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
