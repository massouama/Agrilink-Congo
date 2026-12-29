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

## Mise en ligne

- **CI** : à chaque push sur une branche, vérifie les types, compile, puis se connecte avec chaque rôle et ouvre les pages.
- **Pré-production** : chaque push sur `main` rejoue la CI, puis met la pré-prod à jour.
- **Production** : bouton *Run workflow* dans *Actions → Mettre en production*. Met en ligne exactement la version présente en pré-prod.

Installation du serveur, adresses, sauvegardes et retour en arrière : [deploy/README.md](deploy/README.md).

## Données de démonstration

Pour voir la plateforme en activité (producteurs, commandes, factures et livraisons inventés), après `npm run db:seed` :

```bash
npm run db:demo         # ajoute les données
npm run db:demo:clear   # les retire, ainsi que les commandes passées sur ces produits
```

À ne pas lancer sur la base de production.
