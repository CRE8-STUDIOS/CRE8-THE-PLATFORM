-- The date the work was delivered belongs on a factuur. Empty means the same day as the factuur.
alter table public.invoices add column delivered_on date;
grant insert (delivered_on), update (delivered_on) on public.invoices to authenticated;

-- Numbers: sending a factuur dated in an earlier month started the count of the next month
-- at 01 again, which gave a number that already existed. Only that part changed here.
CREATE OR REPLACE FUNCTION public.invoices_before_write()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_is_app   boolean := public.is_app_request();
  v_profile  public.profiles;
  v_client   public.clients;
  v_period   text;
  v_counter  integer;
  v_allowed  text[] := array['status','paid_at','reminder_count','last_reminder_at','pdf_path','updated_at'];
begin
  if tg_op = 'INSERT' then
    if v_is_app and new.status <> 'draft' then
      raise exception 'A new factuur starts as a draft.' using errcode = 'P0001';
    end if;
    return new;
  end if;

  if old.status <> 'draft' then
    if v_is_app then
      if new.status = 'draft' then
        raise exception 'Factuur % is sent and can''t go back to draft. Make a credit factuur instead.', old.invoice_number using errcode = 'P0001';
      end if;
      if (to_jsonb(new) - v_allowed) is distinct from (to_jsonb(old) - v_allowed) then
        raise exception 'Factuur % is sent and locked. Make a credit factuur to correct it.', old.invoice_number using errcode = 'P0001';
      end if;
    end if;
    if new.status = 'paid' and new.paid_at is null then new.paid_at := now(); end if;
    if new.status = 'sent' then new.paid_at := null; end if;
    return new;
  end if;

  select coalesce(sum(round(l.quantity * l.unit_price, 2)), 0)
    into new.subtotal
    from public.invoice_lines l where l.invoice_id = new.id;

  if new.vat_treatment = 'standard' then
    select coalesce(sum(g.vat), 0) into new.vat_total
      from (select round(sum(l.quantity * l.unit_price) * l.vat_rate / 100.0, 2) as vat
              from public.invoice_lines l where l.invoice_id = new.id
             group by l.vat_rate) g;
  else
    new.vat_total := 0;
  end if;
  new.total := new.subtotal + new.vat_total;

  if new.status <> 'draft' then
    if not exists (select 1 from public.invoice_lines l where l.invoice_id = new.id) then
      raise exception 'A factuur needs at least one line before it can be sent.' using errcode = 'P0001';
    end if;

    select * into v_profile from public.profiles where id = new.user_id for update;
    select * into v_client  from public.clients  where id = new.client_id;

    new.issue_date := coalesce(new.issue_date, (now() at time zone 'Europe/Amsterdam')::date);
    new.due_date   := coalesce(new.due_date, new.issue_date + v_profile.payment_term_days);
    new.sent_at    := now();

    v_period := to_char(new.issue_date, 'YYMM');
    -- The next free number of this month, also when an earlier month was used in between
    select coalesce(max(substring(i.invoice_number from v_period || '([0-9]{2,})$')::integer), 0) + 1
      into v_counter
      from public.invoices i
     where i.user_id = new.user_id and i.invoice_number is not null;
    if v_profile.invoice_counter_period = v_period then
      v_counter := greatest(v_counter, v_profile.invoice_counter + 1);
    end if;
    update public.profiles
       set invoice_counter_period = v_period, invoice_counter = v_counter
     where id = new.user_id;

    new.invoice_number := coalesce(v_profile.invoice_prefix, '') || v_period ||
                          case when v_counter < 100 then lpad(v_counter::text, 2, '0') else v_counter::text end;

    new.issuer_details := jsonb_build_object(
      'name', v_profile.name, 'business_name', v_profile.business_name,
      'kvk_number', v_profile.kvk_number, 'btw_number', v_profile.btw_number, 'iban', v_profile.iban,
      'street', v_profile.street, 'postal_code', v_profile.postal_code, 'city', v_profile.city,
      'country', v_profile.country, 'uses_kor', v_profile.uses_kor);
    new.client_details := jsonb_build_object(
      'name', v_client.name, 'company', v_client.company, 'email', v_client.email,
      'street', v_client.street, 'postal_code', v_client.postal_code, 'city', v_client.city,
      'country', v_client.country, 'btw_number', v_client.btw_number);

    if new.status = 'paid' and new.paid_at is null then new.paid_at := now(); end if;
  end if;

  return new;
end;
$function$;
