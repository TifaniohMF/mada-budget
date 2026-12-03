# MadaBudget — Projet 01 de MadaKit

**Version 1.2 : analyse mensuelle et dépenses par catégorie**

MadaBudget est une application web légère pour suivre les revenus et dépenses en ariary et définir des limites mensuelles par catégorie. Elle ne demande ni compte, ni serveur distant, ni bibliothèque externe à l'exécution.

## Nouveautés V1.2
- Synthèse mensuelle des revenus, dépenses et solde.
- Comparaison avec le mois précédent.
- Répartition des dépenses par catégorie avec barres CSS sans bibliothèque.

## Fonctionnalités V1.1
- Définir un plafond en ariary pour une catégorie et un mois.
- Voir le montant dépensé, le reste disponible et le pourcentage consommé.
- Repérer visuellement un dépassement.
- Modifier un plafond en enregistrant une nouvelle valeur pour le même mois et la même catégorie.
- Supprimer un plafond sans toucher aux transactions.
- Conserver les transactions de V1.0 grâce à la même clé de stockage.

## Fonctionnalités conservées
Transactions de revenus/dépenses, totaux, solde, catégories, filtre, export CSV, stockage local et interface responsive.

## Prérequis
Navigateur moderne et Python 3. Node.js 18+ est facultatif et sert uniquement aux tests. Aucune dépendance JavaScript externe.

## Lancement
```bash
cd madabudget
python3 -m http.server 8000
```
Ouvrir http://localhost:8000. Arrêter avec `Ctrl+C`.

## Tests automatisés
Avec Node.js 18 ou supérieur :
```bash
node --version
npm test
```
Les tests couvrent validations, extraction du mois, calcul par catégorie/période et dépassement. Ils ne remplacent pas les vérifications manuelles de l'interface.

## Vérifications manuelles recommandées
1. Ajouter une dépense Alimentation de 12 000 Ar au mois choisi.
2. Fixer un plafond de 50 000 Ar : 12 000 Ar dépensés et 38 000 Ar restants doivent apparaître.
3. Ajouter une autre dépense Alimentation de 45 000 Ar dans le même mois : dépassement de 7 000 Ar.
4. Ajouter une dépense Transport : elle ne doit pas modifier le plafond Alimentation.
5. Changer de mois, recharger la page et vérifier la persistance.
6. Exporter les transactions CSV.

## Arborescence
```text
madabudget/
├── index.html
├── manifest.webmanifest
├── package.json
├── README.md
├── CHANGELOG.md
├── LICENSE
├── .gitignore
├── src/{app.js,domain.js,styles.css}
└──tests/domain.test.js
```

## Stockage et confidentialité
Les transactions restent dans `madabudget.transactions.v1` et les plafonds dans `madabudget.budgets.v1`. Les données restent dans le navigateur, sans chiffrement applicatif ni synchronisation. Effacer les données du navigateur peut les supprimer. Exporte régulièrement les transactions CSV et protège les appareils partagés. L'export CSV ne comprend pas encore les plafonds.


## Licence
MIT — voir `LICENSE`.