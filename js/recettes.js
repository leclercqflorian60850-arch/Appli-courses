/* =========================================================
   Carnet de recettes courantes (pour 4 personnes)

   Sert à deux choses :
   - quand on tape le nom d'un nouveau plat, l'appli propose
     de remplir les ingrédients toute seule ;
   - l'écran « Idées de plats » permet d'ajouter un plat en un geste.

   Format d'un ingrédient : 'Nom | quantité | unité | rayon'
   - unité : pièce (un paquet, une boîte, un légume…), kg ou L
   - rayon : FL fruits et légumes, B boulangerie, F frais,
     V viande et poisson, S surgelés, E épicerie, BO boissons
   Pour ajouter une recette : copier une ligne et l'adapter.
   Les ingrédients sont reliés aux articles du catalogue qui
   leur ressemblent ; sinon un nouvel article est créé (sans prix).
   ========================================================= */

const RECETTES = [
  ['Spaghetti bolognaise', ['Spaghetti 500 g|1|pièce|E', 'Bœuf haché|0.4|kg|V', 'Sauce tomate 500 g|1|pièce|E', 'Oignons|0.15|kg|FL', 'Emmental râpé 200 g|0.5|pièce|F']],
  ['Pâtes carbonara', ['Spaghetti 500 g|1|pièce|E', 'Lardons 200 g|1|pièce|F', 'Crème fraîche 20 cl|1|pièce|F', 'Œufs boîte de 6|0.5|pièce|F', 'Parmesan râpé|1|pièce|F']],
  ['Gratin de pâtes', ['Coquillettes 500 g|1|pièce|E', 'Jambon blanc 4 tranches|1|pièce|F', 'Crème fraîche 20 cl|1|pièce|F', 'Emmental râpé 200 g|1|pièce|F']],
  ['Lasagnes', ['Feuilles de lasagne|1|pièce|E', 'Bœuf haché|0.5|kg|V', 'Sauce tomate 500 g|1|pièce|E', 'Lait demi-écrémé 1 L|0.5|pièce|F', 'Farine|0.05|kg|E', 'Emmental râpé 200 g|1|pièce|F', 'Oignons|0.15|kg|FL']],
  ['Hachis parmentier', ['Pommes de terre|1.2|kg|FL', 'Bœuf haché|0.5|kg|V', 'Oignons|0.15|kg|FL', 'Lait demi-écrémé 1 L|0.3|pièce|F', 'Emmental râpé 200 g|0.5|pièce|F']],
  ['Gratin dauphinois', ['Pommes de terre|1.2|kg|FL', 'Crème fraîche 20 cl|2|pièce|F', 'Lait demi-écrémé 1 L|0.5|pièce|F', 'Ail|1|pièce|FL']],
  ['Tartiflette', ['Pommes de terre|1.2|kg|FL', 'Reblochon|1|pièce|F', 'Lardons 200 g|1|pièce|F', 'Oignons|0.15|kg|FL', 'Crème fraîche 20 cl|1|pièce|F']],
  ['Raclette', ['Fromage à raclette|0.8|kg|F', 'Pommes de terre|1.5|kg|FL', 'Charcuterie assortie|0.4|kg|F', 'Cornichons|1|pièce|E']],
  ['Quiche lorraine', ['Pâte brisée|1|pièce|F', 'Lardons 200 g|1|pièce|F', 'Œufs boîte de 6|0.5|pièce|F', 'Crème fraîche 20 cl|1|pièce|F', 'Lait demi-écrémé 1 L|0.2|pièce|F']],
  ['Croque-monsieur', ['Pain de mie|1|pièce|B', 'Jambon blanc 4 tranches|1|pièce|F', 'Emmental râpé 200 g|1|pièce|F', 'Beurre|0.05|kg|F']],
  ['Omelette et salade', ['Œufs boîte de 6|1|pièce|F', 'Salade laitue|1|pièce|FL', 'Emmental râpé 200 g|0.5|pièce|F']],
  ['Poulet rôti et pommes de terre', ['Poulet entier|1|pièce|V', 'Pommes de terre|1|kg|FL', 'Ail|1|pièce|FL']],
  ['Poulet à la crème et riz', ['Filets de poulet|0.6|kg|V', 'Riz long 1 kg|0.5|pièce|E', 'Crème fraîche 20 cl|1|pièce|F', 'Champignons de Paris|0.25|kg|FL', 'Oignons|0.1|kg|FL']],
  ['Poulet basquaise', ['Cuisses de poulet|1|kg|V', 'Poivrons|0.5|kg|FL', 'Tomates|0.5|kg|FL', 'Oignons|0.2|kg|FL', 'Riz long 1 kg|0.5|pièce|E']],
  ['Escalopes de dinde à la crème', ['Escalopes de dinde|0.6|kg|V', 'Crème fraîche 20 cl|1|pièce|F', 'Champignons de Paris|0.25|kg|FL', 'Tagliatelles 500 g|1|pièce|E']],
  ['Steak haché frites', ['Steaks hachés x4|1|pièce|V', 'Frites surgelées 1 kg|1|pièce|S', 'Salade laitue|1|pièce|FL']],
  ['Bœuf bourguignon', ['Bœuf à braiser|1|kg|V', 'Lardons 200 g|1|pièce|F', 'Carottes|0.5|kg|FL', 'Oignons|0.2|kg|FL', 'Champignons de Paris|0.25|kg|FL', 'Vin rouge 75 cl|1|pièce|BO', 'Pommes de terre|1|kg|FL']],
  ['Blanquette de veau', ['Veau à blanquette|1|kg|V', 'Carottes|0.4|kg|FL', 'Champignons de Paris|0.25|kg|FL', 'Oignons|0.1|kg|FL', 'Crème fraîche 20 cl|1|pièce|F', 'Riz long 1 kg|0.5|pièce|E']],
  ['Pot-au-feu', ['Bœuf pot-au-feu|1.2|kg|V', 'Carottes|0.6|kg|FL', 'Poireaux|0.5|kg|FL', 'Navets|0.4|kg|FL', 'Pommes de terre|0.8|kg|FL', 'Oignons|0.1|kg|FL']],
  ['Chili con carne', ['Bœuf haché|0.5|kg|V', 'Haricots rouges en boîte|2|pièce|E', 'Tomates concassées en boîte|1|pièce|E', 'Oignons|0.15|kg|FL', 'Riz long 1 kg|0.5|pièce|E']],
  ['Saucisses lentilles', ['Saucisses de Toulouse|0.5|kg|V', 'Lentilles vertes 500 g|1|pièce|E', 'Carottes|0.3|kg|FL', 'Oignons|0.1|kg|FL']],
  ['Côtes de porc et haricots verts', ['Côtes de porc|0.7|kg|V', 'Haricots verts surgelés 1 kg|1|pièce|S']],
  ['Rôti de porc et purée', ['Rôti de porc|0.8|kg|V', 'Pommes de terre|1|kg|FL', 'Lait demi-écrémé 1 L|0.3|pièce|F', 'Beurre|0.05|kg|F']],
  ['Saumon et riz', ['Pavés de saumon x4|1|pièce|V', 'Riz long 1 kg|0.5|pièce|E', 'Citron|1|pièce|FL', 'Brocolis|0.5|kg|FL']],
  ['Poisson pané et purée', ['Poisson pané surgelé|1|pièce|S', 'Pommes de terre|1|kg|FL', 'Lait demi-écrémé 1 L|0.3|pièce|F']],
  ['Moules frites', ['Moules|2|kg|V', 'Frites surgelées 1 kg|1|pièce|S', 'Oignons|0.1|kg|FL', 'Crème fraîche 20 cl|1|pièce|F']],
  ['Pâtes au thon', ['Penne 500 g|1|pièce|E', 'Thon en boîte|2|pièce|E', 'Sauce tomate 500 g|1|pièce|E']],
  ['Couscous', ['Semoule 1 kg|0.5|pièce|E', 'Cuisses de poulet|0.8|kg|V', 'Merguez|0.4|kg|V', 'Courgettes|0.5|kg|FL', 'Carottes|0.4|kg|FL', 'Pois chiches en boîte|1|pièce|E']],
  ['Ratatouille', ['Courgettes|0.5|kg|FL', 'Aubergines|0.5|kg|FL', 'Poivrons|0.4|kg|FL', 'Tomates|0.5|kg|FL', 'Oignons|0.15|kg|FL']],
  ['Soupe de légumes', ['Poireaux|0.5|kg|FL', 'Pommes de terre|0.5|kg|FL', 'Carottes|0.4|kg|FL', 'Oignons|0.1|kg|FL']],
  ['Soupe à l’oignon', ['Oignons|0.8|kg|FL', 'Bouillon de bœuf|1|pièce|E', 'Pain baguette|1|pièce|B', 'Emmental râpé 200 g|1|pièce|F']],
  ['Endives au jambon', ['Endives|1|kg|FL', 'Jambon blanc 4 tranches|2|pièce|F', 'Lait demi-écrémé 1 L|0.5|pièce|F', 'Emmental râpé 200 g|1|pièce|F']],
  ['Gratin de courgettes', ['Courgettes|1|kg|FL', 'Œufs boîte de 6|0.5|pièce|F', 'Crème fraîche 20 cl|1|pièce|F', 'Emmental râpé 200 g|1|pièce|F']],
  ['Pizza maison', ['Pâte à pizza|1|pièce|F', 'Sauce tomate 500 g|0.5|pièce|E', 'Mozzarella|2|pièce|F', 'Jambon blanc 4 tranches|1|pièce|F', 'Champignons de Paris|0.2|kg|FL']],
  ['Galettes complètes', ['Galettes de blé noir|1|pièce|F', 'Jambon blanc 4 tranches|1|pièce|F', 'Œufs boîte de 6|1|pièce|F', 'Emmental râpé 200 g|1|pièce|F']],
  ['Crêpes', ['Farine|0.25|kg|E', 'Œufs boîte de 6|0.5|pièce|F', 'Lait demi-écrémé 1 L|0.5|pièce|F', 'Sucre|0.05|kg|E']],
  ['Salade niçoise', ['Salade laitue|1|pièce|FL', 'Tomates|0.5|kg|FL', 'Thon en boîte|2|pièce|E', 'Œufs boîte de 6|0.7|pièce|F', 'Olives noires|1|pièce|E', 'Haricots verts surgelés 1 kg|0.3|pièce|S']],
  ['Taboulé', ['Semoule 1 kg|0.3|pièce|E', 'Tomates|0.4|kg|FL', 'Concombre|1|pièce|FL', 'Citron|1|pièce|FL', 'Menthe fraîche|1|pièce|FL']],
  ['Hamburgers maison', ['Pains à burger x4|1|pièce|B', 'Steaks hachés x4|1|pièce|V', 'Cheddar en tranches|1|pièce|F', 'Tomates|0.3|kg|FL', 'Salade laitue|1|pièce|FL', 'Frites surgelées 1 kg|1|pièce|S']],
  ['Riz cantonais', ['Riz long 1 kg|0.4|pièce|E', 'Œufs boîte de 6|0.5|pièce|F', 'Jambon blanc 4 tranches|1|pièce|F', 'Petits pois surgelés|1|pièce|S']],
  ['Curry de poulet', ['Filets de poulet|0.6|kg|V', 'Lait de coco|1|pièce|E', 'Curry en poudre|1|pièce|E', 'Oignons|0.1|kg|FL', 'Riz long 1 kg|0.5|pièce|E']],
];

const CODES_RAYONS = {
  FL: 'Fruits et légumes', B: 'Boulangerie', F: 'Frais', V: 'Viande et poisson',
  S: 'Surgelés', E: 'Épicerie', BO: 'Boissons',
};

const Recettes = (() => {
  const liste = RECETTES.map(([nom, ings]) => ({
    nom,
    ingredients: ings.map((t) => {
      const [n, q, u, r] = t.split('|');
      return { nom: n, quantite: Number(q), unite: u, categorie: CODES_RAYONS[r] || 'Autre' };
    }),
  }));

  const simple = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/œ/gi, 'oe').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

  const MOTS_VIDES = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'a', 'au', 'aux', 'en', 'et', 'boite', 'x4', 'x6', 'x12']);
  // "Haricots verts surgelés 1 kg" -> ['haricots', 'verts', 'surgeles']
  const motsImportants = (t) => simple(t).split(' ')
    .filter((m) => m && !MOTS_VIDES.has(m) && !/^\d/.test(m) && !['g', 'kg', 'l', 'cl', 'ml'].includes(m));

  // Recettes dont le nom ressemble à ce qu'on tape ("bourgui" -> Bœuf bourguignon)
  function chercher(texte) {
    const mots = simple(texte).split(' ').filter((m) => m.length >= 3);
    if (!mots.length) return [];
    return liste.filter((r) => {
      const nom = simple(r.nom);
      return mots.every((m) => nom.split(' ').some((n) => n.startsWith(m)));
    });
  }

  // Trouve l'article du catalogue qui correspond à un ingrédient de recette,
  // ou le crée (sans prix). Renvoie { articleId, quantite }.
  function versIngredient(ing, articles) {
    // Un article convient si TOUS les mots importants de l'ingrédient
    // sont dans son nom ("Bœuf haché" -> "Bœuf haché 5 %", mais pas "Bœuf à braiser").
    // Parmi ceux qui conviennent, on préfère celui qui commence par le même mot,
    // puis le nom le plus court.
    const motsIng = motsImportants(ing.nom);
    const rang = (motsArt) => (motsArt[0] === motsIng[0] ? 0 : 100) + motsArt.length;
    let meilleur = null, rangMin = Infinity;
    for (const a of articles) {
      const motsArt = motsImportants(a.nom);
      const ok = motsIng.length && motsIng.every((m) => motsArt.some((n) => n === m
        || (m.length >= 4 && n.startsWith(m)) || (n.length >= 4 && m.startsWith(n))));
      if (ok && rang(motsArt) < rangMin) { meilleur = a; rangMin = rang(motsArt); }
    }
    if (meilleur) {
      return { articleId: meilleur.id, quantite: convertir(ing, meilleur), cree: null };
    }
    const nouvel = {
      id: Outils.id('a'), nom: ing.nom, categorie: ing.categorie, enseigne: '', prix: null,
      unite: ing.unite, majPrix: null, ean: '', basique: false, enStock: false, phrase: '', historique: [],
    };
    articles.push(nouvel);
    return { articleId: nouvel.id, quantite: ing.quantite, cree: nouvel };
  }

  // Adapte la quantité si l'article du catalogue n'a pas la même unité.
  // Ex. : recette "Oignons 0,15 kg" et article "Oignons filet 1 kg" (pièce) -> 0,15 pièce
  function convertir(ing, article) {
    if (ing.unite === article.unite) return ing.quantite;
    const taille = tailleDuPaquet(article.nom);
    if (article.unite === 'pièce' && taille && taille.unite === ing.unite) {
      return Math.round((ing.quantite / taille.valeur) * 100) / 100;
    }
    if (article.unite === 'pièce') return 1;
    const tailleIng = tailleDuPaquet(ing.nom);
    if (tailleIng && tailleIng.unite === article.unite) return Math.round(ing.quantite * tailleIng.valeur * 100) / 100;
    return ing.quantite;
  }

  // "Riz long 1 kg" -> { valeur: 1, unite: 'kg' } ; "Crème 20 cl" -> { valeur: 0.2, unite: 'L' }
  function tailleDuPaquet(nom) {
    const m = nom.toLowerCase().replace(',', '.').match(/(\d+(?:\.\d+)?)\s*(kg|g|l|cl|ml)\b/);
    if (!m) return null;
    const v = Number(m[1]);
    return {
      kg: { valeur: v, unite: 'kg' }, g: { valeur: v / 1000, unite: 'kg' },
      l: { valeur: v, unite: 'L' }, cl: { valeur: v / 100, unite: 'L' }, ml: { valeur: v / 1000, unite: 'L' },
    }[m[2]];
  }

  return { liste, chercher, versIngredient };
})();
