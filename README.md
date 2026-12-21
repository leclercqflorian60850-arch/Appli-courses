# Mes courses

Application web toute simple, en français, pour préparer les repas de la semaine, faire la liste de courses et estimer le prix du caddie. Elle s'installe sur le téléphone comme une appli (PWA) et marche aussi sur ordinateur.

- **Aucun compte, aucun mot de passe.** Les données restent sur l'appareil.
- **Sauvegarde et partage** par fichier (menu *Plus*).
- **Lecture des tickets de caisse** directement dans le téléphone : rien n'est envoyé à un serveur.

## Installer sur le téléphone

1. Ouvrir le lien de l'appli dans le navigateur (Chrome sur Android, Safari sur iPhone).
2. Android : menu ⋮ puis « Ajouter à l'écran d'accueil ». iPhone : bouton Partager puis « Sur l'écran d'accueil ».
3. L'icône « Courses » apparaît. L'appli marche ensuite même sans connexion (sauf la lecture de tickets la toute première fois).

## Organisation des écrans

Un bandeau rouge en haut affiche **en permanence le prix estimé du caddie**, avec le nombre de prix anciens (plus de 30 jours) ou manquants. En bas, 5 gros boutons :

| Bouton | Ce qu'on y fait |
|---|---|
| **Liste** | La liste de courses, rangée par rayon, avec une case à cocher par article. Ajouter un article hors plats (+ / − pour la quantité). Imprimer. « Courses terminées » remet tout à zéro. |
| **Repas** | Toucher un plat pour le mettre au menu : ses ingrédients vont dans la liste. Créer ou modifier un plat : en tapant le nom d'un plat connu (« blanquette »), l'appli propose de remplir les ingrédients. Le bouton **Idées de plats** ajoute un plat du carnet en un geste. |
| **Placard** | « J'en ai déjà » : un bouton par produit de base (« J'ai du sel »). Vert = en stock, rien à acheter. Orange = épuisé, ajouté à la liste. |
| **Articles** | Le catalogue : nom, rayon, enseigne, prix, unité, date du prix, historique des prix. Recherche. |
| **Plus** | Mettre à jour les prix (ticket de caisse ou à la main), sauvegarder ou envoyer une copie, ouvrir une copie, réglages (module Open Prices). |

Écrans secondaires : modifier un plat, modifier un article, prix à vérifier, ticket de caisse (lecture puis vérification ligne par ligne).

## Structure des données

Tout est rangé dans un seul objet, enregistré dans le stockage local du navigateur (clé `appli-courses-v1`) et exporté tel quel dans le fichier de sauvegarde.

```js
{
  version: 1,
  articles: [{
    id: 'a-lait',
    nom: 'Lait demi-écrémé 1 L',
    categorie: 'Frais',            // rayon, voir RAYONS dans js/donnees.js
    enseigne: 'Carrefour',
    prix: 1.05,                    // en euros, par unité ; null = prix manquant
    unite: 'pièce',                // 'pièce', 'kg' ou 'L'
    majPrix: '2026-12-21',         // date du prix
    ean: '',                       // code-barres (facultatif, pour Open Prices)
    basique: false,                // produit de base du placard ?
    enStock: false,                // « J'en ai déjà » (seulement si basique)
    phrase: '',                    // texte du bouton : « J'ai du sel »
    historique: [{ date, prix, enseigne, source }]  // 30 derniers prix
  }],
  plats: [{ id, nom, ingredients: [{ articleId, quantite }] }],  // quantité dans l'unité de l'article
  planning: ['p-bolo'],            // plats cochés « au menu »
  extras: [{ articleId, quantite }], // articles ajoutés hors plats
  coches: { 'a-lait': true },      // cases cochées pendant les courses
  correspondances: { 'LAIT DEMI ECR UHT': 'a-lait' }, // lignes de ticket mémorisées
  reglages: { openPrices: false }
}
```

### Calcul de la liste (`calculerListe` dans `js/donnees.js`)

1. Les ingrédients des plats cochés sont additionnés : **un même article = une seule ligne**, quantités cumulées.
2. Les articles hors plats sont ajoutés.
3. Les produits de base marqués « à acheter » sont ajoutés.
4. Les produits de base marqués « en stock » sont retirés.
5. Un article vendu à la pièce s'achète entier (0,5 paquet → 1 paquet). Au kg ou au litre, on garde la quantité exacte.

## Tickets de caisse

1. Photo (lecture de texte avec Tesseract.js) ou PDF de drive (PDF.js ; si le PDF est une image scannée, il est lu comme une photo).
2. L'appli repère l'enseigne, la date, les articles, les prix au kg, les quantités (« 2 x 1,09 ») et les remises.
3. Chaque ligne est reliée à un article : « Reconnu » si vous l'avez déjà relié une fois, « À vérifier » si c'est une suggestion, « Inconnu » sinon (un bouton crée l'article).
4. Écran de vérification : ancien prix, nouveau prix, case « Valider » par ligne.
5. À l'enregistrement, les prix et l'historique sont mis à jour et les liens sont mémorisés.

Les remises ne sont pas comptées dans le prix habituel (elles sont affichées pour information). Pour tester sans ticket : *Plus > Avec un ticket de caisse > Essayer avec le ticket d'exemple*, ou utiliser la photo `exemple-ticket.png` et la facture `exemple-facture-drive.pdf`.

## Module Open Prices

`js/prix-ouverts.js`, désactivé par défaut (*Plus > Réglages*). Pour un article qui a un code-barres, il propose les derniers prix partagés par la communauté sur [Open Prices](https://prices.openfoodfacts.org) (Open Food Facts). Il ne modifie rien sans votre accord. Aucun site d'enseigne n'est consulté.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | La page, le bandeau du total et le menu du bas |
| `styles.css` | Apparence (gros boutons, version imprimable) |
| `js/donnees.js` | Enregistrement, calcul de la liste et du total |
| `js/exemple.js` | Articles, plats et ticket d'exemple |
| `js/ticket.js` | Lecture et analyse des tickets de caisse |
| `js/prix-ouverts.js` | Module Open Prices (désactivé par défaut) |
| `js/recettes.js` | Carnet d'une quarantaine de recettes courantes (pour 4 personnes), facile à compléter |
| `js/app.js` | Les écrans et les actions des boutons |
| `sw.js`, `manifest.webmanifest`, `icones/` | Installation sur l'écran d'accueil et usage hors connexion |

Pas de compilation ni d'outil à installer : ce sont des fichiers web simples. Pour tester sur ordinateur : `python3 -m http.server` dans le dossier, puis ouvrir http://localhost:8000.

Après une modification, changez `VERSION` dans `sw.js` pour que les téléphones récupèrent la nouvelle version.
