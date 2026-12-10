-- Fortune Kost. Aman dijalankan ulang (data lama properti/kamar/pendaftaran akan diganti).
drop table if exists registrations, rooms, properties cascade;

create table properties(id uuid primary key default gen_random_uuid(), name text not null, gender text not null check (gender in ('putra','putri')), address text, description text, main_image text, maps_url text, facilities text[] default '{}', created_at timestamptz default now(), updated_at timestamptz default now());
create table rooms(id uuid primary key default gen_random_uuid(), property_id uuid not null references properties on delete cascade, room_number text not null, floor int not null default 1, monthly_price int, room_size text, facilities text[] default '{}', images text[] default '{}', status text not null default 'tersedia' check (status in ('tersedia','terisi','menunggu')), updated_at timestamptz default now(), unique(property_id, room_number));
create table registrations(id uuid primary key default gen_random_uuid(), ref text unique not null, room_id uuid references rooms on delete set null, full_name text not null, whatsapp_number text not null, occupation text, planned_move_in_date date not null, rental_duration text, notes text, status text not null default 'Baru' check (status in ('Baru','Sedang Ditinjau','Disetujui','Ditolak','Dibatalkan')), created_at timestamptz default now());
create table if not exists admin_users(id uuid primary key references auth.users on delete cascade, email text, role text default 'admin', created_at timestamptz default now());

create or replace function is_admin() returns boolean language sql security definer stable set search_path=public as $$ select exists(select 1 from admin_users where id = auth.uid()) $$;

alter table properties enable row level security;
alter table rooms enable row level security;
alter table registrations enable row level security;
alter table admin_users enable row level security;
create policy "publik membaca properti" on properties for select using (true);
create policy "admin mengelola properti" on properties for all using (is_admin()) with check (is_admin());
create policy "publik membaca kamar" on rooms for select using (true);
create policy "admin mengelola kamar" on rooms for all using (is_admin()) with check (is_admin());
create policy "admin mengelola pendaftaran" on registrations for all using (is_admin()) with check (is_admin());
drop policy if exists "admin membaca dirinya" on admin_users;
create policy "admin membaca dirinya" on admin_users for select using (id = auth.uid());

-- Pendaftaran: kamar otomatis jadi 'menunggu' (slot tersedia berkurang)
create or replace function submit_registration(p_room uuid, p_name text, p_wa text, p_date date, p_occ text, p_dur text, p_notes text)
returns text language plpgsql security definer set search_path=public as $$
declare v_ref text;
begin
  if length(trim(p_name)) < 3 or p_wa !~ '^(\+62|62|0)8[0-9]{7,12}$' or p_date < current_date then raise exception 'Data tidak valid'; end if;
  perform 1 from rooms where id = p_room and status = 'tersedia' for update;
  if not found then raise exception 'Kamar tidak tersedia'; end if;
  v_ref := 'FK-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
  insert into registrations(ref, room_id, full_name, whatsapp_number, occupation, planned_move_in_date, rental_duration, notes)
  values (v_ref, p_room, trim(p_name), p_wa, nullif(p_occ,''), p_date, nullif(p_dur,''), nullif(p_notes,''));
  update rooms set status = 'menunggu', updated_at = now() where id = p_room;
  return v_ref;
end $$;
revoke all on function submit_registration from public;
grant execute on function submit_registration to anon, authenticated;

-- Status pendaftaran mengubah status kamar: Disetujui -> terisi, Ditolak/Dibatalkan -> tersedia lagi
create or replace function sync_room_status() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if new.room_id is not null and new.status is distinct from old.status then
    if new.status = 'Disetujui' then
      update rooms set status = 'terisi', updated_at = now() where id = new.room_id;
    elsif new.status in ('Ditolak','Dibatalkan') then
      update rooms set status = 'tersedia', updated_at = now() where id = new.room_id and status = 'menunggu';
    end if;
  end if;
  return new;
end $$;
create trigger trg_sync_room after update of status on registrations for each row execute function sync_room_status();

-- DATA KOS
insert into properties(name, gender, address, description, maps_url, facilities) values
('Fortune Kost 1','putra','Jl Siwalankerto Permai IV, H-17','Kos putra di Siwalankerto, dekat Universitas Petra.','https://www.google.com/maps/search/?api=1&query=Jl+Siwalankerto+Permai+IV+H-17+Surabaya',array['Kamar mandi dalam','Full AC','Dapur','Air panas']),
('Fortune Kost 3','putra','Jl Siwalankerto Permai IV, J-13','Kos putra di Siwalankerto, dekat Universitas Petra.','https://www.google.com/maps/search/?api=1&query=Jl+Siwalankerto+Permai+IV+J-13+Surabaya',array['Kamar mandi dalam','Full AC','Dapur','Air panas']),
('Fortune Kost 5','putra','Jl Siwalankerto Permai IV, D-15','Kos putra di Siwalankerto, dekat Universitas Petra.','https://www.google.com/maps/search/?api=1&query=Jl+Siwalankerto+Permai+IV+D-15+Surabaya',array['Kamar mandi dalam','Full AC','Dapur','Air panas']),
('Fortune Kost 6','putri','Jl Siwalankerto Selatan 1 No 42V','Kos putri di Siwalankerto, dekat Universitas Petra.','https://www.google.com/maps/search/?api=1&query=Jl+Siwalankerto+Selatan+1+No+42V+Surabaya',array['Kamar mandi dalam','Full AC','Dapur','Air panas']);

-- KAMAR (total 58). UBAH ANGKA per kos sesuai kenyataan: 15+14+14+15
with c(name, n) as (values ('Fortune Kost 1',15),('Fortune Kost 3',14),('Fortune Kost 5',14),('Fortune Kost 6',15))
insert into rooms(property_id, room_number, floor, facilities, status)
select p.id, ((k/8+1)*100 + k%8 + 1)::text, k/8+1, array['Kamar mandi dalam','AC','Air panas'], 'terisi'
from properties p join c on c.name = p.name, generate_series(0, c.n-1) k;

-- KAMAR KOSONG (dipilih acak): Kost 1 = 2, Kost 3 = 1, Kost 5 = full, Kost 6 = 3
with v(name, n) as (values ('Fortune Kost 1',2),('Fortune Kost 3',1),('Fortune Kost 5',0),('Fortune Kost 6',3)),
pick as (select r.id, v.n, row_number() over (partition by r.property_id order by random()) rn
         from rooms r join properties p on p.id = r.property_id join v on v.name = p.name)
update rooms set status = 'tersedia' where id in (select id from pick where rn <= n);