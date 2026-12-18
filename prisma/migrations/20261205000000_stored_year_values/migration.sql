BEGIN;

-- Fériés : la valeur est désormais toujours stockée dans public_holidays (calculée à la création
-- de l'année, modifiable par l'admin). La colonne holiday_override n'a plus de raison d'être.
ALTER TABLE holy.year_plans ALTER COLUMN public_holidays TYPE numeric(6,2);
UPDATE holy.year_plans SET public_holidays = coalesce(
  holiday_override,
  CASE WHEN year ~ '^[0-9]{4}$' AND year::int BETWEEN 1900 AND 2100 THEN holy.automatic_holidays(year::int) ELSE public_holidays END
);
ALTER TABLE holy.year_plans DROP CONSTRAINT annual_rights_nonnegative;
ALTER TABLE holy.year_plans DROP COLUMN holiday_override;
ALTER TABLE holy.year_plans ADD CONSTRAINT annual_rights_nonnegative CHECK (initial_leave >= 0 AND csupp >= 0 AND public_holidays >= 0);

-- Reportés auto : solde restant de l'année précédente de la personne (0 si elle n'existe pas).
CREATE FUNCTION holy.suggested_carry(uid uuid, y integer) RETURNS numeric LANGUAGE sql STABLE SET search_path = pg_catalog AS $$
 SELECT coalesce((SELECT p.initial_leave+p.carried_over+p.csupp+p.public_holidays-holy.plan_taken(p.id) FROM holy.year_plans p WHERE p.user_id=uid AND p.year=(y-1)::text),0)
$$;

-- carried / holiday à NULL = valeur calculée automatiquement (reportés de N-1, fériés par défaut de l'année).
CREATE OR REPLACE FUNCTION holy.admin_save_year(target uuid, target_year text, initial numeric, carried numeric, supplementary numeric, holiday numeric, activate boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE y integer; carry numeric; holidays numeric;
BEGIN
 IF NOT holy.is_admin() THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 IF target_year !~ '^[0-9]{4}$' OR target_year::int NOT BETWEEN 1900 AND 2100 OR initial IS NULL OR supplementary IS NULL OR activate IS NULL OR initial<0 OR supplementary<0 OR coalesce(holiday,0)<0 OR round(initial,2)<>initial OR round(coalesce(carried,0),2)<>coalesce(carried,0) OR round(supplementary,2)<>supplementary OR round(coalesce(holiday,0),2)<>coalesce(holiday,0) OR NOT EXISTS (SELECT 1 FROM holy.members WHERE user_id=target) THEN RAISE EXCEPTION 'invalid annual rights'; END IF;
 y:=target_year::int;
 carry:=coalesce(carried,holy.suggested_carry(target,y));
 holidays:=coalesce(holiday,holy.automatic_holidays(y));
 INSERT INTO holy.year_plans(id,user_id,year,initial_leave,carried_over,csupp,public_holidays,active)
 VALUES (md5(random()::text || clock_timestamp()::text),target,target_year,initial,carry,supplementary,holidays,activate)
 ON CONFLICT (user_id,year) DO UPDATE SET initial_leave=excluded.initial_leave,carried_over=excluded.carried_over,csupp=excluded.csupp,public_holidays=excluded.public_holidays,active=holy.year_plans.active OR excluded.active;
END $$;

DROP FUNCTION holy.admin_years(text);
CREATE FUNCTION holy.admin_years(target_year text) RETURNS TABLE(user_id uuid, email text, display_name text, active boolean, plan_id text, year_active boolean, initial_leave numeric, carried_over numeric, csupp numeric, public_holidays numeric, automatic_holidays numeric, taken numeric, remaining numeric, suggested_carry numeric) LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
BEGIN
 IF NOT holy.is_admin() THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 IF target_year !~ '^[0-9]{4}$' OR target_year::int NOT BETWEEN 1900 AND 2100 THEN RAISE EXCEPTION 'invalid year'; END IF;
 RETURN QUERY SELECT m.user_id,u.email::text,coalesce(m.display_name,split_part(u.email,'@',1)),m.active,p.id,p.active,p.initial_leave,p.carried_over,p.csupp,p.public_holidays,holy.automatic_holidays(target_year::int),coalesce(holy.plan_taken(p.id),0),
 p.initial_leave+p.carried_over+p.csupp+p.public_holidays-coalesce(holy.plan_taken(p.id),0),
 holy.suggested_carry(m.user_id,target_year::int)
 FROM holy.members m JOIN auth.users u ON u.id=m.user_id LEFT JOIN holy.year_plans p ON p.user_id=m.user_id AND p.year=target_year ORDER BY u.email;
END $$;

REVOKE ALL ON FUNCTION holy.suggested_carry(uuid,integer), holy.admin_years(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION holy.admin_years(text) TO authenticated;
COMMIT;
