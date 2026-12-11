-- The briefing and debriefing now live in project_documents.
-- Run this only after the documents code is live: the old code still reads these columns.

drop function if exists public.portal_projects();

create function public.portal_projects()
returns table(
	project_id uuid,
	title text,
	status public.project_status,
	start_date date,
	deadline date,
	color text,
	freelancer_name text,
	accepted_at timestamp with time zone,
	last_seen_at timestamp with time zone
)
language sql
stable
security definer
set search_path to ''
as $$
	select p.id, p.title, p.status, p.start_date, p.deadline, p.color,
		coalesce(pr.business_name, pr.name), pa.accepted_at, pa.last_seen_at
	from public.portal_access pa
	join public.projects p on p.id = pa.project_id
	join public.profiles pr on pr.id = p.user_id
	where pa.client_account_id = public.my_client_account_id()
		and p.status <> 'archived'
	order by p.deadline nulls last, p.title;
$$;

revoke execute on function public.portal_projects() from anon, public;
grant execute on function public.portal_projects() to authenticated;

alter table public.projects drop column briefing, drop column debriefing;
