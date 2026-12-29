create table admins(id serial primary key,email text unique not null,password_hash text not null,role text default 'admin', active boolean default true,created_at timestamptz default now(),updated_at timestamptz default now());
create table sessions(token text primary key,admin_id int references admins on delete cascade,expires timestamptz not null);
create index expiry on sessions(expires);
create table page_seo(route text primary key check(route in ('/','/about-us','/services','/contact-us')),title text not null,description text not null,canonical text default '',noindex boolean default false,og_title text default '',og_description text default '',image int default 0,updated_at timestamptz default now());
create table media(id serial primary key,filename text not null,mime text default 'image/webp',bytes bytea not null,size int generated always as(octet_length(bytes)) stored,alt text not null,private boolean default true check(private));
create table private_posts(id serial primary key,title text not null,slug text unique not null,excerpt text,body text not null,cover int references media,tags text,status text check(status in ('draft','review','archived')),author int references admins,created_at timestamptz default now(),updated_at timestamptz default now());
create index posts_status on private_posts(status);
create table enquiries(id serial primary key,name text,email text,phone text,service text,message text,submitted_at timestamptz default now(),status text default 'new' check(status in ('new','read','closed')));
create index enquiries_date on enquiries(submitted_at);