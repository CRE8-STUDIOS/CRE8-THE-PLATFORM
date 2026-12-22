-- Who to email when a client answers something in the portal. Only for projects the client can open.
create function public.portal_contact(p_project_id uuid)
returns table (freelancer_name text, freelancer_email text, project_title text, client_name text)
language sql
stable
security definer
set search_path to ''
as $$
	select coalesce(pr.business_name, pr.name), u.email::text, p.title, coalesce(c.company, c.name)
	from public.projects p
	join public.profiles pr on pr.id = p.user_id
	join auth.users u on u.id = p.user_id
	left join public.clients c on c.id = p.client_id
	where p.id = p_project_id and public.client_has_project(p_project_id);
$$;
revoke execute on function public.portal_contact(uuid) from public, anon;
grant execute on function public.portal_contact(uuid) to authenticated;

-- Deletes the account of the person who asks, with everything that belongs to it.
-- The app checks the password and removes the uploaded files first.
create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path to ''
as $$
declare
	v_user uuid := auth.uid();
begin
	if v_user is null then
		raise exception 'Log in first.' using errcode = '42501';
	end if;
	-- Credit facturen point at the factuur they correct, so they go first
	delete from public.invoices where user_id = v_user and credits_invoice_id is not null;
	delete from auth.users where id = v_user;
end;
$$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
