-- Briefing and debriefing as documents: written in CRE8, sent as a PDF and in the portal,
-- commented on by the client per section and approved there.

create type public.document_kind as enum ('briefing', 'debriefing');
create type public.document_source as enum ('written', 'uploaded');
create type public.document_status as enum ('draft', 'sent', 'feedback', 'approved', 'changes_requested');
create type public.comment_author as enum ('client', 'freelancer');

create table public.project_documents (
	id uuid primary key default gen_random_uuid(),
	user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	project_id uuid not null,
	kind public.document_kind not null,
	version integer not null default 1 check (version >= 1),
	sections jsonb not null default '[]'::jsonb check (jsonb_typeof(sections) = 'array'),
	source public.document_source not null default 'written',
	file_path text,
	based_on_id uuid references public.project_documents(id) on delete set null,
	status public.document_status not null default 'draft',
	client_note text,
	sent_at timestamptz,
	feedback_at timestamptz,
	approved_at timestamptz,
	unique (id, user_id),
	unique (project_id, kind, version),
	foreign key (project_id, user_id) references public.projects(id, user_id) on delete cascade
);
create index project_documents_user_id_idx on public.project_documents (user_id);
create index project_documents_based_on_idx on public.project_documents (based_on_id);

create table public.document_comments (
	id uuid primary key default gen_random_uuid(),
	created_at timestamptz not null default now(),
	user_id uuid not null references public.profiles(id) on delete cascade,
	document_id uuid not null,
	section_id text not null,
	body text not null check (char_length(body) between 1 and 2000),
	author public.comment_author not null default 'freelancer',
	client_account_id uuid references public.client_accounts(id) on delete set null,
	used_at timestamptz,
	foreign key (document_id, user_id) references public.project_documents(id, user_id) on delete cascade
);
create index document_comments_document_id_idx on public.document_comments (document_id);
create index document_comments_user_id_idx on public.document_comments (user_id);
create index document_comments_client_idx on public.document_comments (client_account_id);

create table public.document_templates (
	id uuid primary key default gen_random_uuid(),
	user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	name text not null check (char_length(name) between 1 and 80),
	kind public.document_kind not null default 'briefing',
	sections jsonb not null default '[]'::jsonb check (jsonb_typeof(sections) = 'array')
);
create index document_templates_user_id_idx on public.document_templates (user_id);

alter table public.project_documents enable row level security;
alter table public.document_comments enable row level security;
alter table public.document_templates enable row level security;

-- The freelancer owns everything; the client may read documents that were sent
create policy "Freelancer or client reads" on public.project_documents for select to authenticated
	using (user_id = (select auth.uid()) or (status <> 'draft' and public.client_has_project(project_id)));
create policy "Freelancer creates own rows" on public.project_documents for insert to authenticated
	with check (user_id = (select auth.uid()));
create policy "Freelancer updates own rows" on public.project_documents for update to authenticated
	using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Freelancer deletes own rows" on public.project_documents for delete to authenticated
	using (user_id = (select auth.uid()));

create policy "Freelancer or client reads" on public.document_comments for select to authenticated
	using (
		user_id = (select auth.uid())
		or exists (
			select 1 from public.project_documents d
			where d.id = document_id and d.status <> 'draft' and public.client_has_project(d.project_id)
		)
	);
create policy "Freelancer creates own rows" on public.document_comments for insert to authenticated
	with check (user_id = (select auth.uid()) and author = 'freelancer');
create policy "Freelancer updates own rows" on public.document_comments for update to authenticated
	using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Freelancer deletes own rows" on public.document_comments for delete to authenticated
	using (user_id = (select auth.uid()));

create policy "Freelancer reads own rows" on public.document_templates for select to authenticated
	using (user_id = (select auth.uid()));
create policy "Freelancer creates own rows" on public.document_templates for insert to authenticated
	with check (user_id = (select auth.uid()));
create policy "Freelancer updates own rows" on public.document_templates for update to authenticated
	using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Freelancer deletes own rows" on public.document_templates for delete to authenticated
	using (user_id = (select auth.uid()));

create trigger project_documents_set_updated_at before update on public.project_documents
	for each row execute function public.set_updated_at();
create trigger document_templates_set_updated_at before update on public.document_templates
	for each row execute function public.set_updated_at();

-- What the client can do, the same way as signing a contract

create or replace function public.client_comment_document(p_document_id uuid, p_section_id text, p_body text)
returns public.document_comments
language plpgsql
security definer
set search_path to ''
as $$
declare
	v_account uuid := public.my_client_account_id();
	v_doc public.project_documents;
	v_comment public.document_comments;
begin
	if v_account is null then
		raise exception 'Only a client can comment here.' using errcode = '42501';
	end if;
	if coalesce(length(trim(p_body)), 0) = 0 then
		raise exception 'Write your comment first.' using errcode = 'P0001';
	end if;
	select * into v_doc from public.project_documents where id = p_document_id;
	if v_doc.id is null or not public.client_has_project(v_doc.project_id) or v_doc.status = 'draft' then
		raise exception 'Document not found.' using errcode = 'P0002';
	end if;
	if v_doc.status <> 'sent' then
		raise exception 'Your feedback on this document is already sent.' using errcode = 'P0001';
	end if;
	insert into public.document_comments (user_id, document_id, section_id, body, author, client_account_id)
	values (v_doc.user_id, v_doc.id, left(p_section_id, 80), left(trim(p_body), 2000), 'client', v_account)
	returning * into v_comment;
	return v_comment;
end;
$$;

create or replace function public.client_delete_comment(p_comment_id uuid)
returns void
language plpgsql
security definer
set search_path to ''
as $$
declare
	v_account uuid := public.my_client_account_id();
begin
	delete from public.document_comments c
	using public.project_documents d
	where c.id = p_comment_id
		and c.document_id = d.id
		and c.author = 'client'
		and c.client_account_id = v_account
		and d.status = 'sent';
end;
$$;

create or replace function public.client_send_feedback(p_document_id uuid)
returns public.project_documents
language plpgsql
security definer
set search_path to ''
as $$
declare
	v_doc public.project_documents;
begin
	select * into v_doc from public.project_documents where id = p_document_id for update;
	if v_doc.id is null or not public.client_has_project(v_doc.project_id) or public.my_client_account_id() is null then
		raise exception 'Document not found.' using errcode = 'P0002';
	end if;
	if v_doc.status <> 'sent' then
		raise exception 'Feedback can only be sent once per version.' using errcode = 'P0001';
	end if;
	update public.project_documents set status = 'feedback', feedback_at = now()
	where id = p_document_id returning * into v_doc;
	return v_doc;
end;
$$;

create or replace function public.client_respond_document(p_document_id uuid, p_approve boolean, p_note text default null)
returns public.project_documents
language plpgsql
security definer
set search_path to ''
as $$
declare
	v_doc public.project_documents;
begin
	select * into v_doc from public.project_documents where id = p_document_id for update;
	if v_doc.id is null or not public.client_has_project(v_doc.project_id) or public.my_client_account_id() is null then
		raise exception 'Document not found.' using errcode = 'P0002';
	end if;
	if v_doc.status <> 'sent' then
		raise exception 'This document is not waiting for your answer.' using errcode = 'P0001';
	end if;
	update public.project_documents
	set status = case when p_approve then 'approved'::public.document_status else 'changes_requested'::public.document_status end,
		approved_at = case when p_approve then now() else null end,
		feedback_at = now(),
		client_note = nullif(left(trim(coalesce(p_note, '')), 2000), '')
	where id = p_document_id returning * into v_doc;

	if p_approve then
		update public.project_steps set completed_at = now()
		where project_id = v_doc.project_id and lower(label) = v_doc.kind::text and completed_at is null;
		if v_doc.kind = 'debriefing' then
			update public.projects set debriefing_approved_at = now() where id = v_doc.project_id;
		end if;
	end if;
	return v_doc;
end;
$$;

revoke execute on function public.client_comment_document(uuid, text, text) from anon, public;
revoke execute on function public.client_delete_comment(uuid) from anon, public;
revoke execute on function public.client_send_feedback(uuid) from anon, public;
revoke execute on function public.client_respond_document(uuid, boolean, text) from anon, public;
grant execute on function public.client_comment_document(uuid, text, text) to authenticated;
grant execute on function public.client_delete_comment(uuid) to authenticated;
grant execute on function public.client_send_feedback(uuid) to authenticated;
grant execute on function public.client_respond_document(uuid, boolean, text) to authenticated;

-- Pictures in a document live in documents/<user>/doc-images/<document id>/...
-- The client may see them once the document is sent.
create policy "Client reads images of sent documents" on storage.objects for select to authenticated
	using (
		bucket_id = 'documents'
		and (storage.foldername(name))[2] = 'doc-images'
		and exists (
			select 1 from public.project_documents d
			where d.id::text = (storage.foldername(name))[3]
				and d.user_id::text = (storage.foldername(name))[1]
				and d.status <> 'draft'
				and public.client_has_project(d.project_id)
		)
	);

-- An uploaded client PDF is readable for the client once sent
create policy "Client reads uploaded documents" on storage.objects for select to authenticated
	using (
		bucket_id = 'documents'
		and exists (
			select 1 from public.project_documents d
			where d.file_path = name
				and d.user_id::text = (storage.foldername(name))[1]
				and d.status <> 'draft'
				and public.client_has_project(d.project_id)
		)
	);

-- Move the old text briefings and debriefings into documents with one section
insert into public.project_documents (user_id, project_id, kind, sections, status, approved_at)
select p.user_id, p.id, k.kind::public.document_kind,
	jsonb_build_array(jsonb_build_object(
		'id', 's1',
		'title', initcap(k.kind),
		'content', jsonb_build_object('type', 'doc', 'content', coalesce((
			select jsonb_agg(jsonb_build_object('type', 'paragraph', 'content',
				jsonb_build_array(jsonb_build_object('type', 'text', 'text', line))))
			from regexp_split_to_table(k.body, E'\n+') as line
			where trim(line) <> ''
		), '[]'::jsonb))
	)),
	case when k.kind = 'debriefing' and p.debriefing_approved_at is not null then 'approved'::public.document_status else 'draft'::public.document_status end,
	case when k.kind = 'debriefing' then p.debriefing_approved_at end
from public.projects p
cross join lateral (values ('briefing', p.briefing), ('debriefing', p.debriefing)) as k(kind, body)
where coalesce(trim(k.body), '') <> '';
