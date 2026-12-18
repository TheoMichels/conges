# Stockage local de Holy

En mode local, Holy utilise AsyncStorage, qui s’appuie sur le stockage local du navigateur sur le web. La clé `@holy_year_plans_v1` contient les plans annuels au format JSON. Le code normalise et valide les plans avec les schémas Zod de `src/types/yearPlan.ts`. À la première ouverture sans données locales, Holy crée un plan vide pour l’année en cours.

## Modes de stockage

- `npm run web` démarre en mode local. Les origines de loopback, dont `localhost` et `127.0.0.1`, restent en mode local.
- Les builds de préproduction et de production Vercel utilisent Supabase sur une origine distante. Le cache cloud est isolé par compte avec la clé `@holy_cloud_year_plans_<id utilisateur>`.

Le navigateur isole les données par protocole, hôte et port. Les adresses `http://localhost:8081` et `http://127.0.0.1:8081` ont donc chacune leur propre stockage.

## Reprise des anciennes données

Lors de la mise en place de l’isolation du stockage, Holy conserve les données antérieures dans `@holy_legacy_quarantine_v1`. L’interface de récupération permet de les restaurer en mode local si l’espace est vide. Lorsqu’il retrouve les anciennes clés `@holidays_year_plans_v1` ou `conges:yearPlans`, Holy normalise leurs données et les enregistre sous la clé actuelle.

Pour inspecter les données, ouvrir l’onglet **Application** ou **Stockage** des outils de développement et sélectionner l’origine du site dans **Stockage local**.
