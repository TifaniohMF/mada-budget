# MadaBudget — Projet de MadaKit

MadaBudget est une petite application web hors ligne pour suivre ses revenus et dépenses en ariary (Ar). Elle ne demande ni compte, ni serveur, ni bibliothèque externe.

## Fonctionnalités implémentées
- Ajouter des revenus et dépenses avec catégorie et date.
- Calculer automatiquement le solde, le total des revenus et le total des dépenses.
- Filtrer l'historique par type.
- Exporter les transactions en CSV (séparateur `;`, compatible avec les tableurs).
- Stocker les données localement dans le navigateur (`localStorage`).
- Interface responsive et en français.

## Prérequis
Un navigateur moderne. Aucun paquet à installer, donc adapté à Ubuntu avec 4 Go de RAM et une connexion limitée.

## Lancer le projet
Depuis le dossier du projet :

```bash
python3 -m http.server 8000
```

Puis ouvrir http://localhost:8000 dans Firefox ou Chromium. Pour arrêter : `Ctrl+C`.

> Le stockage local est lié au navigateur et à l'appareil. Effacer les données du navigateur peut supprimer les transactions. Utilise régulièrement l'export CSV.

## Arborescence

```text
madabudget/
├── index.html
├── manifest.webmanifest
├── README.md
├── LICENSE
├── .gitignore
└── src/
    ├── app.js
    └── styles.css
```

## Vérifications manuelles
1. Ajouter une dépense de 5 000 Ar : le total des dépenses augmente de 5 000 Ar et le solde diminue.
2. Ajouter un revenu de 20 000 Ar : le solde devient 15 000 Ar.
3. Filtrer sur « Dépenses », puis « Revenus ».
4. Exporter le CSV et vérifier les lignes dans un tableur.
5. Recharger la page : les transactions doivent être conservées.
6. Effacer les données et confirmer : la liste et les totaux reviennent à zéro.

Ces vérifications sont proposées ; elles ne sont pas déclarées comme exécutées automatiquement.

## Confidentialité et limites
Les données restent dans le navigateur. Il n'y a ni synchronisation, ni chiffrement dédié, ni authentification dans cette première version. N'utilise pas un appareil partagé sans protéger ta session. Le CSV exporté est un fichier lisible : garde-le en lieu sûr.

## Place dans MadaKit
MadaBudget est le premier module : il pose les bases d'une interface web légère, d'une documentation claire et d'une approche « offline-first ». Les prochains outils pourront réutiliser ces conventions sans imposer une architecture serveur prématurée.

## Licence
MIT — voir `LICENSE`.
