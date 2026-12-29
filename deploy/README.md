# Agrilink sur OVH

Un seul VPS (Ubuntu 24.04 ou 26.04) fait tourner le site, la pré-prod et les bases de données.

| Adresse | Rôle |
|---|---|
| `domaine` | Le site public |
| `admin.domaine` | La même application, ouverte sur le tableau de bord. L'accès dépend du compte, pas de l'adresse. |
| `preprod.domaine` | La version à tester, avec des données inventées, derrière un mot de passe |

La production et la pré-prod ont chacune leur base et leur utilisateur : la pré-prod ne peut pas lire les vraies données.

## Installation (une seule fois)

1. **DNS** : dans la zone du domaine, créer quatre enregistrements `A` vers l'adresse IP du VPS : `domaine` (sous-domaine vide), `www`, `admin`, `preprod`. Retirer les éventuels `A` et `AAAA` déjà présents sur ces noms.
2. **Serveur** : se connecter (`ssh ubuntu@IP`), puis :

   ```bash
   curl -fsSL https://raw.githubusercontent.com/massouama/Agrilink-Congo/main/deploy/install.sh -o install.sh
   sudo bash install.sh mondomaine.com moi@exemple.com
   ```
3. **GitHub** : *Settings → Secrets and variables → Actions*, créer `OVH_HOST`, `OVH_KNOWN_HOSTS` et `OVH_SSH_KEY` avec les valeurs affichées à la fin de l'installation. Cette clé ne permet que de lancer une mise en ligne.
4. **Première mise en ligne** : *Actions → Pré-production → Run workflow*, vérifier `preprod.domaine`, puis *Actions → Mettre en production → Run workflow*.
5. **Compte administrateur** : `sudo /opt/agrilink/admin.sh prod`

Relancer `install.sh` est sans danger (nouveau domaine, fichiers de `deploy/` modifiés) : les mots de passe et les données sont gardés.

## Emails et paiements

Renseigner `RESEND_API_KEY`, `CINETPAY_API_KEY` et `CINETPAY_SITE_ID` sur le serveur, puis relancer :

```bash
sudo nano /opt/agrilink/prod.env
sudo sh -c 'cd /opt/agrilink && docker compose up -d --no-deps app-prod'
```

Ne jamais mettre les vraies clés CinetPay dans `preprod.env`.

## Au quotidien

- Fusion dans `main` : la pré-prod se met à jour seule.
- *Actions → Mettre en production* : la version de la pré-prod passe en ligne, après une sauvegarde. Si elle ne démarre pas, l'ancienne est remise.
- Revenir en arrière : même bouton, avec la version voulue (`sha-` suivi de l'identifiant complet du commit). La structure de la base n'est pas annulée.

## Sauvegardes

La base de production est sauvegardée chaque nuit et avant chaque mise en production, dans `/opt/agrilink/backups`, pendant 14 jours. Ces copies sont **sur le même serveur** : activer aussi la sauvegarde du VPS chez OVH.

Restaurer (remplace les données actuelles) :

```bash
sudo -i
cd /opt/agrilink
./backup.sh prod
docker compose stop app-prod
docker compose exec -T db pg_restore -U postgres -d agrilink_prod --clean --if-exists --single-transaction < backups/FICHIER.dump
docker compose up -d app-prod
```
