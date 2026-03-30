# Processus Commande — Agrilink-Congo

> Source : `lib/status-transitions.ts` — `ORDER_TRANSITIONS`
> Source : `prisma/schema.prisma` — model `Order`

## Description fonctionnelle

Une commande implique un **acheteur** et un **producteur**. Elle passe par 13 statuts possibles depuis sa creation jusqu'a sa resolution finale (livraison, annulation, remboursement ou litige).

**Acteurs impliques :** Acheteur, Producteur, Transporteur, Admin

---

## Cycle de vie complet

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Acheteur cree la commande
    DRAFT --> PENDING : Soumission
    DRAFT --> CANCELLED : Annulation avant soumission

    PENDING --> CONFIRMED : Producteur confirme
    PENDING --> CANCELLED : Annulation

    CONFIRMED --> PROCESSING : Preparation demarree
    CONFIRMED --> CANCELLED : Annulation

    PROCESSING --> READY_FOR_PICKUP : Commande prete
    PROCESSING --> CANCELLED : Annulation

    READY_FOR_PICKUP --> ASSIGNED : Transporteur assigne
    READY_FOR_PICKUP --> CANCELLED : Annulation

    ASSIGNED --> IN_PICKUP : Collecte en cours
    ASSIGNED --> CANCELLED : Annulation

    IN_PICKUP --> IN_TRANSIT : Collecte reussie
    IN_PICKUP --> FAILED : Echec collecte

    IN_TRANSIT --> DELIVERED : Livraison reussie
    IN_TRANSIT --> FAILED : Echec livraison

    DELIVERED --> DISPUTED : Litige ouvert
    DELIVERED --> REFUNDED : Remboursement

    FAILED --> DISPUTED : Litige
    FAILED --> REFUNDED : Remboursement
    FAILED --> PENDING : Nouvelle tentative

    DISPUTED --> REFUNDED : Resolution remboursement
    DISPUTED --> DELIVERED : Resolution livraison
    DISPUTED --> CANCELLED : Resolution annulation

    CANCELLED --> [*]
    REFUNDED --> [*]
```

---

## Etapes detaillees du parcours standard

| Etape | Statut | Acteur | Action |
|---|---|---|---|
| 1 | `DRAFT` | Acheteur | Cree la commande, choisit les produits |
| 2 | `PENDING` | Acheteur | Soumet la commande |
| 3 | `CONFIRMED` | Producteur | Accepte la commande |
| 4 | `PROCESSING` | Producteur | Prepare les produits |
| 5 | `READY_FOR_PICKUP` | Producteur | Marque la commande comme prete |
| 6 | `ASSIGNED` | Admin/Systeme | Assigne un transporteur |
| 7 | `IN_PICKUP` | Transporteur | Part collecter la commande |
| 8 | `IN_TRANSIT` | Transporteur | Commande en route vers acheteur |
| 9 | `DELIVERED` | Transporteur | Livraison confirmee |

---

## Cas particuliers

### Echec de livraison
`IN_PICKUP` ou `IN_TRANSIT` → `FAILED` → possible re-tentative (`PENDING`) ou litige (`DISPUTED`)

### Litige
`DELIVERED` ou `FAILED` → `DISPUTED` → resolution par Admin : `REFUNDED`, `DELIVERED`, ou `CANCELLED`

---

## Composition financiere d'une commande

| Champ | Description |
|---|---|
| `subtotal` | Montant des produits HT |
| `deliveryFee` | Frais de livraison |
| `commission` | Commission plateforme |
| `totalAmount` | Montant total TTC |
| `currency` | XAF (Franc CFA) par defaut |

---

> Source : `lib/status-transitions.ts` — `ORDER_TRANSITIONS` + `isValidOrderTransition()`
