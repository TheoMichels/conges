# QA F03 — cycle 3 (HEAD 603e6a7)
VERDICT: FAIL

| AC | Résultat | Preuve |
|---|---|---|
| AC-06 | PASS | PGlite `tests/annualEntitlements.test.mjs` : après migration, une année préexistante a `active=true`. `e2e/annual-entitlements.spec.ts` vérifie état vide, brouillon invisible, activation et rechargement. |
| AC-07 | PASS | PGlite vérifie soldes 29,5, override zéro = 27,5, mode auto = 29,5 ; E2E vérifie saisie 1,5 et totaux admin/membre. |
| AC-08 | PASS | PGlite vérifie report fixe = 2 et saisie après correction sans altérer `initial_leave=30`. E2E retarde la requête de saisie, enregistre 30 côté admin, la libère et vérifie après reload le solde 33,5 ; `planWrites=0`. |
| AC-09 | PASS | PGlite vérifie permissions, propriété, compte actif et agrégat sans libellé privé ; E2E vérifie l’accès membre et la confidentialité de l’agrégat. |

## Harness
- Réutilisé : `.agents/state/verify-result.json` PASS, `gitHead=603e6a7`, `uncommittedFiles=0`, scope `front`.
- typecheck PASS · lint PASS · unit PASS · build PASS · e2e PASS.

## Inspection navigateur
- Preview `http://localhost:4173` démarrée puis arrêtée.
- Tentative `createBrowserTab("iab", ...)` échouée (« Browser is not available: iab ») ; inventaire CUA actualisé : `browsers: []`.
- Vues 375/1440 px, parcours visible, console et réseau non inspectables. Aucun navigateur personnel utilisé.
- E2E utilise des réponses Supabase simulées ; PGlite couvre migration et politiques en base isolée.
- Verdict FAIL uniquement car inspection navigateur front obligatoire non effectuée, faute de navigateur intégré accessible.
