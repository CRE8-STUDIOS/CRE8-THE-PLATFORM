-- Tax rules for 2027. The rows for 2026 stay as they are, and running this twice changes nothing.
-- kvk_registration_fee is left out: KVK has not published the 2027 amount yet, so the app uses 2026.

insert into public.tax_rules (year, key, value, description) values
  (2027, 'btw_rate_standard', 21, 'Standard btw rate in percent'),
  (2027, 'btw_rate_reduced', 9, 'Reduced btw rate in percent'),
  (2027, 'btw_rate_zero', 0, 'Zero btw rate in percent'),
  (2027, 'kor_turnover_limit', 20000, 'KOR: maximum turnover per year, excluding btw, in euro'),
  (2027, 'hours_criterion', 1225, 'Urencriterium: minimum hours per calendar year'),
  (2027, 'zelfstandigenaftrek', 900, 'Self-employed deduction in euro'),
  (2027, 'startersaftrek', 10, 'Starter deduction in euro, on top of the zelfstandigenaftrek; ends in 2028'),
  (2027, 'vpb_rate_low', 19, 'Vennootschapsbelasting rate in percent up to the bracket'),
  (2027, 'vpb_rate_high', 25.8, 'Vennootschapsbelasting rate in percent above the bracket'),
  (2027, 'vpb_bracket', 200000, 'Vennootschapsbelasting bracket limit in euro'),
  (2027, 'gebruikelijk_loon', 60000, 'Minimum salary a dga pays themselves from a bv, in euro'),
  (2027, 'bewaarplicht_years', 7, 'Years to keep business records')
on conflict (year, key) do nothing;
