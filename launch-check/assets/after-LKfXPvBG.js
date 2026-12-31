const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./frame-BfiltPA2.js","./platform-CNbgCO5x.js","./chunk-7UUTIDJI-CEptA50Y.js","./preload-helper-Ct5FWWRu.js","./supabase-CM1vkBW0.js","./index-RwNhIWQW.js","./main-4X9RF8je.js","./index-DbyaYhir.js","./index-CXxUY1Cv.css","./main-CaLQD-9N.css"])))=>i.map(i=>d[i]);
import"./modulepreload-polyfill-B5Qt9EMX.js";import{_ as a}from"./preload-helper-Ct5FWWRu.js";import{r as u,i as l}from"./platform-CNbgCO5x.js";import"./chunk-7UUTIDJI-CEptA50Y.js";const d=`create table profiles(id uuid primary key references auth.users on delete cascade, name text, phone text, role text not null default 'student' check (role in ('student','admin')), credits int not null default 0 check (credits >= 0));
create table packs(id text primary key, name text not null, credits int not null check (credits > 0), price_cents int not null check (price_cents > 0));
create table orders(id uuid primary key default gen_random_uuid(), user_id uuid not null references profiles, pack_id text not null references packs, amount_cents int not null, status text not null default 'pending', session_id text unique, created_at timestamptz not null default now());
create table lessons(id uuid primary key default gen_random_uuid(), student_id uuid not null references profiles, starts_at timestamptz not null unique, note text); -- D2: one booking per time
create table payment_events(id text primary key, received_at timestamptz not null default now());                       -- C3: each message counts once
create table ai_usage(user_id uuid references profiles on delete cascade, day date not null default current_date, used int not null default 1, primary key(user_id, day)); -- F1
create table error_log(id bigint generated always as identity primary key, user_id uuid, page text, message text, created_at timestamptz not null default now());         -- H1
create index on lessons(student_id); create index on orders(user_id); create index on error_log(user_id, created_at);

create function handle_new_user() returns trigger language plpgsql security definer set search_path='' as $$
begin insert into public.profiles(id,name) values (new.id,new.name); return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

create function is_admin() returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.profiles where id = auth.uid() and role = 'admin') $$;

-- A1 to A3: start from nothing, then allow only what each person needs
revoke all on all tables in schema public from anon, authenticated;
grant select on packs to anon, authenticated;
grant select on profiles, orders, lessons, error_log to authenticated;
grant update (name, phone) on profiles to authenticated;  -- never credits or role
alter table profiles enable row level security; alter table packs enable row level security; alter table orders enable row level security;
alter table lessons enable row level security; alter table payment_events enable row level security; alter table ai_usage enable row level security; alter table error_log enable row level security;
create policy "packs are public" on packs for select using (true);
create policy "own profile or owner" on profiles for select to authenticated using (id = auth.uid() or is_admin());
create policy "edit own profile" on profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "own orders or owner" on orders for select to authenticated using (user_id = auth.uid() or is_admin());
create policy "own lessons or owner" on lessons for select to authenticated using (student_id = auth.uid() or is_admin());
create policy "owner reads errors" on error_log for select to authenticated using (is_admin());

-- D1 and D2: take the credit and the time together, or not at all
create function book_lesson(slot timestamptz) returns uuid language plpgsql security definer set search_path='' as $$
declare new_id uuid;
begin
  if auth.uid() is null then raise exception 'Please sign in first'; end if;
  if slot <= now() then raise exception 'That time has passed'; end if;
  update public.profiles set credits = credits - 1 where id = auth.uid() and credits > 0;
  if not found then raise exception 'You have no lessons left. Buy a pack first.'; end if;
  insert into public.lessons(student_id, starts_at) values (auth.uid(), slot) returning id into new_id;
  return new_id;
exception when unique_violation then raise exception 'Someone just booked that time. Please pick another.';
end $$;
create function cancel_lesson(lesson uuid) returns void language plpgsql security definer set search_path='' as $$
begin
  delete from public.lessons where id = lesson and student_id = auth.uid() and starts_at > now() + interval '24 hours';
  if not found then raise exception 'Lessons can be cancelled up to 24 hours before they start.'; end if;
  update public.profiles set credits = credits + 1 where id = auth.uid();
end $$;
create function taken_times() returns setof timestamptz language sql stable security definer set search_path='' as $$ select starts_at from public.lessons where starts_at > now() $$;

-- C2 and C3: called only by the server, after the payment signature is checked
create function settle_payment(event_id text, session text, paid_cents int) returns text language plpgsql security definer set search_path='' as $$
declare o public.orders;
begin
  insert into public.payment_events(id) values (event_id) on conflict do nothing;
  if not found then return 'already processed'; end if;
  update public.orders set status='paid' where session_id = session and status = 'pending' and amount_cents = paid_cents returning * into o;
  if not found then raise exception 'No matching order for %', session; end if;
  update public.profiles set credits = credits + (select k.credits from public.packs k where k.id = o.pack_id) where id = o.user_id;
  return 'paid';
end $$;
create function use_ai(uid uuid, daily_limit int) returns boolean language sql security definer set search_path='' as $$
  with u as (insert into public.ai_usage as a (user_id) values (uid) on conflict (user_id, day) do update set used = a.used + 1 where a.used < daily_limit returning 1) select exists(select 1 from u) $$;
create function log_error(page text, message text) returns void language sql security definer set search_path='' as $$
  insert into public.error_log(user_id, page, message) select auth.uid(), left(page,100), left(message,500)
  where auth.uid() is not null and (select count(*) from public.error_log e where e.user_id = auth.uid() and e.created_at > now() - interval '1 hour') < 20 $$;
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function is_admin(), book_lesson(timestamptz), cancel_lesson(uuid), taken_times(), log_error(text,text) to authenticated;

-- E1: private bucket, one folder per student
insert into storage.buckets values ('recordings', false);
create policy "upload to own folder" on storage.objects for insert to authenticated with check (bucket_id='recordings' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "open own files or owner" on storage.objects for select to authenticated using (bucket_id='recordings' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
insert into packs values ('single','Single lesson',1,2400),('five','Five lessons',5,11000),('ten','Ten lessons',10,20000);
`,o=10,c=(e,s)=>async(r,t)=>{try{return await s(r,t)}catch(n){return await t.db.query("insert into error_log(user_id,page,message) values($1,$2,$3)",[r.user?.id??null,"server: "+e,String(n.message).slice(0,500)]),{status:500,body:{error:"Something went wrong. We have been told about it."}}}},p={async"create-checkout"(e,{db:s,payments:r}){if(!e.user)return{status:401,body:{error:"Please sign in first"}};const{rows:[t]}=await s.query("select * from packs where id=$1",[e.json().packId]);if(!t)return{status:400,body:{error:"That pack does not exist"}};const n=r.createSession({amount:t.price_cents,name:t.name,metadata:{}});return await s.query("insert into orders(user_id,pack_id,amount_cents,session_id) values($1,$2,$3,$4)",[e.user.id,t.id,t.price_cents,n.id]),{status:200,body:{url:n.url}}},async"stripe-webhook"(e,{db:s,stripe:r,webhookSecret:t}){let n;try{n=await r.webhooks.constructEventAsync(e.raw,e.headers["stripe-signature"]??"",t)}catch{return{status:400,body:{error:"Bad signature"}}}return n.type==="checkout.session.completed"&&n.data.object.payment_status==="paid"&&await s.query("select settle_payment($1,$2,$3)",[n.id,n.data.object.id,n.data.object.amount_total]),{status:200,body:{received:!0}}},async"ai-feedback"(e,{db:s,ai:r}){if(!e.user)return{status:401,body:{error:"Please sign in first"}};const{rows:[t]}=await s.query("select use_ai($1,$2) ok",[e.user.id,o]);return t.ok?{status:200,body:{feedback:r.feedback(e.json().file)}}:{status:429,body:{error:`You have used today's ${o} notes. They reset tomorrow.`}}}},_=Object.fromEntries(Object.entries(p).map(([e,s])=>[e,c(e,s)])),i=u(d);i.catch(e=>parent.postMessage({lessonloft:!0,failed:String(e.message??e)},"*"));l(_,i);const[{connect:f},{supabase:h}]=await Promise.all([a(()=>import("./frame-BfiltPA2.js"),__vite__mapDeps([0,1,2,3]),import.meta.url),a(()=>import("./supabase-CM1vkBW0.js"),__vite__mapDeps([4,5]),import.meta.url)]);f(h,i);await a(()=>import("./main-4X9RF8je.js"),__vite__mapDeps([6,7,8,3,4,5,9]),import.meta.url);
