# SportPotes

Application de sport entre amis : objectifs partagés, body score, séances avec exercices animés, minuteur et défis. Elle s'installe sur l'écran d'accueil (Android et iPhone), sans magasin d'applications et sans frais.

## Comment ça marche

- L'application est une page web installable (React, Vite), hébergée gratuitement par GitHub Pages.
- Les comptes et les données partagées sont dans une base Supabase (formule gratuite).
- Sans base configurée, elle tourne en **mode démonstration** avec des amis fictifs.

## Mise en service

1. Créer un projet sur [supabase.com](https://supabase.com).
2. Dans **SQL Editor**, coller tout le contenu de `supabase/schema.sql` et l'exécuter une fois.
3. Dans **Authentication > Sign In / Providers > Email**, désactiver « Confirm email » (le service d'e-mail gratuit n'écrit qu'aux membres du projet Supabase) et mettre la longueur minimale du mot de passe à 8.
4. Mettre l'adresse du projet et la clé **publishable** dans un fichier `.env.production` :
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_KEY=sb_publishable_xxxx
   ```
   Ces deux valeurs sont publiques. Ne jamais y mettre une clé `secret` ou `service_role`.
5. Dans les réglages GitHub du dépôt, **Pages > Source : GitHub Actions**. Chaque ajout sur `main` met l'application en ligne.
6. Lire le code d'invitation dans **SQL Editor** : `select invite_code from public.app_config;`, puis créer son compte avec. Le premier compte créé est l'administrateur. Les suivants utilisent le même code, affiché dans Paramètres. Ne pas mettre ce code dans le dépôt : il est public.

Supabase met un projet gratuit en pause après environ 7 jours presque sans utilisation. Il se relance depuis son tableau de bord, sans perte de données.

## Qui voit quoi

| Information | Moi | Mes amis | Administrateur, dans l'application |
| --- | --- | --- | --- |
| Poids, taille, âge, IMG | oui | non | non |
| Body score | oui | si je l'active | si je l'active |
| Objectifs | oui | sauf si privés | sauf si privés |
| Détail des séances, charges, activités personnelles | oui | non, seulement le nombre sur 7 jours | non, seulement le nombre sur 7 jours |
| Défis et avancement | oui | oui, sauf défis entre invités | oui, sauf défis entre invités |
| Adresse e-mail | oui | non | oui |

Ces règles sont appliquées par la base (`supabase/schema.sql`) et vérifiées par `tests/sql/rules.sql`. La personne qui possède le projet Supabase peut, elle, lire toute la base.

## Développer

```
npm install
npm run dev         # application en local
npm test            # calculs, minuteur, exercices
npm run test:sql    # règles de la base (PostgreSQL local, variables PG*)
npm run build:demo  # démo en un seul fichier : dist-demo/demo.html
```

Pour ajouter un exercice : `src/exercises/data.ts`. Les textes sont dans `src/i18n.ts`.
