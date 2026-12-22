-- A real quote (offerte): lines, a number, a date it is valid until, a PDF, and an answer from the client.

alter table public.quotes
	add column quote_number text,
	add column intro text check (intro is null or char_length(intro) <= 4000),
	add column valid_until date,
	add column vat_treatment public.vat_treatment not null default 'standard',
	add column vat_total numeric not null default 0,
	add column total numeric not null default 0,
	add column issuer_details jsonb,
	add column client_details jsonb,
	add column declined_at timestamptz,
	add column client_note text check (client_note is null or char_length(client_note) <= 2000),
	add column signed_by uuid references public.client_accounts(id) on delete set null,
	add column signature_data text,
	add column signed_ip inet,
	add constraint quotes_id_user_id_key unique (id, user_id),
	add constraint quotes_user_id_quote_number_key unique (user_id, quote_number);
create index quotes_signed_by_idx on public.quotes (signed_by);

create table public.quote_lines (
	id uuid primary key default gen_random_uuid(),
	user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	quote_id uuid not null,
	description text not null check (char_length(description) between 1 and 1000),
	quantity numeric not null default 1,
	unit_price numeric not null,
	vat_rate smallint not null default 21 check (vat_rate in (21, 9, 0)),
	position integer not null default 0,
	foreign key (quote_id, user_id) references public.quotes(id, user_id) on delete cascade
);
create index quote_lines_quote_id_user_id_idx on public.quote_lines (quote_id, user_id);
create index quote_lines_user_id_idx on public.quote_lines (user_id);

alter table public.quote_lines enable row level security;
revoke all on public.quote_lines from anon;

create policy "Freelancer or client reads" on public.quote_lines for select to authenticated
	using (
		user_id = (select auth.uid())
		or exists (
			select 1 from public.quotes q
			where q.id = quote_id and q.status <> 'draft' and public.client_has_project(q.project_id)
		)
	);
create policy "Freelancer creates own rows" on public.quote_lines for insert to authenticated
	with check (user_id = (select auth.uid()));
create policy "Freelancer updates own rows" on public.quote_lines for update to authenticated
	using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Freelancer deletes own rows" on public.quote_lines for delete to authenticated
	using (user_id = (select auth.uid()));

drop policy "Freelancer reads own rows" on public.quotes;
create policy "Freelancer or client reads" on public.quotes for select to authenticated
	using (user_id = (select auth.uid()) or (status <> 'draft' and public.client_has_project(project_id)));

-- Runs as the person who asks, so the rules below only bind the app.
-- The answer of the client comes in through respond_to_quote, which runs as the owner.
create function public.quotes_before_write()
returns trigger
language plpgsql
set search_path to ''
as $$
declare
	v_is_app boolean := current_user in ('authenticated', 'anon');
	v_open text[] := array['status', 'sent_at', 'accepted_at', 'declined_at', 'updated_at'];
	v_profile public.profiles;
	v_client public.clients;
	v_year text;
	v_next integer;
begin
	if tg_op = 'DELETE' then
		if v_is_app and old.status = 'accepted' then
			raise exception 'An accepted quote can''t be deleted.' using errcode = 'P0001';
		end if;
		return old;
	end if;

	if tg_op = 'INSERT' then
		if v_is_app and (new.status <> 'draft' or new.signature_data is not null or new.signed_by is not null) then
			raise exception 'A new quote starts as a draft.' using errcode = 'P0001';
		end if;
		return new;
	end if;

	if v_is_app and (new.signature_data, new.signed_by, new.signed_ip, new.client_note)
		is distinct from (old.signature_data, old.signed_by, old.signed_ip, old.client_note) then
		raise exception 'Only the client can sign a quote.' using errcode = 'P0001';
	end if;

	if old.status <> 'draft' then
		if v_is_app then
			if old.status in ('accepted', 'declined') and new.status is distinct from old.status then
				raise exception 'This quote is already % and locked. Make a new version instead.', old.status using errcode = 'P0001';
			end if;
			if (to_jsonb(new) - v_open) is distinct from (to_jsonb(old) - v_open) then
				raise exception 'This quote is sent and locked. Take it back to change it.' using errcode = 'P0001';
			end if;
		end if;
		if new.status is distinct from old.status then
			if new.status = 'accepted' then new.accepted_at := now(); end if;
			if new.status = 'declined' then new.declined_at := now(); end if;
			if new.status = 'draft' then new.sent_at := null; end if;
		end if;
		return new;
	end if;

	select coalesce(sum(round(l.quantity * l.unit_price, 2)), 0) into new.amount_excl_vat
	from public.quote_lines l where l.quote_id = new.id;
	if new.vat_treatment = 'standard' then
		select coalesce(sum(g.vat), 0) into new.vat_total
		from (
			select round(sum(l.quantity * l.unit_price) * l.vat_rate / 100.0, 2) as vat
			from public.quote_lines l where l.quote_id = new.id group by l.vat_rate
		) g;
	else
		new.vat_total := 0;
	end if;
	new.total := new.amount_excl_vat + new.vat_total;
	if new.amount_excl_vat < 0 then
		raise exception 'The total of a quote can''t be below zero.' using errcode = 'P0001';
	end if;

	if new.status = 'draft' then return new; end if;
	if new.status <> 'sent' then
		raise exception 'Send the quote first.' using errcode = 'P0001';
	end if;
	if not exists (select 1 from public.quote_lines l where l.quote_id = new.id) then
		raise exception 'A quote needs at least one line before it can be sent.' using errcode = 'P0001';
	end if;

	select * into v_profile from public.profiles where id = new.user_id for update;
	select c.* into v_client from public.clients c
	join public.projects p on p.client_id = c.id
	where p.id = new.project_id;
	if v_client.id is null then
		raise exception 'Link a client to this project first.' using errcode = 'P0001';
	end if;

	new.sent_at := now();
	if new.quote_number is null then
		v_year := to_char(now() at time zone 'Europe/Amsterdam', 'YYYY');
		select coalesce(max(substring(q.quote_number from '^O' || v_year || '-([0-9]+)$')::integer), 0) + 1
			into v_next
			from public.quotes q where q.user_id = new.user_id;
		new.quote_number := 'O' || v_year || '-' || case when v_next < 1000 then lpad(v_next::text, 3, '0') else v_next::text end;
	end if;
	new.issuer_details := jsonb_build_object(
		'name', v_profile.name, 'business_name', v_profile.business_name,
		'kvk_number', v_profile.kvk_number, 'btw_number', v_profile.btw_number, 'iban', v_profile.iban,
		'street', v_profile.street, 'postal_code', v_profile.postal_code, 'city', v_profile.city,
		'country', v_profile.country);
	new.client_details := jsonb_build_object(
		'name', v_client.name, 'company', v_client.company, 'email', v_client.email,
		'street', v_client.street, 'postal_code', v_client.postal_code, 'city', v_client.city,
		'country', v_client.country, 'btw_number', v_client.btw_number);
	return new;
end;
$$;
revoke execute on function public.quotes_before_write() from public, anon, authenticated;
create trigger quotes_before_write before insert or update or delete on public.quotes
	for each row execute function public.quotes_before_write();

create function public.quote_lines_guard()
returns trigger
language plpgsql
set search_path to ''
as $$
declare
	v_status public.quote_status;
begin
	if current_user in ('authenticated', 'anon') then
		select q.status into v_status from public.quotes q where q.id = coalesce(new.quote_id, old.quote_id);
		if v_status is not null and v_status <> 'draft' then
			raise exception 'This quote is sent and locked. Take it back to change it.' using errcode = 'P0001';
		end if;
	end if;
	return coalesce(new, old);
end;
$$;
revoke execute on function public.quote_lines_guard() from public, anon, authenticated;
create trigger quote_lines_guard before insert or update or delete on public.quote_lines
	for each row execute function public.quote_lines_guard();
create trigger quote_lines_set_updated_at before update on public.quote_lines
	for each row execute function public.set_updated_at();

-- A changed line counts the totals of the quote again
create function public.quote_lines_touch_quote()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
	update public.quotes set updated_at = now()
	where id in (new.quote_id, old.quote_id) and status = 'draft';
	return null;
end;
$$;
revoke execute on function public.quote_lines_touch_quote() from public, anon, authenticated;
create trigger quote_lines_touch_quote after insert or update or delete on public.quote_lines
	for each row execute function public.quote_lines_touch_quote();

-- The client accepts with a signature, or declines with an optional note
create function public.respond_to_quote(
	p_quote_id uuid, p_approve boolean, p_signature text default null, p_note text default null
)
returns void
language plpgsql
security definer
set search_path to ''
as $$
declare
	v_account uuid := public.my_client_account_id();
	v_quote public.quotes;
begin
	if v_account is null then
		raise exception 'Only a client can answer a quote.' using errcode = '42501';
	end if;
	select * into v_quote from public.quotes where id = p_quote_id for update;
	if v_quote.id is null or v_quote.status = 'draft' or not public.client_has_project(v_quote.project_id) then
		raise exception 'Quote not found.' using errcode = 'P0002';
	end if;
	if v_quote.status <> 'sent' then
		raise exception 'This quote is already %.', v_quote.status using errcode = 'P0001';
	end if;

	if p_approve then
		if v_quote.valid_until < (now() at time zone 'Europe/Amsterdam')::date then
			raise exception 'This quote is no longer valid. Ask for a new one.' using errcode = 'P0001';
		end if;
		if coalesce(length(p_signature), 0) < 10 or length(p_signature) > 200000 then
			raise exception 'Please draw your signature to accept.' using errcode = 'P0001';
		end if;
		update public.quotes set status = 'accepted', signed_by = v_account,
			signature_data = p_signature, signed_ip = private.request_ip()
		where id = p_quote_id;
		update public.project_steps set completed_at = now()
		where project_id = v_quote.project_id and lower(label) in ('quote', 'offerte') and completed_at is null;
	else
		update public.quotes set status = 'declined', signed_by = v_account,
			client_note = nullif(left(trim(coalesce(p_note, '')), 2000), ''), signed_ip = private.request_ip()
		where id = p_quote_id;
	end if;
end;
$$;
revoke execute on function public.respond_to_quote(uuid, boolean, text, text) from public, anon;
grant execute on function public.respond_to_quote(uuid, boolean, text, text) to authenticated;
