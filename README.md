# Holy

Holy est une application de gestion des congés. On y saisit des journées ou demi-journées, on suit son solde annuel et, en mode connecté, on consulte le calendrier de son équipe. L’administration gère les années, les droits et les équipes.

## Stack

Expo, React Native Web et TypeScript pour l’interface. AsyncStorage pour le mode local. Supabase Auth et PostgreSQL pour le mode connecté, avec des migrations Prisma. Le site est déployé sur Vercel.

## Démarrer en local

Avec Node.js 24 et npm, lancer depuis la racine du dépôt.

```sh
npm ci
npm run web
```

Ouvrir [localhost:8081](http://localhost:8081). Le mode local fonctionne sans compte ni configuration Supabase. Les variables de déploiement sont listées dans [.env.example](.env.example).

`npm run build` génère le site dans `dist/`. `npm test` lance les tests unitaires et d’intégration. `npx playwright install chromium` installe le navigateur utilisé par `npm run test:e2e`.

[Stockage local](docs/LOCAL_STORAGE.md) · [Spécification des congés en entreprise](docs/COMPANY_LEAVE_SPEC.md)
