import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const admin = "00000000-0000-4000-8000-000000000001";
const member = "00000000-0000-4000-8000-000000000002";
const other = "00000000-0000-4000-8000-000000000003";
const migrations = ["20261017000000_holidays_multischema", "20261106000000_annual_work_percentage", "20261126000000_company_accounts", "20261127000000_remove_work_percentage", "20261128000000_annual_entitlements", "20261129000000_admin_year_catalog"];

test("F03: reprise, activation et autorisations en base isolée", async () => {
  const db = new PGlite();
  try {
    await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
      CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY,email text,email_confirmed_at timestamptz);
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      GRANT USAGE ON SCHEMA auth TO authenticated;
      INSERT INTO auth.users VALUES ('${admin}','michelstheo1@gmail.com',now()),('${member}','member@example.com',now()),('${other}','other@example.com',now());`);
    for (const name of migrations.slice(0, 4)) await db.exec(readFileSync(`prisma/migrations/${name}/migration.sql`, "utf8"));
    await db.exec(`INSERT INTO holy.members(user_id) VALUES ('${admin}'),('${member}'),('${other}') ON CONFLICT DO NOTHING;
      INSERT INTO holy.year_plans(id,user_id,year) VALUES ('old','${member}','2023');`);
    await db.exec(readFileSync(`prisma/migrations/${migrations[4]}/migration.sql`, "utf8"));
    await db.exec(readFileSync(`prisma/migrations/${migrations[5]}/migration.sql`, "utf8"));
    assert.equal(Number((await db.query("SELECT holy.entry_days('dates','2024-05-08','2024-05-10','afternoon','afternoon',NULL) AS days")).rows[0].days), 1.5);
    await db.exec(`SET ROLE authenticated; SET request.jwt.claim.sub='${member}'`);
    assert.deepEqual((await db.query("SELECT id, active FROM holy.year_plans WHERE id='old'")).rows, [{ id: "old", active: true }]);
    await assert.rejects(db.query("SELECT * FROM holy.admin_year_catalog()"), /forbidden/i);
    await assert.rejects(db.query(`SELECT holy.admin_save_year('${member}','2024',26,2,1,NULL,false)`), /forbidden/i);
    await assert.rejects(db.query(`INSERT INTO holy.year_plans(id,user_id,year) VALUES ('illicit','${member}','2028')`), /permission denied|row-level security/i);
    await db.exec(`SET request.jwt.claim.sub='${admin}'`);
    await db.query(`SELECT holy.admin_save_year('${member}','2024',26,2,1,NULL,false)`);
    assert.deepEqual((await db.query("SELECT * FROM holy.admin_year_catalog()" )).rows, [{ year: "2024", has_active: false }, { year: "2023", has_active: true }]);
    await db.exec(`SET request.jwt.claim.sub='${member}'`);
    assert.equal((await db.query("SELECT id FROM holy.year_plans WHERE year='2024'")).rows.length, 0);
    await db.exec(`SET request.jwt.claim.sub='${admin}'`);
    await db.query(`SELECT holy.admin_save_year('${member}','2024',26,2,1,NULL,true)`);
    await db.exec(`SET request.jwt.claim.sub='${member}'`);
    const active = (await db.query("SELECT id FROM holy.year_plans WHERE year='2024'")).rows[0].id;
    await db.query(`INSERT INTO holy.leave_entries(id,user_id,plan_id,kind,label,month,days) VALUES ('leave','${member}',$1,'month','privé',0,1.5)`, [active]);
    await assert.rejects(db.query(`UPDATE holy.year_plans SET initial_leave=999 WHERE id=$1`, [active]), /permission denied/i);
    await db.exec(`SET request.jwt.claim.sub='${other}'`);
    await assert.rejects(db.query(`INSERT INTO holy.leave_entries(id,user_id,plan_id,kind,label,month,days) VALUES ('intrusion','${other}',$1,'month','x',0,1)`, [active]), /row-level security/i);
    await db.exec(`SET request.jwt.claim.sub='${admin}'`);
    const aggregate = (await db.query(`SELECT * FROM holy.admin_years('2024')`)).rows.find(row => row.user_id === member);
    assert.equal(Number(aggregate.taken), 1.5);
    assert.equal(Number(aggregate.remaining), 29.5);
    assert.equal(JSON.stringify(aggregate).includes('privé'), false);
    await db.query(`SELECT holy.admin_save_year('${member}','2024',26,2,1,0,true)`);
    assert.equal(Number((await db.query(`SELECT * FROM holy.admin_years('2024')`)).rows.find(row => row.user_id === member).remaining), 27.5);
    await db.query(`SELECT holy.admin_save_year('${member}','2024',26,2,1,NULL,true)`);
    assert.equal(Number((await db.query(`SELECT * FROM holy.admin_years('2024')`)).rows.find(row => row.user_id === member).remaining), 29.5);
    await db.query(`SELECT holy.admin_save_year('${member}','2023',50,0,0,NULL,true)`);
    assert.equal(Number((await db.query(`SELECT * FROM holy.admin_years('2024')`)).rows.find(row => row.user_id === member).carried_over), 2);
    await db.query(`SELECT holy.admin_save_year('${member}','2024',30,2,1,NULL,true)`);
    await db.exec(`SET request.jwt.claim.sub='${member}'`);
    await db.query(`UPDATE holy.leave_entries SET days=2 WHERE id='leave'`);
    assert.equal(Number((await db.query(`SELECT initial_leave FROM holy.year_plans WHERE id=$1`, [active])).rows[0].initial_leave), 30);
    await db.exec(`RESET ROLE; UPDATE holy.members SET active=false WHERE user_id='${member}'; SET ROLE authenticated; SET request.jwt.claim.sub='${member}'`);
    await assert.rejects(db.query(`INSERT INTO holy.leave_entries(id,user_id,plan_id,kind,label,month,days) VALUES ('disabled','${member}',$1,'month','x',0,1)`, [active]), /row-level security/i);
  } finally { await db.close(); }
});

test("Reportés et fériés : valeurs calculées à la création, stockées, modifiables par l'admin et recalculables", async () => {
  const db = new PGlite();
  try {
    await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
      CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY,email text,email_confirmed_at timestamptz);
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      GRANT USAGE ON SCHEMA auth TO authenticated;
      INSERT INTO auth.users VALUES ('${admin}','michelstheo1@gmail.com',now()),('${member}','member@example.com',now());`);
    for (const name of migrations) await db.exec(readFileSync(`prisma/migrations/${name}/migration.sql`, "utf8"));
    await db.exec(`INSERT INTO holy.members(user_id) VALUES ('${admin}'),('${member}') ON CONFLICT DO NOTHING;
      INSERT INTO holy.year_plans(id,user_id,year,initial_leave,carried_over,csupp,holiday_override,public_holidays) VALUES
        ('manual','${member}','2022',20,0,0,2.4,0),('auto','${member}','2023',20,1,2,NULL,0);`);
    await db.exec(readFileSync("prisma/migrations/20261205000000_stored_year_values/migration.sql", "utf8"));
    let role = "RESET ROLE";
    const auto = async year => { await db.exec("RESET ROLE"); try { return Number((await db.query("SELECT holy.automatic_holidays($1::int) AS n", [year])).rows[0].n); } finally { await db.exec(role); } };
    // Lecture brute (hors RLS) pour vérifier ce qui est réellement stocké.
    const plan = async (user, year) => { await db.exec("RESET ROLE"); try { return (await db.query("SELECT carried_over, public_holidays FROM holy.year_plans WHERE user_id=$1 AND year=$2", [user, year])).rows[0]; } finally { await db.exec(role); } };
    const columns = (await db.query("SELECT column_name FROM information_schema.columns WHERE table_schema='holy' AND table_name='year_plans'")).rows.map(row => row.column_name);
    assert.equal(columns.includes("holiday_override"), false);
    // Migration des données existantes : override manuel conservé, sinon valeur automatique figée.
    assert.equal(Number((await plan(member, "2022")).public_holidays), 2.4);
    assert.equal(Number((await plan(member, "2023")).public_holidays), await auto(2023));

    role = "SET ROLE authenticated";
    await db.exec(`SET ROLE authenticated; SET request.jwt.claim.sub='${admin}'`);
    // Création : reportés = solde restant de N-1 (20 + 1 + 2 + fériés 2023), fériés = valeur par défaut de l'année.
    await db.query(`SELECT holy.admin_save_year('${member}','2024',26,NULL,0,NULL,true)`);
    const created = await plan(member, "2024");
    assert.equal(Number(created.carried_over), 23 + await auto(2023));
    assert.equal(Number(created.public_holidays), await auto(2024));
    // Année sans N-1 : reportés à 0.
    await db.query(`SELECT holy.admin_save_year('${member}','2010',26,NULL,0,NULL,true)`);
    assert.equal(Number((await plan(member, "2010")).carried_over), 0);

    // Édition par l'admin : valeurs libres, stockées telles quelles et relues par admin_years.
    await db.query(`SELECT holy.admin_save_year('${member}','2024',26,5,0,7.25,true)`);
    const row = async () => (await db.query(`SELECT * FROM holy.admin_years('2024')`)).rows.find(item => item.user_id === member);
    assert.equal(Number((await row()).carried_over), 5);
    assert.equal(Number((await row()).public_holidays), 7.25);
    assert.equal(Number((await row()).automatic_holidays), await auto(2024));
    assert.equal(Number((await row()).suggested_carry), 23 + await auto(2023));
    assert.equal(Number((await row()).remaining), 26 + 5 + 7.25);

    // Le calcul n'est pas rejoué tout seul : changer N-1 ne touche pas les reportés de N.
    await db.query(`SELECT holy.admin_save_year('${member}','2023',30,1,2,NULL,true)`);
    assert.equal(Number((await plan(member, "2024")).carried_over), 5);
    assert.equal(Number((await row()).suggested_carry), 33 + await auto(2023));

    // Recalcul (bouton refresh) : NULL remet la valeur automatique.
    await db.query(`SELECT holy.admin_save_year('${member}','2024',26,NULL,0,NULL,true)`);
    assert.equal(Number((await plan(member, "2024")).carried_over), 33 + await auto(2023));
    assert.equal(Number((await plan(member, "2024")).public_holidays), await auto(2024));

    // Validation et droits.
    await assert.rejects(db.query(`SELECT holy.admin_save_year('${member}','2024',26,1,0,-1,true)`), /invalid annual rights/);
    await assert.rejects(db.query(`SELECT holy.admin_save_year('${member}','2024',26,1,0,1.234,true)`), /invalid annual rights/);
    await db.exec(`SET request.jwt.claim.sub='${member}'`);
    assert.equal(Number((await db.query("SELECT public_holidays FROM holy.year_plans WHERE year='2024'")).rows[0].public_holidays), await auto(2024));
    await assert.rejects(db.query(`UPDATE holy.year_plans SET carried_over=99, public_holidays=99 WHERE year='2024'`), /permission denied/i);
    await assert.rejects(db.query(`SELECT holy.admin_save_year('${member}','2024',26,NULL,0,NULL,true)`), /forbidden/i);
    await assert.rejects(db.query(`SELECT * FROM holy.admin_years('2024')`), /forbidden/i);
  } finally { await db.close(); }
});
