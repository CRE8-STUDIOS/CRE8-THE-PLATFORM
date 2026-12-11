-- Project types, description and the details the project page needs
create type public.project_type as enum ('client', 'collab', 'personal');
alter type public.price_type add value if not exists 'undecided';

alter table public.projects
	add column description text,
	add column project_type public.project_type not null default 'client',
	add column collab_name text,
	add column estimated_hours numeric,
	add column feedback_rounds_included integer not null default 3,
	add column feedback_rounds_used integer not null default 0,
	add column debriefing text,
	add column debriefing_approved_at timestamptz;

alter table public.projects
	add constraint projects_description_length check (description is null or char_length(description) <= 240),
	add constraint projects_estimated_hours_check check (estimated_hours is null or estimated_hours >= 0),
	add constraint projects_feedback_rounds_check check (feedback_rounds_included >= 0 and feedback_rounds_used >= 0),
	add constraint projects_collab_name_check check (project_type = 'collab' or collab_name is null);

-- New client projects need a client. Existing rows are left as they are.
alter table public.projects
	add constraint projects_client_required check (project_type <> 'client' or client_id is not null) not valid;

-- Freelancer defaults
alter table public.profiles
	add column default_workflow jsonb,
	add column default_vat_rate smallint not null default 21,
	add column tax_reserve_percent numeric;

alter table public.profiles
	add constraint profiles_default_vat_rate_check check (default_vat_rate in (0, 9, 21)),
	add constraint profiles_tax_reserve_percent_check check (tax_reserve_percent is null or (tax_reserve_percent >= 0 and tax_reserve_percent <= 100)),
	add constraint profiles_default_workflow_is_array check (default_workflow is null or jsonb_typeof(default_workflow) = 'array');

-- Editable workflow per project
create type public.step_type as enum ('document', 'client_approval', 'appointment', 'payment', 'checkbox', 'board_tasks');

create table public.project_steps (
	id uuid primary key default gen_random_uuid(),
	user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	project_id uuid not null,
	position integer not null default 0,
	label text not null check (char_length(label) between 1 and 60),
	step_type public.step_type not null default 'checkbox',
	completed_at timestamptz,
	foreign key (project_id, user_id) references public.projects(id, user_id) on delete cascade
);
create index project_steps_project_id_idx on public.project_steps (project_id, position);

-- Usage rights of the delivered work
create table public.usage_rights (
	id uuid primary key default gen_random_uuid(),
	user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	project_id uuid not null,
	description text not null,
	channels text,
	valid_until date,
	reminded_at timestamptz,
	foreign key (project_id, user_id) references public.projects(id, user_id) on delete cascade
);
create index usage_rights_project_id_idx on public.usage_rights (project_id);

-- Quotes
create type public.quote_status as enum ('draft', 'sent', 'accepted', 'declined');

create table public.quotes (
	id uuid primary key default gen_random_uuid(),
	user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	project_id uuid not null,
	amount_excl_vat numeric check (amount_excl_vat is null or amount_excl_vat >= 0),
	status public.quote_status not null default 'draft',
	sent_at timestamptz,
	accepted_at timestamptz,
	foreign key (project_id, user_id) references public.projects(id, user_id) on delete cascade
);
create index quotes_project_id_idx on public.quotes (project_id);

-- Same rules as the other freelancer tables
do $$
declare t text;
begin
	foreach t in array array['project_steps', 'usage_rights', 'quotes'] loop
		execute format('alter table public.%I enable row level security', t);
		execute format('create policy "Freelancer reads own rows" on public.%I for select to authenticated using (user_id = (select auth.uid()))', t);
		execute format('create policy "Freelancer creates own rows" on public.%I for insert to authenticated with check (user_id = (select auth.uid()))', t);
		execute format('create policy "Freelancer updates own rows" on public.%I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
		execute format('create policy "Freelancer deletes own rows" on public.%I for delete to authenticated using (user_id = (select auth.uid()))', t);
		execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at()', t || '_set_updated_at', t);
	end loop;
end $$;

-- Existing projects get the standard workflow
insert into public.project_steps (user_id, project_id, position, label, step_type)
select p.user_id, p.id, s.position, s.label, s.step_type::public.step_type
from public.projects p
cross join (values
	(0, 'Briefing', 'document'),
	(1, 'Debriefing', 'client_approval'),
	(2, 'Quote', 'client_approval'),
	(3, 'Contract', 'client_approval'),
	(4, 'Work', 'board_tasks'),
	(5, 'Invoice', 'payment')
) as s(position, label, step_type);
