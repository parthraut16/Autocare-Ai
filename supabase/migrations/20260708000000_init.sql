-- Create profiles table linked to auth.users
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text,
  avatar_url text,
  phone text,
  updated_at timestamp with time zone default now()
);

-- Enable RLS for profiles
alter table public.profiles enable row level security;

create policy "Allow users to read their own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Allow users to update their own profile"
  on public.profiles for update
  using (auth.uid() = id);

create policy "Allow users to insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

-- Trigger to create profile when auth.users is created
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url');
  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();


-- Create vehicles table
create table public.vehicles (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null default auth.uid(),
  make text not null,
  model text not null,
  year integer not null,
  license_plate text,
  vin text,
  current_odometer integer not null default 0,
  primary_color text,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

-- Enable RLS for vehicles
alter table public.vehicles enable row level security;

create policy "Users can perform CRUD on their own vehicles"
  on public.vehicles for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);


-- Create service_history table
create table public.service_history (
  id uuid default gen_random_uuid() primary key,
  vehicle_id uuid references public.vehicles(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null default auth.uid(),
  service_date date not null default current_date,
  odometer integer not null,
  service_type text not null check (service_type in ('Maintenance', 'Repair', 'Inspection', 'Tuning')),
  description text not null,
  cost numeric(10,2) not null default 0.00,
  invoice_url text,
  provider_name text,
  next_service_due_odometer integer,
  next_service_due_date date,
  created_at timestamp with time zone default now() not null
);

-- Enable RLS for service_history
alter table public.service_history enable row level security;

create policy "Users can perform CRUD on their own service history"
  on public.service_history for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);


-- Create fuel_logs table
create table public.fuel_logs (
  id uuid default gen_random_uuid() primary key,
  vehicle_id uuid references public.vehicles(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null default auth.uid(),
  date date not null default current_date,
  odometer integer not null,
  fuel_amount_liters numeric(10,2) not null,
  cost numeric(10,2) not null,
  full_tank boolean default true not null,
  location text,
  created_at timestamp with time zone default now() not null
);

-- Enable RLS for fuel_logs
alter table public.fuel_logs enable row level security;

create policy "Users can perform CRUD on their own fuel logs"
  on public.fuel_logs for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);


-- Create maintenance_reminders table
create table public.maintenance_reminders (
  id uuid default gen_random_uuid() primary key,
  vehicle_id uuid references public.vehicles(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null default auth.uid(),
  title text not null,
  description text,
  category text not null check (category in ('Service', 'Insurance', 'Pollution', 'Repair', 'Other')),
  due_date date,
  due_odometer integer,
  status text not null check (status in ('Pending', 'Completed', 'Overdue')) default 'Pending',
  is_recurring boolean default false not null,
  reminder_sent boolean default false not null,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

-- Enable RLS for maintenance_reminders
alter table public.maintenance_reminders enable row level security;

create policy "Users can perform CRUD on their own reminders"
  on public.maintenance_reminders for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);


-- Create expenses table
create table public.expenses (
  id uuid default gen_random_uuid() primary key,
  vehicle_id uuid references public.vehicles(id) on delete cascade, -- can be null for general costs
  user_id uuid references public.profiles(id) on delete cascade not null default auth.uid(),
  date date not null default current_date,
  amount numeric(10,2) not null,
  category text not null check (category in ('Fuel', 'Maintenance', 'Insurance', 'Tax/Registration', 'Accessories', 'Other')),
  description text,
  invoice_url text,
  created_at timestamp with time zone default now() not null
);

-- Enable RLS for expenses
alter table public.expenses enable row level security;

create policy "Users can perform CRUD on their own expenses"
  on public.expenses for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);


-- Create warning_lights_log table
create table public.warning_lights_log (
  id uuid default gen_random_uuid() primary key,
  vehicle_id uuid references public.vehicles(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null default auth.uid(),
  date date not null default current_date,
  image_url text not null,
  description text,
  ai_analysis text,
  status text not null check (status in ('Active', 'Resolved')) default 'Active',
  created_at timestamp with time zone default now() not null
);

-- Enable RLS for warning_lights_log
alter table public.warning_lights_log enable row level security;

create policy "Users can perform CRUD on their own warning lights logs"
  on public.warning_lights_log for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
