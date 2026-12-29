# Agrilink-Congo
Projet important pour le développement de l’agriculture et de l’économie au Congo


## Lancer en local

```bash
npm install
cp .env.example .env        # renseigner DATABASE_URL et AUTH_SECRET
npx prisma generate
npx prisma db push
npm run db:seed             # comptes de test, jamais sur la base de production
npm run dev
```

## CI/CD (GitHub Actions)

- **CI** : à chaque push sur une branche, vérifie les types, compile, puis se connecte avec chaque rôle et ouvre les pages.
- **Deploy** : à chaque push sur `main`, rejoue la CI, publie l'image `ghcr.io/massouama/agrilink-congo`, met à jour le schéma de la base et prévient l'hébergeur.

GitHub stocke et publie l'image, mais n'exécute pas le site : il faut un hébergeur capable de lancer une image Docker (Render, Railway, un VPS…).

Secrets à créer dans *Settings → Secrets and variables → Actions* :

| Secret | Valeur |
|---|---|
| `DATABASE_URL` | URL de la base de production |
| `DEPLOY_HOOK_URL` | URL de déploiement fournie par l'hébergeur |

Sans ces secrets, l'image est publiée mais rien n'est mis en ligne.

Variables à définir chez l'hébergeur : `DATABASE_URL`, `AUTH_SECRET`, `NEXT_PUBLIC_APP_URL`, `RESEND_API_KEY`, `EMAIL_FROM`, `CINETPAY_API_KEY`, `CINETPAY_SITE_ID`.

## Données de démonstration

Pour voir la plateforme en activité (producteurs, commandes, factures et livraisons inventés), après `npm run db:seed` :

```bash
npm run db:demo         # ajoute les données
npm run db:demo:clear   # les retire, ainsi que les commandes passées sur ces produits
```

À ne pas lancer sur la base de production.
