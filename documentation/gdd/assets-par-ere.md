# Liste de production — assets par ère

**Statut :** proposition, à ajuster à l’étape 4  
**Date :** 29 déc. 2026  
**Étape :** 3, pour servir aux étapes 4 et 5  
**GDD :** [gdd.md](gdd.md)  
**Inventaire :** [annexe-assets-systemes.md](annexe-assets-systemes.md)  
**Systèmes :** [systemes-par-ere.md](systemes-par-ere.md)

L’annexe dit ce que le jeu demande, par famille. Cette liste dit quoi fabriquer, ère par ère. Chaque asset est rangé dans l’ère où il apparaît. Les ères suivantes le reprennent, sans ligne nouvelle.

Le néolithique et le village sont détaillés : l’étape 4 commence par eux. Plus l’ère est lointaine, plus la liste est légère, car son contenu bougera en jouant.

## Comment lire

- **Sert à** : le nœud de l’[arbre](gdd.md#7-arbre-des-technologies), ou l’usage s’il n’y a pas de nœud.
- **Type** : bâtiment, objet, terrain, animal, habitant, geste (animation) ou effet.
- **Pièces** : nombre d’éléments à livrer, stades, variantes, gestes et effets compris. **Proposition**, à réduire dès qu’un kit suffit.
- **Référence 2D** : l’image qui guide le modèle. « À adapter » renvoie aux remarques des [références](references-assets/README.md). « Manque » : aucune image de l’asset seul ; son prompt est dans [prompts-references-assets.md](prompts-references-assets.md), sous le même numéro. Gestes, effets et ruines n’en demandent pas.
- **Priorité 1** : l’ère ne se joue pas sans lui. **2** : bonus, trace de crise, confort de lecture. **3** : décor.
- **État** : comme dans l’annexe. « Existe » ne veut pas dire « final ». « Partiel » vaut aussi pour un modèle prêt qui n’est pas encore dans la scène.

À l’étape 4, tout ce qui est à faire commence en volume gris. Le modèle fini vient à l’étape 5, au [budget B lissé](../mocup/illustrations/runtime/README.md).

## Bilan

| Ère | Lignes | Existe | Partiel | À faire | Pièces à faire ou à finir | Sans référence 2D |
| --- | ------ | ------ | ------- | ------- | -------------------------- | ----------------- |
| Néolithique | 36 | 19 | 15 | 2 | 47 | 0 |
| Village agricole | 37 | 0 | 3 | 34 | 93 | 29 |
| Âge des métaux | 21 | 0 | 1 | 20 | 48 | 17 |
| Âge du fer | 17 | 0 | 1 | 16 | 43 | 12 |
| Cité antique | 22 | 0 | 1 | 21 | 49 | 18 |
| Moyen Âge | 20 | 0 | 1 | 19 | 53 | 17 |
| Époque moderne | 18 | 0 | 0 | 18 | 47 | 14 |
| Âge industriel | 17 | 0 | 0 | 17 | 48 | 14 |
| Âge spatial | 18 | 0 | 0 | 18 | 44 | 15 |
| Voie : vapeur | 7 | 0 | 0 | 7 | 12 | 6 |
| Voie : pétrole | 7 | 0 | 0 | 7 | 14 | 6 |
| Voie : plasma | 7 | 0 | 0 | 7 | 13 | 6 |
| Voie : atome | 7 | 0 | 0 | 7 | 13 | 6 |
| Ruines | 7 | 0 | 0 | 7 | 16 | 0 |
| **Total** | **241** | **19** | **22** | **200** | **540** | **160** |

Les nombres de pièces sont des estimations. Une partie ne montre qu’une voie sur quatre.

L’interface, le son et la nature déjà en place restent dans l’[annexe](annexe-assets-systemes.md). Chaque ressource stockée demande aussi une icône.

## Par où commencer

**Proposition.** Trois lots, dans cet ordre :

1. **Finir le néolithique** : les 14 lignes de priorité 1 encore à faire ou à finir, soit 49 pièces.
2. **Ouvrir le village** : ses 20 lignes de priorité 1, soit 57 pièces. Les bêtes viennent après, avec le bonus.
3. **Éprouver une ère lointaine** en volumes gris, avant tout modèle fini.

Pour alléger : une seule base de corps pour toutes les tenues, un kit de murs, toits et portes par matériau, un seul modèle par culture avec ses stades.

---

## 1. Néolithique

Vue d’ensemble : [14-nuit-automne.jpg](../mocup/ingame/14-nuit-automne.jpg). La maquette couvre déjà les gestes connus au départ. Restent la fin de l’arbre et les premières bêtes.

| N° | Asset | Sert à | Type | Pièces | Mouvement | Référence 2D | Priorité | État |
| -- | ----- | ------ | ---- | ------- | --------- | ------------ | -------- | ---- |
| `N-01` | Foyer de pierres | Feu | Bâtiment | 1 | Flammes, fumée | [Fiche r8](../mocup/illustrations/assets-r8/README.md) | 1 | **Existe** |
| `N-02` | Hache de pierre, pic, maillet | Hache de pierre | Objet | 3 | En main | [`ref-hache-pierre`](references-assets/ref-hache-pierre.jpg), [`ref-pic`](references-assets/ref-pic.jpg), [`ref-maillet`](references-assets/ref-maillet.jpg) | 1 | **Existe** |
| `N-03` | Arc et flèches | Chasse à l’arc | Objet | 1 | En main | [`ref-arc`](references-assets/ref-arc.jpg) | 1 | **Existe** |
| `N-04` | Panier et réserve de nourriture | Cueillette | Objet | 4 | En main | [`ref-panier`](references-assets/ref-panier.jpg), [`ref-baies`](references-assets/ref-baies.jpg), [`ref-viande`](references-assets/ref-viande.jpg), [`ref-nourriture-sechee`](references-assets/ref-nourriture-sechee.jpg) | 1 | **Existe** |
| `N-05` | Jarres d’eau | Eau portée, Poterie à la main | Objet | 1 | En main | [`ref-jarre-eau`](references-assets/ref-jarre-eau.jpg) | 1 | **Existe** |
| `N-06` | Puits du camp | Eau portée | Bâtiment | 1 | — | [`ref-puits-camp`](references-assets/ref-puits-camp.jpg) | 1 | **Existe** |
| `N-07` | Hutte familiale | Hutte | Bâtiment | 3 | — | [Fiche r8](../mocup/illustrations/assets-r8/README.md) | 1 | **Partiel** |
| `N-08` | Séchoir | Séchage | Bâtiment | 1 | — | [Fiche r8](../mocup/illustrations/assets-r8/README.md) | 1 | **Existe** |
| `N-09` | Tas de bois et de pierre | Hache de pierre | Objet | 2 | Pièce par pièce | [`ref-buche`](references-assets/ref-buche.jpg), [`ref-pierre-taillee`](references-assets/ref-pierre-taillee.jpg) | 1 | **Existe** |
| `N-10` | Entrepôt primitif | Stockage | Bâtiment | 1 | — | [Fiche r8](../mocup/illustrations/assets-r8/README.md) | 2 | **Partiel** |
| `N-11` | Lièvre, canard mâle, biche, sanglier | Chasse à l’arc | Animal | 4 | Marche, fuite, mort | [`ref-lievre`](references-assets/ref-lievre.jpg), [`ref-canard`](references-assets/ref-canard.jpg), [`ref-biche-adulte`](references-assets/ref-biche-adulte.jpg), [`ref-sanglier`](references-assets/ref-sanglier.jpg) | 1 | **Existe** |
| `N-12` | Corps d’adultes, d’adolescents et d’enfants | Tous les métiers, naissances | Habitant | 6 | Banque commune | [Corps types](../mocup/illustrations/corps-types/README.md) | 1 | **Partiel** |
| `N-13` | Anciens, homme et femme | Vieillesse, mémoire | Habitant | 2 | Marche lente | [`ref-ancien`](references-assets/ref-ancien.jpg), [`ref-ancienne`](references-assets/ref-ancienne.jpg) | 1 | **Partiel** |
| `N-14` | Visages et coiffures | Reconnaître la lignée | Habitant | 8 | — | [`ref-tetes-adultes`](references-assets/ref-tetes-adultes.jpg), [`ref-tetes-enfants`](references-assets/ref-tetes-enfants.jpg). De face : [`ref-tete-femme-1`](references-assets/ref-tete-femme-1.jpg), [`ref-tete-homme-1`](references-assets/ref-tete-homme-1.jpg), [`ref-tete-femme-2`](references-assets/ref-tete-femme-2.jpg), [`ref-tete-homme-2`](references-assets/ref-tete-homme-2.jpg), [`ref-tete-fille`](references-assets/ref-tete-fille.jpg), [`ref-tete-garcon`](references-assets/ref-tete-garcon.jpg), [`ref-tete-adolescente`](references-assets/ref-tete-adolescente.jpg), [`ref-tete-adolescent`](references-assets/ref-tete-adolescent.jpg) | 2 | **À faire** |
| `N-15` | Hache polie et polissoir | Pierre polie | Objet | 2 | En main | [`ref-hache-polie`](references-assets/ref-hache-polie.jpg), [`ref-polissoir`](references-assets/ref-polissoir.jpg) | 1 | **Existe** |
| `N-16` | Cadre à peaux et atelier de couture | Peaux | Bâtiment | 3 | — | [`ref-cadre-peaux`](references-assets/ref-cadre-peaux.jpg), [`ref-cadre-peaux-vide`](references-assets/ref-cadre-peaux-vide.jpg), [`ref-atelier-couture`](references-assets/ref-atelier-couture.jpg) | 1 | **Existe** |
| `N-17` | Tas de peaux et d’os | Peaux, Pêche | Objet | 2 | Pièce par pièce | [`ref-tas-peaux`](references-assets/ref-tas-peaux.jpg), [`ref-tas-os`](references-assets/ref-tas-os.jpg), [`ref-peau-brute`](references-assets/ref-peau-brute.jpg), [`ref-peau-grattee`](references-assets/ref-peau-grattee.jpg), [`ref-tenue-pliee`](references-assets/ref-tenue-pliee.jpg) | 1 | **Partiel** |
| `N-18` | Aiguille d’os et grattoir | Peaux | Objet | 2 | En main | [`ref-aiguille-os`](references-assets/ref-aiguille-os.jpg), [`ref-grattoir`](references-assets/ref-grattoir.jpg) | 2 | **Existe** |
| `N-19` | Tenues de peau, été et hiver | Peaux | Habitant | 12 | Suit le corps | [`ref-tenue-peau-ete-femme`](references-assets/ref-tenue-peau-ete-femme.jpg), [`ref-tenue-peau-ete-homme`](references-assets/ref-tenue-peau-ete-homme.jpg), [`ref-tenue-peau-hiver-femme`](references-assets/ref-tenue-peau-hiver-femme.jpg), [`ref-tenue-peau-hiver-homme`](references-assets/ref-tenue-peau-hiver-homme.jpg), [`ref-tenue-peau-enfant`](references-assets/ref-tenue-peau-enfant.jpg) | 1 | **Existe** |
| `N-20` | Poste de pêche sur la berge | Pêche | Bâtiment | 1 | — | [`ref-poste-peche`](references-assets/ref-poste-peche.jpg) | 1 | **Existe** |
| `N-21` | Hameçon, ligne et nasse | Pêche | Objet | 3 | En main | [`ref-hamecon-ligne`](references-assets/ref-hamecon-ligne.jpg), [`ref-canne-peche`](references-assets/ref-canne-peche.jpg), [`ref-nasse`](references-assets/ref-nasse.jpg) | 1 | **Existe** |
| `N-22` | Poisson, vivant et pêché | Pêche | Animal | 2 | Nage | [`ref-truite`](references-assets/ref-truite.jpg) | 1 | **Existe** |
| `N-23` | Loup | Chien, menace | Animal | 2 | Marche, course, attaque | [`ref-loup`](references-assets/ref-loup.jpg) | 2 | **Partiel** |
| `N-24` | Chien et chiots | Chien | Animal | 2 | Marche, course, garde | [`ref-chien`](references-assets/ref-chien.jpg), [`ref-chiot`](references-assets/ref-chiot.jpg) | 2 | **Partiel** |
| `N-25` | Couche du chien | Chien | Objet | 1 | — | [`ref-couche-chien`](references-assets/ref-couche-chien.jpg) | 3 | **Partiel** |
| `N-26` | Terre défrichée et champ labouré à la houe | Champ et grenier | Terrain | 2 | — | [`ref-sol-laboure`](references-assets/ref-sol-laboure.jpg) | 1 | **Existe** |
| `N-27` | Grenier sur poteaux | Champ et grenier | Bâtiment | 1 | — | [`ref-grenier-poteaux`](references-assets/ref-grenier-poteaux.jpg) | 1 | **Existe** |
| `N-28` | Sac et jarre de graines | Champ et grenier | Objet | 2 | En main | [`ref-sac-graines`](references-assets/ref-sac-graines.jpg), [`ref-jarre-graines`](references-assets/ref-jarre-graines.jpg) | 1 | **Partiel** |
| `N-29` | Gens de passage | Accueil, premières graines | Habitant | 4 | Marche chargée | [`ref-passant-homme-face`](references-assets/ref-passant-homme-face.jpg), [`ref-passante-femme-face`](references-assets/ref-passante-femme-face.jpg). Charges : [`ref-hotte`](references-assets/ref-hotte.jpg), [`ref-baton-marche`](references-assets/ref-baton-marche.jpg), [`ref-sac-voyage`](references-assets/ref-sac-voyage.jpg) | 1 | **Partiel** |
| `N-30` | Tombe isolée | Morts du camp | Terrain | 1 | — | [`ref-tombe-isolee`](references-assets/ref-tombe-isolee.jpg) | 2 | **Partiel** |
| `N-31` | Souches et jeunes arbres | Coupe, trace de la crise : berge nue | Terrain | 4 | — | [`ref-souche`](references-assets/ref-souche.jpg), [`ref-jeune-arbre`](references-assets/ref-jeune-arbre.jpg), [`ref-pousse`](references-assets/ref-pousse.jpg) | 1 | **Partiel** |
| `N-32` | Grande hutte commune | Trace de la crise | Bâtiment | 1 | — | [`ref-grande-hutte`](references-assets/ref-grande-hutte.jpg) | 2 | **Partiel** |
| `N-33` | Pêcher, gratter une peau, coudre | Peaux, Pêche | Geste | 3 | — | — | 1 | **Partiel** |
| `N-34` | Approcher, nourrir et dresser une bête | Chien | Geste | 3 | — | — | 2 | **À faire** |
| `N-35` | Canard femelle et faon | Vie de la vallée | Animal | 2 | Marche, fuite | [`ref-canard-femelle`](references-assets/ref-canard-femelle.jpg), [`ref-biche`](references-assets/ref-biche.jpg) pour le faon | 3 | **Partiel** |
| `N-36` | Bois de chauffage, poutre et planche grossières | Feu, chantiers | Objet | 3 | Pièce par pièce | [`ref-bois-chauffage`](references-assets/ref-bois-chauffage.jpg), [`ref-poutre`](references-assets/ref-poutre.jpg), [`ref-planche`](references-assets/ref-planche.jpg) | 2 | **Existe** |

## 2. Village agricole

Vue d’ensemble : [10-village.jpg](illustrations/10-village.jpg). Première ère à bâtir après la maquette. Aucun métal, aucune roue, aucun soc.

| N° | Asset | Sert à | Type | Pièces | Mouvement | Référence 2D | Priorité | État |
| -- | ----- | ------ | ---- | ------- | --------- | ------------ | -------- | ---- |
| `V-01` | Blé et orge | Moisson | Terrain | 8 | Quatre stades chacun, vent | [`ref-ble`](references-assets/ref-ble.jpg), [`ref-orge`](references-assets/ref-orge.jpg) | 1 | **À faire** |
| `V-02` | Lin | Tissage | Terrain | 4 | Quatre stades, vent | Manque | 1 | **À faire** |
| `V-03` | Gerbes, paille et aire de battage | Moisson | Objet | 3 | — | Manque | 1 | **À faire** |
| `V-04` | Faucille à lames de silex, houe de bois | Moisson | Objet | 2 | En main | Manque | 1 | **À faire** |
| `V-05` | Tas de grain, farine et pain | Moisson, Meule | Objet | 3 | Pièce par pièce | Manque | 1 | **À faire** |
| `V-06` | Meule à main | Meule | Objet | 1 | Va-et-vient | Manque | 1 | **À faire** |
| `V-07` | Four à pain de terre | Meule | Bâtiment | 1 | Feu, fumée | Manque | 2 | **À faire** |
| `V-08` | Fosse d’argile | Grande poterie | Terrain | 1 | — | Manque | 1 | **À faire** |
| `V-09` | Aire de cuisson des poteries | Grande poterie | Bâtiment | 1 | Feu, fumée | Manque | 1 | **À faire** |
| `V-10` | Grandes jarres et tas d’argile | Grande poterie | Objet | 2 | — | Manque | 1 | **À faire** |
| `V-11` | Fumoir | Conservation | Bâtiment | 1 | Fumée | Manque | 2 | **À faire** |
| `V-12` | Métier à tisser vertical, fuseau | Tissage | Objet | 2 | Trame qui monte | Manque | 1 | **À faire** |
| `V-13` | Étoffes, sacs et filet de pêche | Tissage, Pêche | Objet | 3 | — | Manque | 2 | **À faire** |
| `V-14` | Tenues de lin | Tissage | Habitant | 6 | Suit le corps | Manque | 1 | **À faire** |
| `V-15` | Longue maison, deux paliers | Logement, Métiers | Bâtiment | 2 | — | Manque | 1 | **À faire** |
| `V-16` | Abri d’atelier ouvert | Métiers | Bâtiment | 2 | — | Manque | 1 | **À faire** |
| `V-17` | Foyer creusé, tuyères et soufflet de peau | Foyer à cuivre | Bâtiment | 1 | Feu, soufflet | Manque | 1 | **À faire** |
| `V-18` | Minerai vert et creuset | Foyer à cuivre | Objet | 2 | En main | Manque | 1 | **À faire** |
| `V-19` | Potager : pois et lentilles | Diversité, santé | Terrain | 4 | Deux stades chacun | Manque | 1 | **À faire** |
| `V-20` | Clôture de branches tressées, portillon | Champs, Élevage | Bâtiment | 3 | Portillon | Manque | 1 | **À faire** |
| `V-21` | Enclos couvert, abreuvoir, foin | Élevage | Bâtiment | 3 | — | Manque | 2 | **À faire** |
| `V-22` | Mouton à poil court et agneau | Élevage | Animal | 2 | Marche, broute | Manque | 2 | **À faire** |
| `V-23` | Chèvre et chevreau | Élevage | Animal | 2 | Marche, broute | [`ref-chevre`](references-assets/ref-chevre.jpg) | 2 | **Partiel** |
| `V-24` | Aurochs | Élevage, gibier | Animal | 1 | Marche, charge | [`ref-aurochs`](references-assets/ref-aurochs.jpg) | 2 | **Partiel** |
| `V-25` | Vache, bœuf et veau | Élevage | Animal | 3 | Marche, broute | [`ref-vache`](references-assets/ref-vache.jpg) à adapter | 2 | **Partiel** |
| `V-26` | Porc et porcelet | Élevage | Animal | 2 | Marche, fouille | Manque | 2 | **À faire** |
| `V-27` | Lait et fromage | Élevage | Objet | 2 | — | Manque | 3 | **À faire** |
| `V-28` | Araire de bois et joug | Champs, Élevage | Objet | 2 | Attelé | Manque | 2 | **À faire** |
| `V-29` | Premier cimetière | Rites | Terrain | 2 | — | Manque | 1 | **À faire** |
| `V-30` | Palissade légère | Garde du village | Bâtiment | 3 | — | Manque | 2 | **À faire** |
| `V-31` | Rigole d’irrigation | Trace de la crise : canal | Terrain | 2 | Eau | Manque | 2 | **À faire** |
| `V-32` | Champ au repos et sentier de forêt | Trace de la crise | Terrain | 2 | — | Manque | 2 | **À faire** |
| `V-33` | Souris | Pertes au grenier | Animal | 1 | Course | Manque | 3 | **À faire** |
| `V-34` | Semer, biner, moissonner, battre, moudre | Moisson, Meule | Geste | 5 | — | — | 1 | **À faire** |
| `V-35` | Modeler, tisser, souffler sur le feu | Grande poterie, Tissage, Foyer à cuivre | Geste | 3 | — | — | 1 | **À faire** |
| `V-36` | Traire, mener une bête | Élevage | Geste | 2 | — | — | 2 | **À faire** |
| `V-37` | Parler, soigner, enterrer, jouer | Vie du village | Geste | 4 | — | — | 2 | **À faire** |

## 3. Âge des métaux

Vue d’ensemble : [11-metaux.jpg](illustrations/11-metaux.jpg). Le métal est rare : les outils de pierre restent visibles partout.

| N° | Asset | Sert à | Type | Pièces | Mouvement | Référence 2D | Priorité | État |
| -- | ----- | ------ | ---- | ------- | --------- | ------------ | -------- | ---- |
| `M-01` | Affleurement et mine de cuivre à ciel ouvert | Outils de cuivre | Terrain | 2 | — | Manque | 1 | **À faire** |
| `M-02` | Lingots, minerai et tas de charbon de bois | Outils de cuivre, Four | Objet | 3 | Pièce par pièce | Manque | 1 | **À faire** |
| `M-03` | Hache, ciseau et râtelier de cuivre | Outils de cuivre | Objet | 3 | En main | Manque | 1 | **À faire** |
| `M-04` | Four d’alliage de terre | Four | Bâtiment | 1 | Feu, fumée | Manque | 1 | **À faire** |
| `M-05` | Meule de charbonnier | Four | Bâtiment | 1 | Fumée | Manque | 1 | **À faire** |
| `M-06` | Étain rapporté | Bronze | Objet | 1 | — | Manque | 1 | **À faire** |
| `M-07` | Moules de pierre et creuset de coulée | Bronze | Objet | 2 | Métal liquide | Manque | 1 | **À faire** |
| `M-08` | Outils et parures de bronze | Bronze | Objet | 4 | En main | Manque | 1 | **À faire** |
| `M-09` | Maison de l’artisan | Atelier spécialisé | Bâtiment | 2 | — | Manque | 1 | **À faire** |
| `M-10` | Maison de bois et maison ronde | Logement | Bâtiment | 2 | — | Manque | 1 | **À faire** |
| `M-11` | Cheval sauvage, petit cheval trapu et poulain | Cheval | Animal | 3 | Marche, trot, attelé | Manque | 2 | **À faire** |
| `M-12` | Abri à chevaux, harnais | Cheval | Bâtiment | 2 | — | Manque | 2 | **À faire** |
| `M-13` | Traîneau et chariot à roues pleines | Cheval | Objet | 2 | Roues, attelé | Manque | 2 | **À faire** |
| `M-14` | Mouton à toison | Laine | Animal | 1 | Marche, broute | [`ref-mouton`](references-assets/ref-mouton.jpg) | 2 | **Partiel** |
| `M-15` | Toisons et étoffes de laine | Laine | Objet | 2 | — | Manque | 2 | **À faire** |
| `M-16` | Tenues de laine | Laine | Habitant | 6 | Suit le corps | Manque | 2 | **À faire** |
| `M-17` | Bas fourneau et scories | Bas fourneau | Bâtiment | 2 | Feu, fumée | Manque | 1 | **À faire** |
| `M-18` | Tertre et enclos des morts | Lieu des morts agrandi | Terrain | 2 | — | Manque | 2 | **À faire** |
| `M-19` | Terre noircie autour du four | Trace de la crise : fumées | Terrain | 1 | — | [`ref-sol-noirci`](references-assets/ref-sol-noirci.jpg) à adapter | 2 | **À faire** |
| `M-20` | Extraire, fondre, couler, marteler | Outils de cuivre, Bronze | Geste | 4 | — | — | 1 | **À faire** |
| `M-21` | Atteler et conduire | Cheval | Geste | 2 | — | — | 2 | **À faire** |

## 4. Âge du fer

Vue d’ensemble : [12-fer.jpg](illustrations/12-fer.jpg). Peu d’objets, mais l’enceinte est le premier grand kit de murs.

| N° | Asset | Sert à | Type | Pièces | Mouvement | Référence 2D | Priorité | État |
| -- | ----- | ------ | ---- | ------- | --------- | ------------ | -------- | ---- |
| `F-01` | Forge ouverte et foyer de forge | Forge | Bâtiment | 1 | Feu, étincelles | Manque | 1 | **À faire** |
| `F-02` | Enclume, marteau et pinces | Forge | Objet | 3 | En main | Manque | 1 | **À faire** |
| `F-03` | Minerai de fer, loupe et barres | Forge | Objet | 3 | Pièce par pièce | Manque | 1 | **À faire** |
| `F-04` | Outils de fer : hache, faucille, faux, soc | Forge | Objet | 4 | En main | Manque | 1 | **À faire** |
| `F-05` | Mur de pierre et de bois : droit, angle, porte | Enceinte | Bâtiment | 4 | Porte | Manque | 1 | **À faire** |
| `F-06` | Fossé et talus | Enceinte | Terrain | 2 | — | Manque | 1 | **À faire** |
| `F-07` | Digue | Trace de la crise : crue | Bâtiment | 2 | — | Manque | 2 | **À faire** |
| `F-08` | Prairie humide | Trace de la crise : crue | Terrain | 1 | — | [`ref-sol-prairie-humide`](references-assets/ref-sol-prairie-humide.jpg) à adapter | 2 | **À faire** |
| `F-09` | Crue : eau brune et haute | Crise | Effet | 1 | Eau | — | 2 | **À faire** |
| `F-10` | Grande maison de bois | Logement | Bâtiment | 2 | — | Manque | 1 | **À faire** |
| `F-11` | Salle commune et place | Ouvrage civique | Bâtiment | 2 | — | Manque | 1 | **À faire** |
| `F-12` | Poule, coq et poussins | Poule | Animal | 3 | Marche, picore | [`ref-poule`](references-assets/ref-poule.jpg) à adapter | 2 | **Partiel** |
| `F-13` | Poulailler et nid | Poule | Bâtiment | 1 | — | Manque | 2 | **À faire** |
| `F-14` | Avoine | Champ | Terrain | 4 | Quatre stades, vent | [`ref-avoine`](references-assets/ref-avoine.jpg) | 2 | **À faire** |
| `F-15` | Meule tournante à main, tour de potier | Meule, Grande poterie | Objet | 2 | Rotation | Manque | 3 | **À faire** |
| `F-16` | Tenues de laine, manteaux et tabliers de forge | Vêtement | Habitant | 6 | Suit le corps | Manque | 2 | **À faire** |
| `F-17` | Forger, faucher | Forge | Geste | 2 | — | — | 1 | **À faire** |

## 5. Cité antique

Vue d’ensemble : [13-cite.jpg](illustrations/13-cite.jpg). La pierre taillée, la tuile et les gens d’ailleurs entrent dans la vallée.

| N° | Asset | Sert à | Type | Pièces | Mouvement | Référence 2D | Priorité | État |
| -- | ----- | ------ | ---- | ------- | --------- | ------------ | -------- | ---- |
| `C-01` | Route pavée : droite, courbe, croisement | Voie | Terrain | 4 | — | [`ref-sol-pave`](references-assets/ref-sol-pave.jpg) | 1 | **À faire** |
| `C-02` | Pont de pierre | Voie | Bâtiment | 1 | — | Manque | 1 | **À faire** |
| `C-03` | Borne et porte sur la route | Voie, trace de la crise : marchand | Bâtiment | 2 | Porte | Manque | 2 | **À faire** |
| `C-04` | Marchand et son escorte | Contact | Habitant | 3 | Marche | Manque | 1 | **À faire** |
| `C-05` | Charrette de marchand et bœufs | Contact | Objet | 1 | Roues, attelé | Manque | 1 | **À faire** |
| `C-06` | Marchandises : amphores, sel, ballots | Contact, Commerce | Objet | 3 | — | Manque | 1 | **À faire** |
| `C-07` | Tablettes de cire et stylet | Signes | Objet | 2 | En main | Manque | 1 | **À faire** |
| `C-08` | Maison des comptes | Signes | Bâtiment | 1 | — | Manque | 1 | **À faire** |
| `C-09` | Étal et entrepôt du marchand | Commerce | Bâtiment | 2 | — | Manque | 1 | **À faire** |
| `C-10` | Pièces de monnaie | Commerce | Objet | 1 | — | Manque | 3 | **À faire** |
| `C-11` | Canal maçonné et aqueduc simple | Eau amenée | Bâtiment | 3 | Eau | Manque | 1 | **À faire** |
| `C-12` | Puits collectif et fontaine | Eau amenée | Bâtiment | 2 | Eau | [`ref-puits`](references-assets/ref-puits.jpg) | 1 | **À faire** |
| `C-13` | Chat et chatons | Chat | Animal | 2 | Marche, chasse, sommeil | [`ref-chat`](references-assets/ref-chat.jpg) à adapter | 2 | **Partiel** |
| `C-14` | Rat | Pertes au grenier, peste | Animal | 1 | Course | Manque | 3 | **À faire** |
| `C-15` | Moulin à eau, bief et vanne | Moulin | Bâtiment | 2 | Roue | Manque | 1 | **À faire** |
| `C-16` | Maison de pierre et de tuile | Logement | Bâtiment | 3 | — | Manque | 1 | **À faire** |
| `C-17` | Carrière de pierre et four à tuiles | Pierre, tuiles | Bâtiment | 2 | Fumée | Manque | 2 | **À faire** |
| `C-18` | Temple ou sanctuaire | Culte civique | Bâtiment | 1 | — | Manque | 2 | **À faire** |
| `C-19` | Maison de soins | Trace de la crise : marchand | Bâtiment | 1 | — | Manque | 2 | **À faire** |
| `C-20` | Chou à feuilles | Potager | Terrain | 2 | Deux stades | Manque | 2 | **À faire** |
| `C-21` | Tenues de la cité | Vêtement | Habitant | 6 | Suit le corps | Manque | 2 | **À faire** |
| `C-22` | Tailler la pierre, paver, compter, marchander | Voie, Signes, Commerce | Geste | 4 | — | — | 1 | **À faire** |

## 6. Moyen Âge

Vue d’ensemble : [14-moyen-age.jpg](illustrations/14-moyen-age.jpg). Le bourg se compose par kit : une même maison change de façade, de toit et d’atelier.

| N° | Asset | Sert à | Type | Pièces | Mouvement | Référence 2D | Priorité | État |
| -- | ----- | ------ | ---- | ------- | --------- | ------------ | -------- | ---- |
| `B-01` | Maisons à pans de bois | Bourg | Bâtiment | 4 | — | Manque | 1 | **À faire** |
| `B-02` | Rue, place et halle de marché | Bourg | Bâtiment | 3 | — | Manque | 1 | **À faire** |
| `B-03` | Étals et denrées | Bourg | Objet | 3 | — | Manque | 2 | **À faire** |
| `B-04` | Ateliers du charron, du charpentier et du tisserand | Outillage de fer courant | Bâtiment | 3 | — | Manque | 1 | **À faire** |
| `B-05` | Outils courants et brouette | Outillage de fer courant | Objet | 5 | En main | Manque | 1 | **À faire** |
| `B-06` | Planches, cuir et scierie à bras | Outillage de fer courant | Objet | 3 | — | Manque | 2 | **À faire** |
| `B-07` | Cheval de trait, collier et charrue | Champs, transport | Animal | 3 | Marche, attelé | [`ref-cheval`](references-assets/ref-cheval.jpg) | 2 | **Partiel** |
| `B-08` | Église | Église | Bâtiment | 1 | — | Manque | 1 | **À faire** |
| `B-09` | Cimetière clos | Église, trace de la crise : peste | Terrain | 2 | — | Manque | 1 | **À faire** |
| `B-10` | Fosse de coulée et moule | Cloche | Bâtiment | 1 | Métal liquide | Manque | 2 | **À faire** |
| `B-11` | Cloche et charpente du clocher | Cloche | Objet | 1 | Balancement | Manque | 2 | **À faire** |
| `B-12` | Presse à imprimer et atelier | Imprimerie ou manufacture, Second atelier | Bâtiment | 2 | Presse | Manque | 1 | **À faire** |
| `B-13` | Manufacture, longue salle | Imprimerie ou manufacture, Second atelier | Bâtiment | 1 | — | Manque | 1 | **À faire** |
| `B-14` | Livres copiés | Signes, savoir | Objet | 1 | — | Manque | 3 | **À faire** |
| `B-15` | Champs en trois soles | Jachère comprise | Terrain | 3 | — | Manque | 2 | **À faire** |
| `B-16` | Chou pommé | Potager | Terrain | 2 | Deux stades | [`ref-chou`](references-assets/ref-chou.jpg) | 2 | **À faire** |
| `B-17` | Hameau et clairière | Trace de la crise : peste | Bâtiment | 2 | — | Manque | 2 | **À faire** |
| `B-18` | Cave et cellier | Conservation | Bâtiment | 1 | — | Manque | 3 | **À faire** |
| `B-19` | Tenues du bourg | Vêtement, bien-être | Habitant | 8 | Suit le corps | Manque | 2 | **À faire** |
| `B-20` | Imprimer, scier, prier, sonner | Église, Imprimerie ou manufacture | Geste | 4 | — | — | 2 | **À faire** |

## 7. Époque moderne

Vue d’ensemble : [15-moderne.jpg](illustrations/15-moderne.jpg). Le second atelier reprend le modèle non choisi au Moyen Âge : rien à refaire.

| N° | Asset | Sert à | Type | Pièces | Mouvement | Référence 2D | Priorité | État |
| -- | ----- | ------ | ---- | ------- | --------- | ------------ | -------- | ---- |
| `E-01` | Maisons de ville en pierre et en ardoise | Logement, faubourgs | Bâtiment | 4 | — | Manque | 1 | **À faire** |
| `E-02` | Atelier d’instruments | Mesure | Bâtiment | 1 | — | Manque | 1 | **À faire** |
| `E-03` | Horloge, balance et compas | Mesure | Objet | 3 | Aiguilles | Manque | 1 | **À faire** |
| `E-04` | Maison du registre | Registre du ciel | Bâtiment | 1 | Fenêtre éclairée | Manque | 2 | **À faire** |
| `E-05` | Lunette, girouette, pluviomètre et registre | Registre du ciel | Objet | 4 | Girouette | Manque | 2 | **À faire** |
| `E-06` | Puits de mine et chevalement de bois | Charbon | Bâtiment | 2 | Poulie | Manque | 1 | **À faire** |
| `E-07` | Tas de charbon et terril | Charbon | Terrain | 2 | — | Manque | 1 | **À faire** |
| `E-08` | Machine à vapeur et son bâtiment | Vapeur ou rails, Seconde force | Bâtiment | 2 | Balancier, vapeur | Manque | 1 | **À faire** |
| `E-09` | Voie ferrée : droite, courbe, aiguille | Vapeur ou rails, Seconde force | Terrain | 3 | — | Manque | 1 | **À faire** |
| `E-10` | Wagon tiré à bras ou au cheval | Vapeur ou rails | Objet | 1 | Roues | Manque | 1 | **À faire** |
| `E-11` | Papier et imprimés | Second atelier | Objet | 2 | — | Manque | 2 | **À faire** |
| `E-12` | Tomate | Potager | Terrain | 3 | Trois stades | [`ref-tomate`](references-assets/ref-tomate.jpg) | 2 | **À faire** |
| `E-13` | Maïs | Champ | Terrain | 4 | Quatre stades, vent | [`ref-mais`](references-assets/ref-mais.jpg) | 2 | **À faire** |
| `E-14` | Incendie et bâtiment brûlé | Crise | Effet | 2 | Flammes, fumée | — | 2 | **À faire** |
| `E-15` | Carrière profonde | Trace de la crise : incendie | Terrain | 1 | — | Manque | 2 | **À faire** |
| `E-16` | Colline déboisée | Trace de la crise : incendie | Terrain | 1 | — | Manque | 3 | **À faire** |
| `E-17` | Tenues modernes | Vêtement | Habitant | 8 | Suit le corps | Manque | 2 | **À faire** |
| `E-18` | Piocher au fond, mesurer, conduire une machine | Charbon, Mesure, Vapeur ou rails | Geste | 3 | — | — | 1 | **À faire** |

## 8. Âge industriel

Vue d’ensemble : [16-industriel.jpg](illustrations/16-industriel.jpg). Le tronc commun aux quatre voies. Ce qui dépend de l’énergie est dans les voies.

| N° | Asset | Sert à | Type | Pièces | Mouvement | Référence 2D | Priorité | État |
| -- | ----- | ------ | ---- | ------- | --------- | ------------ | -------- | ---- |
| `I-01` | Locomotive à vapeur et wagons | Seconde force | Objet | 4 | Roues, vapeur | Manque | 1 | **À faire** |
| `I-02` | Gare et réservoir d’eau | Seconde force | Bâtiment | 2 | — | Manque | 1 | **À faire** |
| `I-03` | Usine de brique, cheminée et entrepôt | Usine | Bâtiment | 3 | Fumée | Manque | 1 | **À faire** |
| `I-04` | Acier, machines et conserves | Usine | Objet | 3 | — | Manque | 1 | **À faire** |
| `I-05` | Bassins de filtre et canal de dérivation | Rivière vivante, trace de la crise : vallée | Bâtiment | 3 | Eau | Manque | 2 | **À faire** |
| `I-06` | Eau souillée, puis eau claire | Rivière vivante | Effet | 2 | Eau | — | 2 | **À faire** |
| `I-07` | Dynamo et atelier électrique | Électricité d’usage | Bâtiment | 1 | Rotation | Manque | 1 | **À faire** |
| `I-08` | Lampes et poteaux | Électricité d’usage | Objet | 3 | Lumière de nuit | Manque | 1 | **À faire** |
| `I-09` | Lignes et transformateur du réseau | Centrale de réseau | Bâtiment | 2 | — | Manque | 1 | **À faire** |
| `I-10` | Immeuble ouvrier | Logement | Bâtiment | 3 | — | Manque | 1 | **À faire** |
| `I-11` | Hôpital et école | Santé, savoir | Bâtiment | 2 | — | Manque | 2 | **À faire** |
| `I-12` | Forêt morte et arbres noircis | Pollution | Terrain | 3 | — | Manque | 2 | **À faire** |
| `I-13` | Terre morte clôturée | Trace de la crise : vallée | Terrain | 2 | — | Manque | 2 | **À faire** |
| `I-14` | Friche qui reverdit | Trace de la crise : vallée | Terrain | 2 | — | Manque | 2 | **À faire** |
| `I-15` | Suie, fumée d’usine et ciel sale | Pollution | Effet | 2 | Fumée | — | 2 | **À faire** |
| `I-16` | Tenues d’atelier et de ville | Vêtement | Habitant | 8 | Suit le corps | Manque | 2 | **À faire** |
| `I-17` | Conduire un train, travailler à la chaîne | Seconde force, Usine | Geste | 3 | — | — | 1 | **À faire** |

## 9. Âge spatial

Vue d’ensemble : [50-colonie-lunaire.jpg](illustrations/50-colonie-lunaire.jpg). Le tronc commun aux quatre voies, puis la Lune.

| N° | Asset | Sert à | Type | Pièces | Mouvement | Référence 2D | Priorité | État |
| -- | ----- | ------ | ---- | ------- | --------- | ------------ | -------- | ---- |
| `S-01` | Engin volant et hangar | Vol | Bâtiment | 2 | Vol | Manque | 1 | **À faire** |
| `S-02` | Tour de lancement et socle | Pas de tir | Bâtiment | 2 | Bras | Manque | 1 | **À faire** |
| `S-03` | Décollage et retombées | Pas de tir, crise | Effet | 2 | Flammes, fumée | — | 1 | **À faire** |
| `S-04` | Satellite | Satellite | Objet | 1 | Panneaux | Manque | 1 | **À faire** |
| `S-05` | Salle de contrôle et antenne | Satellite | Bâtiment | 2 | Antenne | Manque | 1 | **À faire** |
| `S-06` | Quartier moderne | Logement | Bâtiment | 3 | — | Manque | 2 | **À faire** |
| `S-07` | Premier foyer restauré, charbon et boîte de verre | Le tison | Objet | 3 | — | Manque | 2 | **À faire** |
| `S-08` | Surface de la Lune, cratères et rochers | Colonie lunaire | Terrain | 4 | — | [`ref-sol-lune`](references-assets/ref-sol-lune.jpg) | 1 | **À faire** |
| `S-09` | Terre vue de la Lune | Colonie lunaire | Terrain | 1 | Rotation lente | Manque | 1 | **À faire** |
| `S-10` | Modules d’habitat et sas | Colonie lunaire | Bâtiment | 4 | Porte | Manque | 1 | **À faire** |
| `S-11` | Serre lunaire : pois, chou, tomate | Colonie lunaire | Bâtiment | 1 | Lumière | Manque | 1 | **À faire** |
| `S-12` | Atterrisseur et rover | Colonie lunaire | Objet | 2 | Roues | Manque | 2 | **À faire** |
| `S-13` | Panneaux solaires et réservoirs | Colonie lunaire | Objet | 2 | — | Manque | 3 | **À faire** |
| `S-14` | Hublot du dernier regard | Fin de partie | Bâtiment | 1 | — | Manque | 1 | **À faire** |
| `S-15` | Vallée du dernier regard, verte ou abîmée | Fin de partie | Terrain | 2 | — | Manque | 1 | **À faire** |
| `S-16` | Clairière brûlée | Trace de la crise : dernier tir | Terrain | 1 | — | Manque | 2 | **À faire** |
| `S-17` | Tenues modernes et combinaisons spatiales | Colonie lunaire | Habitant | 8 | Suit le corps | Manque | 1 | **À faire** |
| `S-18` | Marcher sur la Lune, planter, piloter | Colonie lunaire | Geste | 3 | — | — | 1 | **À faire** |

## 10. Quatre voies

Une partie n’en montre qu’une. Les quatre se jouent en volumes gris ; une seule peut être finie d’abord.

### Vapeur

Vue d’ensemble : [20-voie-vapeur.jpg](illustrations/20-voie-vapeur.jpg).

| N° | Asset | Sert à | Type | Pièces | Mouvement | Référence 2D | Priorité | État |
| -- | ----- | ------ | ---- | ------- | --------- | ------------ | -------- | ---- |
| `VA-01` | Fonderie de laiton | Extraire et produire | Bâtiment | 1 | Feu, fumée | Manque | 1 | **À faire** |
| `VA-02` | Chaudières et grande roue | Voie d’énergie | Bâtiment | 2 | Roue, vapeur | Manque | 1 | **À faire** |
| `VA-03` | Centrale à vapeur | Centrale de réseau | Bâtiment | 1 | Vapeur | Manque | 1 | **À faire** |
| `VA-04` | Canon géant | Pas de tir | Bâtiment | 1 | Tir | Manque | 1 | **À faire** |
| `VA-05` | Capsule à vapeur | Colonie lunaire | Objet | 1 | Vol | Manque | 1 | **À faire** |
| `VA-06` | Habillage : laiton, tuyaux, engrenages | Allure de la vallée | Objet | 5 | Engrenages | Manque | 2 | **À faire** |
| `VA-07` | Chaudière éclatée | Crise de la voie | Effet | 1 | Vapeur | — | 2 | **À faire** |

### Pétrole

Vue d’ensemble : [21-voie-petrole.jpg](illustrations/21-voie-petrole.jpg).

| N° | Asset | Sert à | Type | Pièces | Mouvement | Référence 2D | Priorité | État |
| -- | ----- | ------ | ---- | ------- | --------- | ------------ | -------- | ---- |
| `PE-01` | Derrick et pompe | Voie d’énergie | Bâtiment | 2 | Balancier | Manque | 1 | **À faire** |
| `PE-02` | Raffinerie et réservoirs | Extraire et produire | Bâtiment | 3 | Torchère | Manque | 1 | **À faire** |
| `PE-03` | Centrale à fioul | Centrale de réseau | Bâtiment | 1 | Fumée | Manque | 1 | **À faire** |
| `PE-04` | Fusée à carburant liquide | Pas de tir, Colonie lunaire | Objet | 1 | Vol | Manque | 1 | **À faire** |
| `PE-05` | Route goudronnée | Transport | Terrain | 3 | — | Manque | 2 | **À faire** |
| `PE-06` | Camion, voiture et locomotive diesel | Transport | Objet | 3 | Roues | Manque | 2 | **À faire** |
| `PE-07` | Nappe souillée | Crise de la voie | Effet | 1 | Eau | — | 2 | **À faire** |

### Plasma

Vue d’ensemble : [22-voie-plasma.jpg](illustrations/22-voie-plasma.jpg).

| N° | Asset | Sert à | Type | Pièces | Mouvement | Référence 2D | Priorité | État |
| -- | ----- | ------ | ---- | ------- | --------- | ------------ | -------- | ---- |
| `PL-01` | Barrage | Voie d’énergie | Bâtiment | 1 | Eau | Manque | 1 | **À faire** |
| `PL-02` | Bobines et accumulateurs | Extraire et produire | Bâtiment | 3 | Arcs | Manque | 1 | **À faire** |
| `PL-03` | Centrale hydraulique | Centrale de réseau | Bâtiment | 1 | Eau | Manque | 1 | **À faire** |
| `PL-04` | Rampe électrique | Pas de tir | Bâtiment | 3 | Anneaux lumineux | Manque | 1 | **À faire** |
| `PL-05` | Vaisseau à plasma | Colonie lunaire | Objet | 1 | Vol | Manque | 1 | **À faire** |
| `PL-06` | Pylônes et lampes à arc | Allure de la vallée | Objet | 2 | Lumière de nuit | Manque | 2 | **À faire** |
| `PL-07` | Arcs électriques et surcharge | Crise de la voie | Effet | 2 | Arcs | — | 2 | **À faire** |

### Atome

Vue d’ensemble : [23-voie-atome.jpg](illustrations/23-voie-atome.jpg).

| N° | Asset | Sert à | Type | Pièces | Mouvement | Référence 2D | Priorité | État |
| -- | ----- | ------ | ---- | ------- | --------- | ------------ | -------- | ---- |
| `AT-01` | Mine et usine de minerai | Extraire et produire | Bâtiment | 2 | — | Manque | 1 | **À faire** |
| `AT-02` | Dôme du réacteur | Voie d’énergie | Bâtiment | 1 | Lueur | Manque | 1 | **À faire** |
| `AT-03` | Tours de refroidissement et centrale | Centrale de réseau | Bâtiment | 2 | Vapeur | Manque | 1 | **À faire** |
| `AT-04` | Fusée à moteur nucléaire | Pas de tir, Colonie lunaire | Objet | 1 | Vol | Manque | 1 | **À faire** |
| `AT-05` | Pavillons à dôme et monorail | Allure de la vallée | Bâtiment | 4 | Rame | Manque | 2 | **À faire** |
| `AT-06` | Voiture arrondie | Transport | Objet | 1 | Roues | Manque | 3 | **À faire** |
| `AT-07` | Fuite et zone interdite | Crise de la voie | Effet | 2 | Lueur | — | 2 | **À faire** |

## 11. Ruines

Un ouvrage remplacé laisse une ruine. Elle se tire du modèle d’origine : à prévoir en le modelant.

| N° | Asset | Sert à | Type | Pièces | Mouvement | Référence 2D | Priorité | État |
| -- | ----- | ------ | ---- | ------- | --------- | ------------ | -------- | ---- |
| `R-01` | Foyer et hutte | Néolithique | Bâtiment | 2 | — | — | 2 | **À faire** |
| `R-02` | Grenier et longue maison | Village agricole | Bâtiment | 2 | — | — | 2 | **À faire** |
| `R-03` | Foyer à cuivre et four | Âge des métaux | Bâtiment | 2 | — | — | 2 | **À faire** |
| `R-04` | Mur d’enceinte | Âge du fer | Bâtiment | 2 | — | — | 2 | **À faire** |
| `R-05` | Route, temple et aqueduc | Cité antique | Bâtiment | 3 | — | — | 2 | **À faire** |
| `R-06` | Moulin, église et maison de bourg | Moyen Âge | Bâtiment | 3 | — | — | 2 | **À faire** |
| `R-07` | Chevalement et cheminée | Époque moderne, âge industriel | Bâtiment | 2 | — | — | 3 | **À faire** |
