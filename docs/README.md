# Documentation Agrilink-Congo

> Documentation generee automatiquement par analyse du code source via Claude + MCP GitHub.
> Derniere mise a jour : 30 mars 2026

## Qu'est-ce qu'Agrilink-Congo ?

Agrilink-Congo est une marketplace agricole qui connecte **producteurs**, **acheteurs** et **transporteurs** au Congo. La plateforme gere l'integralite du cycle de vie d'une commande agricole, de la publication du produit jusqu'au remboursement eventuel.

---

## Structure de la documentation

| Document | Description |
|---|---|
| [Roles et Permissions](./roles-permissions.md) | Qui peut faire quoi sur la plateforme |
| [Processus Commande](./processus/commande.md) | Cycle de vie complet d'une commande |
| [Processus Livraison](./processus/livraison.md) | Cycle de vie d'une livraison |
| [Processus Paiement & Facture](./processus/paiement-facturation.md) | Flux financier complet |

---

## Acteurs de la plateforme

| Role | Description |
|---|---|
| **ADMIN** | Gere la plateforme, acces total a toutes les entites |
| **PRODUCER** | Agriculteur qui publie et vend des produits |
| **BUYER** | Acheteur qui passe des commandes |
| **TRANSPORTER** | Livreur qui prend en charge les livraisons |

---

## Stack technique

- **Framework** : Next.js (App Router) avec TypeScript
- **Base de donnees** : PostgreSQL via Prisma ORM
- **Authentification** : NextAuth
- **UI** : Tailwind CSS
- **Devise** : XAF (Franc CFA)

---

> Ce fichier est genere automatiquement. Ne pas modifier manuellement.
