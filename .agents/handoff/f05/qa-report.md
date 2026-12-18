# QA F05 — Gestion des équipes

Branche : `feature/f05-team-management` · HEAD : `239700b` · Type : `front`

VERDICT: FAIL

| Critère / contrôle | Résultat | Preuve |
|---|---|---|
| AC-13 | PASS (intégration) | `tests/teams.test.mjs` : PGlite vérifie création, unicité insensible à casse/espaces, deux affectations, idempotence, renommage, retrait ; harness PASS. |
| AC-13 | PASS (UI simulée) | `e2e/team-management.spec.ts` : création/affectations/renommage/retrait, archive et affectation après reload ; harness E2E PASS. |
| AC-14 | PASS (intégration) | PGlite vérifie nom et affectation conservés à l’archive, refus d’affectation à équipe archivée et refus des membres sur RPC admin et tables. |
| AC-14 | PASS (UI simulée) | E2E confirme l’archive avec membre, absente des choix actifs après rechargement. |
| Autorisations | PASS (base isolée) | Rôle `authenticated` membre : sélections tables/RPC et opérations admin rejetées. |
| Harness | PASS réutilisé | `.agents/state/verify-result.json` : PASS, `gitHead=239700b`, `uncommittedFiles=0`, scope `front`, spec `e2e/team-management.spec.ts`; typecheck/lint/unit/build/e2e PASS. |
| Inspection navigateur | NOT_VERIFIED | `start-preview.sh` n’a pas pu écrire `.agents/state/logs/preview-build.log` (Operation not permitted). Sa preview locale affiche le mode local : `src/config/storageMode.ts` force `local` sur loopback, et `app.config.js` ne construit `supabase` qu’avec `VERCEL=1` hors dev. Le build cloud simulé et les interceptions existent seulement dans Playwright (`e2e/team-management.spec.ts`), non dans la preview. CUA n’expose aucun navigateur ni interception réseau ; pas d’inspection @Browser, visuelle 375/1440 px, console/réseau ou parcours manuel possible. |

Limites : E2E utilise une API Supabase simulée ; PGlite valide autorisations et logique SQL isolément. Concurrence réelle entre transactions non prouvée (signalée par build-report).

Aucun fichier applicatif modifié. Fichiers non suivis préexistants `admin-year-management` et `f03` préservés.
