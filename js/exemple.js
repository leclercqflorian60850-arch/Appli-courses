/* =========================================================
   Données d'exemple : chargées au tout premier lancement
   (ou via « Plus > Remettre l'exemple »).
   Les dates sont calculées par rapport à aujourd'hui pour
   montrer des prix récents, anciens (> 30 jours) et manquants.
   ========================================================= */

function creerExemple() {
  // Date "il y a n jours" au format AAAA-MM-JJ (heure locale)
  const ilYa = (n) => Outils.dateLocale(new Date(Date.now() - n * 86400000));

  // [id, nom, catégorie, enseigne, prix, unité, âge du prix en jours, produit de base ?, phrase "J'ai ..."]
  const lignes = [
    ['a-spag', 'Spaghetti 500 g', 'Épicerie', 'Carrefour', 0.95, 'pièce', 3],
    ['a-riz', 'Riz long 1 kg', 'Épicerie', 'Leclerc', 1.89, 'pièce', 10],
    ['a-tomconc', 'Sauce tomate 500 g', 'Épicerie', 'Carrefour', 1.35, 'pièce', 3],
    ['a-boeuf', 'Bœuf haché 5 %', 'Viande et poisson', 'Carrefour', 12.90, 'kg', 3],
    ['a-poulet', 'Filets de poulet', 'Viande et poisson', 'Leclerc', 11.50, 'kg', 45],
    ['a-jambon', 'Jambon blanc 4 tranches', 'Frais', 'Carrefour', 2.49, 'pièce', 3],
    ['a-oeufs', 'Œufs boîte de 6', 'Frais', 'Leclerc', 2.15, 'pièce', 12],
    ['a-lait', 'Lait demi-écrémé 1 L', 'Frais', 'Carrefour', 1.05, 'pièce', 3],
    ['a-emmental', 'Emmental râpé 200 g', 'Frais', 'Carrefour', 2.29, 'pièce', 3],
    ['a-creme', 'Crème fraîche 20 cl', 'Frais', 'Leclerc', 1.39, 'pièce', 60],
    ['a-pain', 'Pain de mie', 'Boulangerie', 'Carrefour', 1.79, 'pièce', 3],
    ['a-tomates', 'Tomates grappe', 'Fruits et légumes', 'Carrefour', 3.49, 'kg', 3],
    ['a-salade', 'Salade laitue', 'Fruits et légumes', 'Leclerc', 0.99, 'pièce', 20],
    ['a-oignon', 'Oignons jaunes', 'Fruits et légumes', 'Leclerc', 1.80, 'kg', 40],
    ['a-carottes', 'Carottes', 'Fruits et légumes', 'Leclerc', 1.29, 'kg', 8],
    ['a-pdt', 'Pommes de terre', 'Fruits et légumes', 'Leclerc', 1.49, 'kg', 8],
    ['a-poireau', 'Poireaux', 'Fruits et légumes', '', null, 'kg', null],
    ['a-bananes', 'Bananes', 'Fruits et légumes', 'Carrefour', 1.99, 'kg', 3],
    ['a-eau', 'Eau minérale 6 × 1,5 L', 'Boissons', 'Leclerc', 2.40, 'pièce', 15],
    ['a-jus', "Jus d'orange 1 L", 'Boissons', 'Carrefour', 1.85, 'L', 35],
    ['a-pq', 'Papier toilette x12', 'Hygiène', 'Leclerc', 4.95, 'pièce', 50],
    ['a-dentifrice', 'Dentifrice', 'Hygiène', '', null, 'pièce', null],
    ['a-liquide', 'Liquide vaisselle', 'Entretien', 'Carrefour', 1.65, 'pièce', 25],
    // Produits de base (placard)
    ['a-sel', 'Sel fin', 'Épicerie', 'Leclerc', 0.55, 'pièce', 90, true, 'du sel'],
    ['a-poivre', 'Poivre moulu', 'Épicerie', 'Leclerc', 1.90, 'pièce', 90, true, 'du poivre'],
    ['a-huile', 'Huile de tournesol 1 L', 'Épicerie', 'Carrefour', 2.39, 'pièce', 5, true, "de l'huile"],
    ['a-beurre', 'Beurre doux 250 g', 'Frais', 'Carrefour', 2.65, 'pièce', 3, true, 'du beurre'],
    ['a-sucre', 'Sucre en poudre 1 kg', 'Épicerie', 'Leclerc', 1.25, 'pièce', 70, true, 'du sucre'],
    ['a-farine', 'Farine de blé 1 kg', 'Épicerie', 'Leclerc', 0.89, 'pièce', 70, true, 'de la farine'],
    ['a-ail', 'Ail', 'Fruits et légumes', 'Leclerc', 0.79, 'pièce', 20, true, "de l'ail"],
  ];

  const articles = lignes.map(([id, nom, categorie, enseigne, prix, unite, age, basique, phrase]) => {
    const majPrix = age == null ? null : ilYa(age);
    return {
      id, nom, categorie, enseigne, prix, unite, majPrix,
      ean: '',
      basique: !!basique,
      enStock: !!basique && id !== 'a-poivre', // le poivre est épuisé, pour l'exemple
      phrase: phrase || '',
      historique: prix == null ? [] : [{ date: majPrix, prix, enseigne, source: 'exemple' }],
    };
  });

  // Un peu d'historique pour voir une évolution de prix
  const boeuf = articles.find((a) => a.id === 'a-boeuf');
  boeuf.historique.unshift(
    { date: ilYa(95), prix: 11.90, enseigne: 'Carrefour', source: 'exemple' },
    { date: ilYa(40), prix: 12.40, enseigne: 'Carrefour', source: 'exemple' },
  );

  const plats = [
    { id: 'p-bolo', nom: 'Spaghetti bolognaise', ingredients: [
      { articleId: 'a-spag', quantite: 1 }, { articleId: 'a-boeuf', quantite: 0.4 },
      { articleId: 'a-tomconc', quantite: 1 }, { articleId: 'a-oignon', quantite: 0.15 },
      { articleId: 'a-emmental', quantite: 0.5 }, { articleId: 'a-huile', quantite: 0.02 },
      { articleId: 'a-sel', quantite: 0.01 } ] },
    { id: 'p-omelette', nom: 'Omelette et salade', ingredients: [
      { articleId: 'a-oeufs', quantite: 1 }, { articleId: 'a-salade', quantite: 1 },
      { articleId: 'a-emmental', quantite: 0.5 }, { articleId: 'a-beurre', quantite: 0.1 } ] },
    { id: 'p-poulet', nom: 'Poulet, riz et carottes', ingredients: [
      { articleId: 'a-poulet', quantite: 0.5 }, { articleId: 'a-riz', quantite: 0.5 },
      { articleId: 'a-carottes', quantite: 0.5 }, { articleId: 'a-creme', quantite: 1 },
      { articleId: 'a-oignon', quantite: 0.1 } ] },
    { id: 'p-soupe', nom: 'Soupe de légumes', ingredients: [
      { articleId: 'a-poireau', quantite: 0.5 }, { articleId: 'a-pdt', quantite: 0.5 },
      { articleId: 'a-carottes', quantite: 0.4 }, { articleId: 'a-oignon', quantite: 0.1 },
      { articleId: 'a-creme', quantite: 1 } ] },
    { id: 'p-croque', nom: 'Croque-monsieur', ingredients: [
      { articleId: 'a-pain', quantite: 1 }, { articleId: 'a-jambon', quantite: 1 },
      { articleId: 'a-emmental', quantite: 1 }, { articleId: 'a-beurre', quantite: 0.2 },
      { articleId: 'a-lait', quantite: 0.2 } ] },
  ];

  return {
    version: 1,
    articles,
    plats,
    planning: ['p-bolo', 'p-omelette'],         // plats cochés « au menu »
    extras: [{ articleId: 'a-eau', quantite: 1 }], // articles ajoutés hors plats
    coches: {},                                  // cases cochées pendant les courses
    correspondances: {                           // lignes de ticket déjà reconnues
      'LAIT DEMI ECR UHT': 'a-lait',
    },
    reglages: { openPrices: false },
  };
}

/* Texte d'un ticket d'exemple, tel que la reconnaissance de texte
   pourrait le lire. Sert au bouton « Essayer avec le ticket d'exemple »
   (fonctionne même sans connexion ni reconnaissance de texte). */
const TICKET_EXEMPLE = `CARREFOUR MARKET
12 AV DE LA REPUBLIQUE
TEL 03 44 00 00 00
{DATE} 10:42

LAIT DEMI ECR UHT 1L
   2 x 1,09               2,18
SPAGHETTI N5 500G         0,99
SCE TOMATE BASILIC        1,39
BOEUF HACHE 5%MG
   0,412 kg x 13,20 EUR/kg  5,44
EMMENTAL RAPE 200G        2,29
   REMISE IMMEDIATE      -0,50
TOMATES GRAPPE
   0,850 kg x 3,29 EUR/kg   2,80
CHOCOLAT NOIR 70% 100G    1,49
BANANE CAT1
   1,124 kg x 1,89 EUR/kg   2,12

TOTAL                    18,20
CB                       18,20
NB ARTICLES 9
MERCI DE VOTRE VISITE`;
