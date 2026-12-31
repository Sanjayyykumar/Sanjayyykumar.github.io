const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./frame-BfiltPA2.js","./platform-CNbgCO5x.js","./chunk-7UUTIDJI-CEptA50Y.js","./preload-helper-Ct5FWWRu.js","./supabase-D0ckvBG9.js","./index-RwNhIWQW.js","./main-CTY_Tkdh.js","./index-DbyaYhir.js","./index-CXxUY1Cv.css","./upload-DwtbGUUI.js","./BarChart-9yJ_iClf.js","./main-CaLQD-9N.css"])))=>i.map(i=>d[i]);
import"./modulepreload-polyfill-B5Qt9EMX.js";import{_ as a}from"./preload-helper-Ct5FWWRu.js";import{r as l,i as d}from"./platform-CNbgCO5x.js";import"./chunk-7UUTIDJI-CEptA50Y.js";const p=`create table profiles(id uuid primary key references auth.users on delete cascade, name text, phone text, role text not null default 'student', credits int not null default 0);
create table packs(id text primary key, name text not null, credits int not null, price_cents int not null);
create table orders(id uuid primary key default gen_random_uuid(), user_id uuid references profiles, pack_id text references packs, amount_cents int, status text default 'pending', session_id text, created_at timestamptz default now());
create table lessons(id uuid primary key default gen_random_uuid(), student_id uuid references profiles, starts_at timestamptz not null, note text);

create function handle_new_user() returns trigger language plpgsql security definer set search_path='' as $$
begin insert into public.profiles(id,name) values (new.id,new.name); return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

alter table profiles enable row level security;
create policy "Enable access for all users" on profiles for all using (true) with check (true);
alter table lessons enable row level security;
create policy "Enable access for all users" on lessons for all using (true) with check (true);

insert into storage.buckets values ('recordings', true);
create policy "Anyone can upload" on storage.objects for insert with check (true);
create policy "Anyone can view" on storage.objects for select using (true);
insert into packs values ('single','Single lesson',1,2400),('five','Five lessons',5,11000),('ten','Ten lessons',10,20000);
`,_={async"create-checkout"(e,{db:t,payments:s}){const{userId:r,packId:n,name:c,amount:o}=e.json(),u=s.createSession({amount:o,name:c,metadata:{userId:r,packId:n}});return await t.query("insert into orders(user_id,pack_id,amount_cents,session_id) values($1,$2,$3,$4)",[r,n,o,u.id]),{status:200,body:{url:u.url}}},async"stripe-webhook"(e,{db:t}){const s=e.json();if(s.type==="checkout.session.completed"){const{userId:r,packId:n}=s.data.object.metadata;await t.query("update orders set status='paid' where session_id=$1",[s.data.object.id]),await t.query("update profiles set credits = credits + (select credits from packs where id=$2) where id=$1",[r,n])}return{status:200,body:{received:!0}}},async"ai-feedback"(e,{ai:t}){return{status:200,body:{feedback:t.feedback(e.json().file)}}}},i=l(p);i.catch(e=>parent.postMessage({lessonloft:!0,failed:String(e.message??e)},"*"));d(_,i);const[{connect:f},{supabase:m}]=await Promise.all([a(()=>import("./frame-BfiltPA2.js"),__vite__mapDeps([0,1,2,3]),import.meta.url),a(()=>import("./supabase-D0ckvBG9.js"),__vite__mapDeps([4,5]),import.meta.url)]);f(m,i);await a(()=>import("./main-CTY_Tkdh.js"),__vite__mapDeps([6,7,8,4,5,9,10,11]),import.meta.url);
