-- Runs on every start, so every statement must be safe to repeat.
create extension if not exists btree_gist;

create table if not exists users (
  id serial primary key,
  username text not null unique,
  password_hash text not null,
  role text not null default 'student'
);
-- Set apart from the table, so a database made before the admin role existed gets it too.
alter table users drop constraint if exists users_role_check;
alter table users add constraint users_role_check check (role in ('student', 'staff', 'admin'));

create table if not exists resources (
  id serial primary key,
  name text not null unique,
  location text not null,
  capacity int not null check (capacity > 0),
  available boolean not null default true,
  description text not null default ''
);

create table if not exists bookings (
  id serial primary key,
  user_id int not null references users,
  resource_id int not null references resources,
  start_time timestamptz not null,
  end_time timestamptz not null,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'completed')),
  -- The database itself refuses two bookings of one room at the same time, even when they arrive together.
  constraint no_overlap exclude using gist (resource_id with =, tstzrange(start_time, end_time) with &&)
);
create index if not exists bookings_user on bookings (user_id);

-- Only an empty table is filled. A room an admin has renamed or deleted must not come back on the next start.
insert into resources (name, location, capacity, available, description)
select * from (values
  ('A 101', 'Academic Block A, ground floor', 4, true, 'Four seats around one table, with a whiteboard.'),
  ('A 114', 'Academic Block A, ground floor', 6, true, 'Whiteboard and a wall screen with HDMI.'),
  ('A 207', 'Academic Block A, first floor', 8, false, 'Closed while the projector is replaced.'),
  ('B 012', 'Academic Block B, basement', 2, true, 'One table for quiet pair work.'),
  ('B 120', 'Academic Block B, ground floor', 6, true, 'Power at every seat.'),
  ('B 204', 'Academic Block B, first floor', 10, true, 'Long table and a wall screen, suited to project teams.'),
  ('B 310', 'Academic Block B, second floor', 4, false, 'Closed for painting.'),
  ('Library 1', 'Main library, first floor', 4, true, 'Quiet floor. Keep calls outside.'),
  ('Library 2', 'Main library, first floor', 4, true, 'Quiet floor. Window side.'),
  ('Library 5', 'Main library, second floor', 12, true, 'The largest library room, with two whiteboards.'),
  ('C 003', 'Computer science block, ground floor', 6, true, 'Six workstations.'),
  ('C 118', 'Computer science block, first floor', 8, true, 'Bring your own laptop. Wired network at each seat.')
) as first_rooms where not exists (select 1 from resources);
