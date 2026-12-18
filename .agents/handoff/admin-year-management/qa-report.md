# QA — gestion des années dans l’administration

HEAD contrôlé : `021773c` (`feature/admin-year-management`)

Harness réutilisé : PASS, strict/front, HEAD exact, 0 fichier non commité; typecheck, lint, unit, build et E2E PASS (`.agents/state/verify-result.json`). Specs : `e2e/annual-entitlements.spec.ts`, `e2e/company-accounts.spec.ts`.

- AC-01 — PASS : E2E vérifie squelette et menu absent pendant le chargement, menu multi-année/sélection, état vide, erreur et retry catalogue/droits.
- AC-02 — PASS : E2E vérifie année invalide, création, doublon, reprise du brouillon après reload et activation.
- AC-03 — PASS : E2E vérifie validation, report après reload, éditions/sauvegardes, fériés auto/manuels et persistance après reload.
- AC-04 — PASS : E2E vérifie recherche/activation, calculs, accès membre, viewport 375 px sans débordement et protection contre sauvegarde tardive.

Repli navigateur : CUA n’expose aucun @Browser (`Browser is not available: iab`). `capture-screens.mjs` a contrôlé `/` à 375 et 1440 px : zéro erreur console/pageerror, réponse HTTP >= 400 ou débordement (`screens/capture-report.json`). Preview arrêtée. L’inspection interactive du parcours admin n’a donc pas été possible.

Limite : inspection visuelle interactive @Browser indisponible; parcours admin vérifiés par Playwright headless.

VERDICT: PASS
