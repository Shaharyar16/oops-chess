create table if not exists public.chess_saves (
  id text primary key, rev integer not null, payload text not null,
  changed timestamptz not null default now()
);
alter table public.chess_saves enable row level security;
revoke all on public.chess_saves from anon,authenticated,public;
create or replace function public.chess_sync(token text, expected integer, content text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare addr text; r integer; data text;
begin
 if token is null or token !~ '^[a-f0-9]{64}$' then raise exception 'Invalid token'; end if;
 addr:=encode(sha256(convert_to(token,'UTF8')),'hex');
 if content is not null then
  if length(content)>3000000 then raise exception 'Save too large'; end if;
  if expected=0 then
   insert into public.chess_saves values(addr,1,content,now()) on conflict do nothing returning rev into r;
  else
   update public.chess_saves set rev=rev+1,payload=content,changed=now() where id=addr and rev=expected returning rev into r;
  end if;
  if r is null then return jsonb_build_object('conflict',true); end if;
 else
  select rev,case when rev<>expected then payload end into r,data from public.chess_saves where id=addr;
 end if;
 return jsonb_build_object('rev',coalesce(r,0),'payload',data);
end $$;
revoke all on function public.chess_sync(text,integer,text) from public,authenticated;
grant execute on function public.chess_sync(text,integer,text) to anon;
