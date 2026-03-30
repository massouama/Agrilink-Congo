# Roles et Permissions — Agrilink-Congo

> Source : `lib/permissions.ts` + `prisma/schema.prisma`

## Les 4 roles utilisateurs

```mermaid
graph TD
    A[Plateforme Agrilink-Congo]
    A --> ADMIN
    A --> PRODUCER[PRODUCTEUR]
    A --> BUYER[ACHETEUR]
    A --> TRANSPORTER[TRANSPORTEUR]

    ADMIN -->|Acces total| TOUT[Toutes les entites]
    PRODUCER -->|Gere| PRODUITS[Ses produits]
    PRODUCER -->|Consulte| COMMANDES_P[Ses commandes recues]
    PRODUCER -->|Consulte| FACTURES_P[Ses factures emises]
    BUYER -->|Passe| COMMANDES_B[Ses commandes]
    BUYER -->|Paie| FACTURES_B[Ses factures]
    TRANSPORTER -->|Prend en charge| LIVRAISONS[Ses livraisons]
```

---

## Matrice de permissions detaillee

### Commandes

| Action | ADMIN | PRODUCTEUR | ACHETEUR | TRANSPORTEUR |
|---|---|---|---|---|
| Voir toutes les commandes | ✅ | ❌ | ❌ | ❌ |
| Voir ses commandes | ✅ | ✅ | ✅ | ❌ |
| Creer une commande | ✅ | ❌ | ✅ | ❌ |
| Changer statut commande | ✅ | ✅ | ✅ | ❌ |

### Factures

| Action | ADMIN | PRODUCTEUR | ACHETEUR | TRANSPORTEUR |
|---|---|---|---|---|
| Voir toutes les factures | ✅ | ❌ | ❌ | ❌ |
| Voir sa facture | ✅ | ✅ (si producerId) | ✅ (si buyerId) | ❌ |
| Enregistrer un paiement | ✅ | ❌ | ✅ (si buyerId) | ❌ |
| Contester une facture | ✅ | ✅ | ✅ | ❌ |

### Livraisons

| Action | ADMIN | PRODUCTEUR | ACHETEUR | TRANSPORTEUR |
|---|---|---|---|---|
| Voir les livraisons | ✅ | ❌ | ❌ | ✅ (ses livraisons) |
| Accepter une livraison | ✅ | ❌ | ❌ | ✅ |
| Mettre a jour le statut | ✅ | ❌ | ❌ | ✅ |

### Produits

| Action | ADMIN | PRODUCTEUR | ACHETEUR | TRANSPORTEUR |
|---|---|---|---|---|
| Publier un produit | ✅ | ✅ | ❌ | ❌ |
| Modifier un produit | ✅ | ✅ (si producerId) | ❌ | ❌ |
| Consulter les produits publies | ✅ | ✅ | ✅ | ✅ |

---

## Statuts du compte utilisateur

```mermaid
stateDiagram-v2
    [*] --> PENDING_VERIFICATION : Inscription
    PENDING_VERIFICATION --> ACTIVE : Verification OK
    PENDING_VERIFICATION --> REJECTED : Verification echouee
    ACTIVE --> SUSPENDED : Infraction
    ACTIVE --> DISABLED : Compte ferme
    SUSPENDED --> ACTIVE : Retablissement
```

---

> Source : `prisma/schema.prisma` — enum `AccountStatus` et `UserRole`
> Source : `lib/permissions.ts`
