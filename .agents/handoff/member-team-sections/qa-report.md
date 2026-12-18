# QA — Sections membres et équipes

Branche : `feature/member-team-sections` · HEAD : `c424fd1` · Type : `front`

VERDICT: FAIL

| AC / contrôle | Résultat | Preuve |
|---|---|---|
| AC-01 | PASS (E2E simulé) | `e2e/team-management.spec.ts` : deux affectations, retrait de toutes les équipes, reload, les deux cases restent décochées. Bouton activation présent ; `e2e/company-accounts.spec.ts` couvre désactivation/réactivation admin et persistance après reload. |
| AC-02 | PASS (E2E simulé) | Même spec : création, renommage, bouton « Supprimer » archive, archive conserve nom et membre, sortie des choix actifs après reload. |
| AC-03 recherche/vide | PASS | Recherche sans résultat affiche `members-empty` et retire la ligne du DOM. État vide équipes vérifié au début du parcours. |
| AC-03 erreur/réessai | PASS | Réponse invalide après écriture affiche erreur sans faux succès ; clic retry recharge l’équipe et efface l’erreur. |
| AC-03 droits | PASS (UI simulée) | `e2e/company-accounts.spec.ts` vérifie bouton absent pour membre, accès URL refusé ; admin peut désactiver/réactiver. |
| Mobile 375 px | PASS (E2E) | `team-management.spec.ts` fixe 375×812, vérifie overflow horizontal ≤375 à deux états et cible tactile visible ≥44 px pour 6 contrôles. |
| Harness | PASS réutilisé | `.agents/state/verify-result.json` : PASS, HEAD `c424fd1`, 0 fichier non commité, scope `front`, specs `e2e/team-management.spec.ts e2e/company-accounts.spec.ts`; typecheck/lint/unit/build/e2e PASS. |
| Inspection @Browser | NOT_VERIFIED | Retest : `cua.getState()` liste `browsers: []`; `getBrowser({id:"iab"})` répond « Browser is not available: iab ». Pas d’inspection visuelle, console/réseau ni parcours manuel réel. |

Limites : parcours E2E utilisent des réponses simulées ; pas de vérification base/API isolée pour cette feature. L’E2E 375 px vérifie les dimensions DOM mais ne remplace pas l’inspection visuelle @Browser obligatoire, toujours inaccessible. Aucune écriture distante ou modification applicative.
