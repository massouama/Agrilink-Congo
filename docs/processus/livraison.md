# Processus Livraison — Agrilink-Congo

> Source : `lib/status-transitions.ts` — `DELIVERY_TRANSITIONS`
> Source : `prisma/schema.prisma` — model `Delivery`

## Description fonctionnelle

Chaque commande confirmee genere automatiquement une **Livraison**. Le transporteur prend en charge la livraison depuis l'entrepot du producteur jusqu'a l'adresse de l'acheteur.

**Acteurs impliques :** Admin, Transporteur

---

## Cycle de vie complet

```mermaid
stateDiagram-v2
    [*] --> UNASSIGNED : Creation automatique avec la commande

    UNASSIGNED --> ASSIGNED : Admin assigne un transporteur

    ASSIGNED --> ACCEPTED : Transporteur accepte la mission
    ASSIGNED --> CANCELLED : Transporteur refuse

    ACCEPTED --> PICKUP_IN_PROGRESS : Transporteur se deplace
    ACCEPTED --> CANCELLED : Annulation avant collecte

    PICKUP_IN_PROGRESS --> COLLECTED : Produits collectes
    PICKUP_IN_PROGRESS --> FAILED : Echec collecte

    COLLECTED --> ON_ROUTE : En route vers acheteur
    COLLECTED --> FAILED : Echec apres collecte

    ON_ROUTE --> DELIVERED : Livraison reussie
    ON_ROUTE --> FAILED : Echec en route

    FAILED --> ASSIGNED : Nouvelle tentative
    FAILED --> CANCELLED : Annulation definitive

    DELIVERED --> [*]
    CANCELLED --> [*]
```

---

## Etapes detaillees

| Etape | Statut | Acteur | Action |
|---|---|---|---|
| 1 | `UNASSIGNED` | Systeme | Livraison cree automatiquement |
| 2 | `ASSIGNED` | Admin | Transporteur assigne |
| 3 | `ACCEPTED` | Transporteur | Accepte la mission |
| 4 | `PICKUP_IN_PROGRESS` | Transporteur | Se rend chez le producteur |
| 5 | `COLLECTED` | Transporteur | Confirme la collecte des produits |
| 6 | `ON_ROUTE` | Transporteur | En route vers l'acheteur |
| 7 | `DELIVERED` | Transporteur | Livraison confirmee |

---

## Donnees tracees

| Champ | Description |
|---|---|
| `pickupAddress` | Adresse de collecte (chez producteur) |
| `deliveryAddress` | Adresse de livraison (acheteur) |
| `scheduledAt` | Date/heure prevue de livraison |
| `pickedUpAt` | Horodatage collecte effective |
| `deliveredAt` | Horodatage livraison effective |

---

## Lien avec la commande

Chaque livraison est liee a une commande unique (`orderId`). Le statut de la livraison influe sur le statut de la commande :

| Statut Livraison | Impact Commande |
|---|---|
| `ASSIGNED` | Commande → `ASSIGNED` |
| `PICKUP_IN_PROGRESS` | Commande → `IN_PICKUP` |
| `ON_ROUTE` | Commande → `IN_TRANSIT` |
| `DELIVERED` | Commande → `DELIVERED` |
| `FAILED` | Commande → `FAILED` |

---

> Source : `lib/status-transitions.ts` — `DELIVERY_TRANSITIONS` + `isValidDeliveryTransition()`
