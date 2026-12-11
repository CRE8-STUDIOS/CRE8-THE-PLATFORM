-- profiles uses column level update rights, so the new defaults need their own grant
grant update (default_workflow, default_vat_rate, tax_reserve_percent) on public.profiles to authenticated;
