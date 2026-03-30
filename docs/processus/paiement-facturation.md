# Processus Paiement et Facturation — Agrilink-Congo

> Source : `lib/status-transitions.ts` — `INVOICE_TRANSITIONS` + `PAYMENT_TRANSITIONS`
> Source : `prisma/schema.prisma` — models `Invoice` + `Payment`

## Description fonctionnelle

Une facture est generee par commande. Elle est liee a un acheteur et un producteur. Les paiements sont enregistres individuellement et viennent solder la facture progressivement.

**Acteurs impliques :** Acheteur, Producteur, Admin

---

## Cycle de vie de la facture

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Creation facture

    DRAFT --> ISSUED : Facture emise
    DRAFT --> CANCELLED : Annulation

    ISSUED --> PENDING_PAYMENT : Envoi a l acheteur
    ISSUED --> CANCELLED : Annulation

    PENDING_PAYMENT --> PARTIALLY_PAID : Paiement partiel
    PENDING_PAYMENT --> PAID : Paiement total
    PENDING_PAYMENT --> OVERDUE : Echeance depassee
    PENDING_PAYMENT --> DISPUTED : Litige
    PENDING_PAYMENT --> CANCELLED : Annulation

    PARTIALLY_PAID --> PAID : Solde du reste
    PARTIALLY_PAID --> OVERDUE : Echeance depassee
    PARTIALLY_PAID --> DISPUTED : Litige
    PARTIALLY_PAID --> REFUNDED : Remboursement

    PAID --> DISPUTED : Litige post-paiement
    PAID --> REFUNDED : Remboursement

    OVERDUE --> PAID : Paiement tardif
    OVERDUE --> PARTIALLY_PAID : Paiement partiel tardif
    OVERDUE --> DISPUTED : Litige
    OVERDUE --> CANCELLED : Annulation

    DISPUTED --> PENDING_PAYMENT : Litige resolu - paiement attendu
    DISPUTED --> PAID : Litige resolu - confirme paye
    DISPUTED --> CANCELLED : Litige resolu - annule
    DISPUTED --> REFUNDED : Litige resolu - rembourse

    CANCELLED --> [*]
    REFUNDED --> [*]
```

---

## Cycle de vie d'un paiement

```mermaid
stateDiagram-v2
    [*] --> INITIATED : Acheteur initie le paiement

    INITIATED --> PENDING : En attente de confirmation
    INITIATED --> FAILED : Echec immediat
    INITIATED --> CANCELLED : Annulation

    PENDING --> AUTHORIZED : Autorisation bancaire
    PENDING --> FAILED : Echec validation
    PENDING --> CANCELLED : Annulation

    AUTHORIZED --> PAID : Debit confirme
    AUTHORIZED --> FAILED : Echec debit
    AUTHORIZED --> CANCELLED : Annulation

    PAID --> REFUNDED : Remboursement total
    PAID --> PARTIALLY_REFUNDED : Remboursement partiel

    PARTIALLY_REFUNDED --> REFUNDED : Remboursement du reste

    FAILED --> INITIATED : Nouvelle tentative

    CANCELLED --> [*]
    REFUNDED --> [*]
```

---

## Composition financiere de la facture

| Champ | Description |
|---|---|
| `subtotalAmount` | Montant produits HT |
| `deliveryAmount` | Frais de livraison |
| `platformCommissionAmount` | Commission Agrilink-Congo |
| `taxAmount` | Taxes applicables |
| `totalAmount` | Total TTC |
| `paidAmount` | Montant deja paye |
| `currency` | XAF (Franc CFA) |
| `pdfUrl` | Lien vers la facture PDF generee |

---

## Qui peut faire quoi ?

| Action | ADMIN | PRODUCTEUR | ACHETEUR |
|---|---|---|---|
| Voir la facture | ✅ | ✅ (sa facture) | ✅ (sa facture) |
| Enregistrer un paiement | ✅ | ❌ | ✅ (si buyerId) |
| Contester une facture | ✅ | ✅ | ✅ |
| Annuler une facture | ✅ | ❌ | ❌ |
| Rembourser | ✅ | ❌ | ❌ |

---

## Methodes de paiement supportees

Le champ `paymentMethod` dans le model `Payment` est libre (string). Les methodes supportees sont a configurer selon le marche congolais (Mobile Money, virement, especes).

---

> Source : `lib/status-transitions.ts` — `INVOICE_TRANSITIONS` + `PAYMENT_TRANSITIONS`
> Source : `lib/permissions.ts` — `canViewInvoice()` + `canRegisterPayment()` + `canChangeInvoiceStatus()`
