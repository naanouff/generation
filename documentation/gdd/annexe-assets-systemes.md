# Annexe — Assets et systèmes

**Statut :** premier inventaire, à tenir à jour à l’étape 4  
**Date :** 29 déc. 2026  
**Étape :** 3  
**GDD :** [gdd.md](gdd.md)  
**Production :** [assets-par-ere.md](assets-par-ere.md), les assets rangés ère par ère ; [systemes-par-ere.md](systemes-par-ere.md), les systèmes  
**Maquette :** [../etape-2.md](../etape-2.md), version 0.2.0

Ce que le jeu entier demande, du camp à la Lune, et ce que la maquette contient déjà. L’inventaire vient du code et des fichiers de `public/`, pas des seuls documents.

## Comment lire

| État | Sens |
| ---- | ---- |
| **Existe** | Joué ou visible dans la maquette. |
| **Partiel** | Une partie existe, ou le fichier est là sans servir, ou la forme est provisoire. |
| **À faire** | Rien dans la maquette. |

« Existe » ne veut pas dire « final ». Les modèles de la maquette servent de blocking ; les assets finaux viennent à l’étape 5. À l’étape 4, un volume gris suffit pour tout ce qui est à faire.

## Bilan

| Partie | Existe | Partiel | À faire |
| ------ | ------ | ------- | ------- |
| Systèmes | 25 | 12 | 31 |
| Assets communs | 16 | 9 | 20 |
| Bâtiments et ouvrages | 6 | 4 | 50 |
| Quatre voies | 0 | 0 | 4 |
| Ressources | 1 | 1 | 8 |
| Interface | 8 | 1 | 12 |
| Son | 0 | 0 | 8 |
| **Total** | **56** | **27** | **133** |

Une ligne compte pour un, qu’elle porte un petit objet ou un grand système. Ce tableau dit la couverture, pas la charge de travail.

---

## 1. Systèmes

### 1.1 Socle

| Système | Rôle | État | Dans la maquette |
| ------- | ---- | ---- | ---------------- |
| Noyau de simulation | Pas de temps, ordre des systèmes, modificateurs | **Existe** | [`src/game/kernel/`](../../src/game/kernel/) |
| Hasard à graine | Rejouer une même partie | **Existe** | [`rng.ts`](../../src/game/rng.ts) |
| Horloge | Heure, jour, pause, x1, x2, x4 | **Existe** | [`clock.ts`](../../src/game/clock.ts) |
| Saisons | Quatre saisons qui tournent | **Existe** | Première année de la maquette, puis quatre saisons de 6 jours chaque année |
| Années compressées | Enchaîner les années d’une ère | **À faire** | — |
| Fin de partie | Victoire, échec, bilan | **Partiel** | Échec sous deux survivants, raconté. Pas d’exode ni de fin lunaire |
| Sauvegarde | Reprendre une partie de dix heures | **Existe** | Une partie gardée dans le navigateur, journal compris |
| Journal de partie | Raconter et exporter la partie | **Existe** | [`journal.ts`](../../src/gameView/journal.ts) |
| Statistiques | Lire l’évolution des stocks et des gens | **Existe** | [`stats.ts`](../../src/gameView/stats.ts) |
| Version affichée | Relier un retour à une version | **Existe** | [`version.ts`](../../src/version.ts) |

### 1.2 Gens

| Système | Rôle | État | Dans la maquette |
| ------- | ---- | ---- | ---------------- |
| Habitants nommés | Nom, classe d’âge, santé, métier | **Existe** | [`colony.ts`](../../src/game/colony.ts). Départ à deux adultes |
| Affectation par personne | Un nombre de gens par poste | **Existe** | Sept postes : cueillette, chasse, bois, pierre, eau, séchage, construction |
| Faim, soif, froid, chaleur | Besoins de survie | **Existe** | [`needs.ts`](../../src/game/systems/needs.ts), [`thermal.ts`](../../src/game/systems/thermal.ts) |
| Santé complète | Travail excessif, avarié, diversité, maladies, soin | **Partiel** | La santé suit faim, soif, froid et chaleur. Aucune maladie, aucun soin |
| Naissances | Faire grandir la lignée | **Existe** | Au printemps, si un couple, 15 rations et une place libre |
| Âges de la vie | Grandir, vieillir, mourir de vieillesse | **Existe** | Quatre âges. Mort de vieillesse après 2 à 4 ans d’ancien |
| Accueil de gens de passage | Grandir autrement, recevoir graines et bêtes | **Partiel** | [`visitors.ts`](../../src/game/systems/visitors.ts). Une venue chaque été : accueillir, partager un repas ou laisser partir. Des graines, pas de bêtes. Habits de voyage de l’auteur, `tenue-voyage-*.glb`, portés une fois accueillis. Hotte, bâton et sac gardés le jour de l’arrivée |
| Départs | Perdre des gens quand la vie est trop dure | **À faire** | — |
| Lignée | Filiation, descendants mis en avant | **Partiel** | Parents, premiers ancêtres et enfants sur la fiche. Pas de descendants mis en avant |
| Affectation par famille | Gérer de 40 à 300 habitants | **À faire** | — |
| Affectation par quartier | Gérer 300 habitants et plus | **À faire** | — |
| Vêtements et chaleur | Bonus selon la matière | **Partiel** | Une tenue de peau par personne, 8 °C au froid. Elle se voit sur le corps, légère en fin d’été, chaude le reste de l’année. Une seule matière |
| Bien-être | À partir du Moyen Âge | **À faire** | — |
| Métiers et savoir-faire | Meilleur rendement avec l’expérience | **À faire** | — |

### 1.3 Lieu et production

| Système | Rôle | État | Dans la maquette |
| ------- | ---- | ---- | ---------------- |
| Pose libre et orientation | Choisir où bâtir | **Existe** | [`placement.ts`](../../src/game/systems/placement.ts) |
| Chantiers | Coût, points de travail, annulation | **Existe** | [`buildings.ts`](../../src/game/systems/buildings.ts) |
| Paliers de bâtiment | Améliorer sans rebâtir | **À faire** | — |
| Ruines et réemploi | Le lieu garde la mémoire | **À faire** | — |
| Gisements limités | Bois, pierre, flore qui s’épuisent | **Existe** | [`resourceNodes.ts`](../../src/game/model/resourceNodes.ts) |
| Croissance des plantes | Pousser, repousser, mourir | **Existe** | [`vegetation.ts`](../../src/game/systems/vegetation.ts) |
| Gibier et chasse | Bêtes qui fuient, viande | **Existe** | [`wildlife.ts`](../../src/game/systems/wildlife.ts), [`hunting.ts`](../../src/game/systems/hunting.ts) |
| Équilibre du gibier | Bêtes qui se reproduisent ou disparaissent | **À faire** | — |
| Aliments distincts et avarie | Rations et pertes par aliment | **Existe** | [`resources.ts`](../../src/game/model/resources.ts) |
| Séchage | Conserver avant le grain | **Existe** | [`production.ts`](../../src/game/systems/production.ts) |
| Chaînes de production | Transformer en plusieurs étapes | **Existe** | Séchage en une étape, peaux en deux : grattage puis couture |
| Stockage | Capacité par type de bâtiment | **Existe** | Réserves de départ, puits et entrepôt primitif, dont le stock se voit |
| Agriculture | Semis, moisson, jachère, rendement, potager | **À faire** | — |
| Pêche | Poisson, nasse, filet | **Partiel** | Un métier sur la berge, une prise par saison. La nasse n’est qu’un décor. Pas de filet |
| Élevage | Troupeau, enclos, fourrage | **À faire** | — |
| Domestication | Obtenir, garder, faire naître | **À faire** | — |
| Énergie | Eau, charbon, vapeur, réseau | **À faire** | — |
| Portage réel | Ce que chacun transporte | **À faire** | Les stocks arrivent sans transport compté |
| Transport et routes | Voie, rails, distances | **Partiel** | Les chemins s’usent sous les pas, sans effet sur la vitesse |
| Vallée tirée d’une graine | Une région par partie, décrite dès le départ | **Partiel** | Une seule description, [`valley.ts`](../../src/game/model/valley.ts), lue par le jeu et les shaders. Elle est écrite à la main : aucune graine ne la remplit encore |
| Contrôle des vallées | Écarter une vallée injouable, essayer beaucoup de graines | **À faire** | — |
| Carte qui grandit | Révéler une partie de la région à chaque ère | **À faire** | Une seule vallée de 80 m de côté |

### 1.4 Évolution

| Système | Rôle | État | Dans la maquette |
| ------- | ---- | ---- | ---------------- |
| Arbre des technologies | Ouvrir par le travail | **Partiel** | Pierre polie et Peaux s’ouvrent par le travail. Les autres gestes sont connus au départ |
| Passage d’ère | Palier, durée, ouvrage d’ouverture | **Partiel** | Palier et durée du néolithique suivis à l’écran. Ni ouvrage ni passage |
| Saut de générations | Traverser les siècles | **À faire** | — |
| Moteur de crises | Annonce, pause, deux options | **Partiel** | [`events.ts`](../../src/game/systems/events.ts) accepte plusieurs événements. Un seul existe, le coup de froid |
| Traces des crises | Un choix pèse plus tard | **À faire** | — |
| Bonus d’ère | Neuf achèvements difficiles | **À faire** | — |
| Voie d’énergie | Vapeur, pétrole, plasma ou atome | **À faire** | — |
| Pollution et réparation | Eau, air, forêt, sol | **À faire** | — |
| Protecteur de la nature | Deux rangs sur toute la partie | **À faire** | — |
| Commerce | Marchands, troc, puis monnaie | **À faire** | — |
| Rites et lieux des morts | Cimetière, temple, église | **À faire** | — |
| Programme lunaire | Vol, tir, orbite, colonie | **À faire** | — |

### 1.5 Monde et affichage

| Système | Rôle | État | Dans la maquette |
| ------- | ---- | ---- | ---------------- |
| Caméra de gestion | Vue 3/4, zoom, orbite limitée, déplacement au clavier | **Existe** | [`camera.ts`](../../src/mocup/camera.ts) |
| Sélection et contour | Habitant, bête, bâtiment, poste, gisement | **Existe** | [`selection.ts`](../../src/gameView/selection.ts) |
| Déplacements | Chemins, évitement, gué, rivière gelée | **Existe** | [`navRuntime.ts`](../../src/mocup/navRuntime.ts), calcul hors du fil principal |
| Foule nombreuse | Montrer un échantillon juste | **À faire** | Mesurée jusqu’à 100 habitants, environ 25 images par seconde en 4K. Pas encore d’échantillon |
| Locomotion et outils en main | Marche, course, gestes, prises | **Existe** | [`inhabitantLocomotion.ts`](../../src/mocup/blockout/inhabitantLocomotion.ts), [`inhabitantIk.ts`](../../src/mocup/blockout/inhabitantIk.ts) |
| Météo | Clair, pluie, brouillard, neige | **Existe** | [`weather.ts`](../../src/mocup/weather.ts) |
| Jour, nuit, saisons | Lumière, ciel, feuillage, neige au sol | **Existe** | [`lighting.ts`](../../src/mocup/lighting.ts), [`seasonScene.ts`](../../src/mocup/scene/seasonScene.ts) |
| Sol vivant | Chemins usés, herbe pliée, flaques | **Existe** | [`groundWear.ts`](../../src/mocup/blockout/groundWear.ts) |
| Mesure des performances | Images par seconde, mémoire | **Existe** | [`gpuMemory.ts`](../../src/mocup/gpuMemory.ts) |
| Son | Ambiance, travail, musique | **À faire** | Aucun son, aucun code audio dans le jeu |

---

## 2. Assets communs à toutes les ères

### 2.1 Habitants

| Asset | Sert à | État | Dans la maquette |
| ----- | ------ | ---- | ---------------- |
| Homme et femme adultes | Tous les métiers | **Existe** | `corps-h-adulte.glb`, `corps-f-adulte.glb` |
| Adolescents, enfants | Famille, naissances | **Existe** | Quatre corps. Chacun change avec l’âge |
| Anciens | Vieillesse, mémoire | **Partiel** | `corps-h-ancien.glb`, `corps-f-ancienne.glb`, de l’auteur, refaits le 1er janv. 2027, en jeu et en gros plan. Même pas que les adultes |
| Visages et coiffures variés | Reconnaître la lignée | **À faire** | — |
| Vêtements d’ère | Neuf garde-robes, tenues de métier | **Partiel** | Tenues de peau d’hiver et d’été, toutes de l’auteur. Les enfants en ont une seule. Rien pour les autres ères |
| Marche, course, virage, attente, sommeil | Vie du camp | **Existe** | `anim-banque.glb`, `anim-metiers.glb` |
| Gestes des métiers actuels | Bois, pierre, cueillette, construction, tir | **Existe** | [Catalogue des animations](../gameplay/catalogue-animations.md) |
| Gestes agricoles | Semer, moissonner, moudre, traire | **À faire** | — |
| Gestes d’atelier | Forger, tisser, tourner, imprimer, conduire | **À faire** | — |
| Gestes de vie | Parler, soigner, prier, enterrer, jouer | **À faire** | — |
| Tenue et gestes spatiaux | Équipage, marche lunaire | **À faire** | — |

### 2.2 Outils

| Asset | Sert à | État | Dans la maquette |
| ----- | ------ | ---- | ---------------- |
| Hache de pierre, pic, maillet, panier, jarre, arc, canne à pêche | Métiers du camp | **Existe** | De l’auteur : `r8-o5-hache-pierre.glb`, `r8-o6-pic.glb`, `r8-o7-maillet.glb`, `r8-o8-arc.glb`, `r8-o9-panier.glb`, `r8-o10-jarre-eau.glb`, `r8-o4-canne-peche.glb` |
| Hache polie, grattoir, hameçon, nasse, aiguille d’os | Fin du néolithique | **Partiel** | `r8-o2-hache-polie.glb`, `r8-o3-grattoir.glb` et `r8-o11-aiguille-os.glb`, en main. `r8-s35-nasse.glb` au poste de pêche |
| Faucille, houe, araire, meule à main | Village agricole | **À faire** | — |
| Outils de cuivre, de bronze, de fer | Trois niveaux de métal | **À faire** | — |
| Outils d’atelier et de mesure | Du Moyen Âge à l’époque moderne | **À faire** | — |
| Outils industriels et spatiaux | Deux dernières ères, selon la voie | **À faire** | — |

### 2.3 Animaux

| Asset | Sert à | État | Dans la maquette |
| ----- | ------ | ---- | ---------------- |
| Lièvre, canard et cane, biche, sanglier | Gibier | **Existe** | Cinq GLB animés `animal-*.glb`. `animal-faon.glb` prêt, hors scène |
| Loup, aurochs, cheval sauvage | Domestication, menace | **Partiel** | `animal-loup.glb` et `animal-aurochs.glb` prêts, hors scène |
| Chien | Bonus du néolithique | **Partiel** | `animal-chien.glb` prêt, hors scène |
| Mouton, chèvre, bœuf, porc | Bonus du village | **Partiel** | `animal-vache.glb` et `animal-chevre.glb` prêts, hors scène. `animal-mouton.glb` aussi, mais à toison : il vaut pour l’âge des métaux |
| Cheval attelé et de bât | Bonus des métaux | **Partiel** | `animal-cheval.glb` prêt, hors scène. Cheval de trait : il vaut pour le Moyen Âge |
| Poule, poussins | Bonus du fer | **Partiel** | `animal-poule.glb` prêt, hors scène |
| Chat, rat, souris | Bonus de la cité, greniers | **Partiel** | `animal-chat.glb` prêt, hors scène |
| Poissons | Pêche, rivière vivante | **Existe** | `animal-truite.glb`, huit dans la rivière, cachés sous la glace |

Références 2D reçues : loup, aurochs, chien, mouton, chèvre, vache, cheval de trait, poule, chat, poisson. Toutes ont leur modèle. S’y ajoutent lièvre, canard, biche et sanglier, dont les modèles existent. Voir [references-assets/](references-assets/README.md).

### 2.4 Nature et lieu

| Asset | Sert à | État | Dans la maquette |
| ----- | ------ | ---- | ---------------- |
| Relief, rivière, gué, berges | La vallée de départ | **Existe** | Terrain et eau calculés |
| Source et grotte | Début et fin de la rivière | **Existe** | `r8-l4-source-jardin.glb`, `r8-l5-fin-grotte.glb` |
| Feuillu, sapin, feuillu d’hiver | Forêt aux quatre saisons | **Existe** | `r8-v1-arbre.glb`, `r8-v8-sapin.glb`, `r8-v12-arbre-hiver.glb` |
| Buissons à baies, champignons, carottes | Cueillette | **Existe** | `r8-v9-buisson-baies.glb`, `r8-v2-buisson.glb`, `r8-v10-champignons.glb`, `r8-v11-carotte-sauvage.glb` |
| Nids | Œufs sauvages | **Existe** | `r8-v13-nid.glb`, `r8-v14-nid-vide.glb`, de l’auteur |
| Herbe, fleurs, iris, joncs, nénuphars | Vie de la prairie et des berges | **Existe** | Herbe calculée, `r8-v4-fleurs.glb`, `r8-v5-iris-berge.glb`, `r8-v7-jonc-berge.glb`, `r8-v6-nenuphar.glb` |
| Blocs, rochers, cailloux | Pierre à extraire, décor | **Existe** | `r8-r1-gros-bloc.glb`, `r8-l3-rocher-rive.glb`, `r8-r2-cailloux.glb` |
| Souches, jeunes arbres, forêt morte | Coupe, reboisement, pollution | **Partiel** | Un feuillu grandit sous la forme de `r8-v16-jeune-arbre.glb`. Un sapin grandit par l’échelle. `r8-v15-souche.glb` prêt, hors scène. Pas de forêt morte |
| Potager et cultures : pois, lentille, choux, tomate, avoine, maïs | [Cultures par ère](gdd.md#potager-et-cultures) | **À faire** | — |
| Argile, cuivre, étain, fer, charbon | Gisements des ères | **À faire** | — |
| Pétrole, minerai de l’atome | Deux voies d’énergie | **À faire** | — |
| Terres révélées à chaque ère | Collines, plaine, région | **À faire** | — |
| Surface de la Lune | Colonie, dernier regard | **À faire** | — |

### 2.5 Effets

| Asset | Sert à | État | Dans la maquette |
| ----- | ------ | ---- | ---------------- |
| Feu, fumée, lueur | Foyer | **Existe** | Particules, [`campFire.ts`](../../src/mocup/blockout/campFire.ts) |
| Pluie, neige, éclaboussures, flaques, glace | Météo et rivière | **Existe** | [`weatherPrecip.ts`](../../src/mocup/blockout/weatherPrecip.ts), [`riverIce.ts`](../../src/mocup/blockout/riverIce.ts) |
| Fantôme de chantier | Lire l’avancée | **Existe** | [`campGhost.ts`](../../src/mocup/blockout/campGhost.ts) |
| Incendie, crue | Crises | **À faire** | — |
| Fumées de four, vapeur, suie | Métal et industrie | **À faire** | — |
| Eau souillée, nappe, arcs électriques, lueur de l’atome | Pollution et voies | **À faire** | — |
| Décollage, retombées | Âge spatial | **À faire** | — |

---

## 3. Bâtiments et ouvrages par ère

La première colonne reprend les nœuds de l’[arbre](gdd.md#7-arbre-des-technologies). Un nœud sans bâtiment indique ce qu’il demande.

### 3.1 Néolithique

| Nœud | Asset | État | Dans la maquette |
| ---- | ----- | ---- | ---------------- |
| Feu | Foyer | **Existe** | `r8-f1-foyer.glb` |
| Hutte | Trois modèles d’abri | **Partiel** | Seul `r8-h2-hutte-fond.glb` s’affiche. `r8-h1-hutte-gauche.glb` et `r8-h3-hutte-droite.glb` attendent `VAB` |
| Séchage | Séchoir | **Existe** | `r8-s5-sechoir.glb` |
| Eau portée | Réserve de jarres, puits | **Existe** | `r8-s10-reserves.glb`, `r8-s34-puits-camp.glb` |
| Hache de pierre | Outil, tas de bois et de pierre | **Existe** | `r8-o5-hache-pierre.glb`, `r8-s10-reserves.glb` |
| Chasse à l’arc | Arc et geste de tir | **Existe** | `r8-o8-arc.glb` |
| Cueillette | Panier, réserve de nourriture | **Existe** | `r8-o9-panier.glb`, `r8-s10-reserves.glb` |
| Poterie à la main | Petites jarres | **Existe** | `r8-s10-reserves.glb` |
| Pierre polie | Polissoir, hache polie | **Existe** | `r8-s19-polissoir.glb`, offert par le savoir. `r8-o2-hache-polie.glb`, en main des bûcherons |
| Peaux | Cadre à peaux, atelier de couture, tenues de peau | **Partiel** | `r8-s12-atelier-couture.glb` et cadre plein ou vide, `r8-s11-cadre-peaux.glb` et `r8-s22-cadre-peaux-vide.glb`, de l’auteur, en jeu. Bobine `r8-s36-bobine.glb` à l’atelier. Six `tenue-peau-*.glb` de l’auteur, en jeu ; quatre `tenue-ete-*.glb` pour la fin d’été. Les anciens portent celles des adultes. Tas de peaux de l’auteur, en jeu, dans `r8-s10-reserves.glb`. `r8-s17-tas-peaux.glb` prêt, hors scène |
| Pêche | Poste de berge, canne, nasse, poisson | **Partiel** | Canne de l’auteur `r8-o4-canne-peche.glb`. Truite pêchée dans `r8-s10-reserves.glb`. `r8-s16-poste-peche.glb` en jeu, offert par le savoir. Nasse `r8-s35-nasse.glb` posée dessus. `r8-s18-tas-os.glb` prêt, hors scène |
| Chien | Loup, chien, niche | **À faire** | — |
| Champ et grenier | Champ labouré, grenier sur poteaux | **Partiel** | `r8-s13-grenier.glb`, `r8-s14-sac-graines.glb` et champ labouré en jeu, tiges provisoires. `r8-s15-jarre-graines.glb` prêt, hors scène |

### 3.2 Village agricole

| Nœud | Asset | État | Dans la maquette |
| ---- | ----- | ---- | ---------------- |
| Moisson | Céréales à quatre stades, gerbes, aire de battage | **À faire** | — |
| Meule | Meule à main, sacs de farine | **À faire** | — |
| Grande poterie | Aire de cuisson, grandes jarres | **À faire** | — |
| Tissage | Champ de lin, métier à tisser, étoffes | **À faire** | — |
| Élevage | Enclos, abreuvoir, abri à bêtes | **À faire** | — |
| Métiers | Longue maison, abris d’atelier | **À faire** | — |
| Foyer à cuivre | Foyer creusé, soufflet, minerai | **À faire** | — |

Références 2D reçues pour les céréales mûres : [blé, orge, avoine](references-assets/README.md#plantes). Les autres stades manquent. Chou pommé, tomate et maïs ont aussi leur référence.

S’y ajoutent le premier cimetière, la palissade légère et le canal, trace de la sécheresse.

### 3.3 Âge des métaux

| Nœud | Asset | État | Dans la maquette |
| ---- | ----- | ---- | ---------------- |
| Outils de cuivre | Lingots, râtelier d’outils | **À faire** | — |
| Four | Four d’alliage, tas de charbon de bois | **À faire** | — |
| Bronze | Moules, objets coulés | **À faire** | — |
| Atelier spécialisé | Maison de l’artisan | **À faire** | — |
| Cheval | Écurie, harnais, traîneau, chariot | **À faire** | — |
| Laine | Toisons, tenues de laine | **À faire** | — |
| Bas fourneau | Bas fourneau, scories | **À faire** | — |

S’y ajoutent la mine à ciel ouvert, le tertre des morts et le quartier du métal, trace des fumées.

### 3.4 Âge du fer

| Nœud | Asset | État | Dans la maquette |
| ---- | ----- | ---- | ---------------- |
| Forge | Forge, enclume, stock de fer | **À faire** | — |
| Enceinte | Mur, fossé, porte, digue | **À faire** | — |
| Poule | Poulailler | **À faire** | — |
| Ouvrage civique | Salle commune ou place | **À faire** | — |

S’y ajoutent des maisons de bois plus grandes et la prairie humide, trace de la crue.

### 3.5 Cité antique

| Nœud | Asset | État | Dans la maquette |
| ---- | ----- | ---- | ---------------- |
| Voie | Route de pierre, pont, borne | **À faire** | — |
| Contact | Marchand, convoi, marchandises | **À faire** | — |
| Signes | Tablettes, maison des comptes | **À faire** | — |
| Commerce | Étal, entrepôt de marchand | **À faire** | — |
| Eau amenée | Canal, puits collectif, aqueduc simple | **À faire** | — |
| Chat | Chat au grenier | **À faire** | — |
| Moulin | Moulin à eau, bief, roue animée | **À faire** | — |

S’y ajoutent des maisons de pierre et de tuile, le temple et la maison de soins.

### 3.6 Moyen Âge

| Nœud | Asset | État | Dans la maquette |
| ---- | ----- | ---- | ---------------- |
| Bourg | Maisons à pans de bois, rue, marché | **À faire** | — |
| Outillage de fer courant | Ateliers du charron, du charpentier, du tisserand | **À faire** | — |
| Église | Église, cimetière clos | **À faire** | — |
| Cloche | Fosse de coulée, clocher, cloche | **À faire** | — |
| Imprimerie ou manufacture | Deux bâtiments, presse, longue salle | **À faire** | — |

S’y ajoutent les hameaux, trace de la peste, et les champs en trois soles.

### 3.7 Époque moderne

| Nœud | Asset | État | Dans la maquette |
| ---- | ----- | ---- | ---------------- |
| Second atelier | L’atelier non choisi, déjà compté au Moyen Âge | **À faire** | — |
| Mesure | Atelier d’instruments, horloge | **À faire** | — |
| Registre du ciel | Maison du registre, lunette, instruments | **À faire** | — |
| Charbon | Puits de mine, chevalement, terril | **À faire** | — |
| Vapeur ou rails | Machine à vapeur, voie et wagons | **À faire** | — |

S’y ajoutent les faubourgs, le quartier de pierre et la carrière profonde, traces de l’incendie.

### 3.8 Âge industriel

| Nœud | Asset | État | Dans la maquette |
| ---- | ----- | ---- | ---------------- |
| Seconde force | L’ouvrage non choisi, plus locomotive et gare | **À faire** | — |
| Usine | Usine, cheminée, entrepôts | **À faire** | — |
| Rivière vivante | Bassins de filtre, canal de dérivation | **À faire** | — |
| Voie d’énergie | Quatre ouvrages, voir [section 4](#4-les-quatre-voies) | **À faire** | — |
| Électricité d’usage | Dynamo, lampes, poteaux | **À faire** | — |
| Centrale de réseau | Centrale, une forme par voie | **À faire** | — |

S’y ajoutent des immeubles ouvriers, un hôpital, une école, la terre morte et la friche qui reverdit.

### 3.9 Âge spatial

| Nœud | Asset | État | Dans la maquette |
| ---- | ----- | ---- | ---------------- |
| Vol | Engin volant, hangar | **À faire** | — |
| Pas de tir | Pas de tir, une forme par voie | **À faire** | — |
| Satellite | Satellite, salle de contrôle, antenne | **À faire** | — |
| Le tison | Charbon du premier foyer, foyer restauré | **À faire** | — |
| Colonie lunaire | Modules, serre, rover, vue de la vallée | **À faire** | — |

S’y ajoutent des quartiers modernes et la clairière brûlée, trace du dernier tir.

### 3.10 Ruines

| Nœud | Asset | État | Dans la maquette |
| ---- | ----- | ---- | ---------------- |
| Toutes les ères | Une ruine par ouvrage marquant : foyer, hutte, grenier, foyer à cuivre, mur, voie, temple, moulin, église, cheminée | **À faire** | — |

---

## 4. Les quatre voies

Chaque voie habille les deux dernières ères. Une seule peut être finie d’abord ; les quatre se jouent en blocking.

| Voie | Extraire et produire | Usine et centrale | Lancer | Habillage | État |
| ---- | -------------------- | ----------------- | ------ | --------- | ---- |
| Vapeur | Mine, réservoirs d’eau, fonderie de laiton | Chaudières, grande roue | Canon géant, capsule | Laiton, tuyaux, engrenages | **À faire** |
| Pétrole | Derrick, raffinerie, réservoirs | Moteurs, centrale à fioul | Fusée à carburant liquide | Tôle, routes, camions | **À faire** |
| Plasma | Barrage, bobines | Centrale hydraulique, arcs | Rampe électrique, vaisseau à plasma | Verre, cuivre, pylônes | **À faire** |
| Atome | Mine, usine de minerai | Réacteur, tours de refroidissement | Fusée à moteur nucléaire | Dômes, béton clair | **À faire** |

---

## 5. Ressources à stocker et à afficher

| Ère | Ressources | État | Dans la maquette |
| --- | ---------- | ---- | ---------------- |
| Néolithique, camp | Bois, pierre, eau, viande, fruits, légumes, œufs, séché | **Existe** | Huit stocks, tas pièce par pièce |
| Néolithique, suite | Peaux, os, poisson, graines | **Partiel** | Peaux brutes, peaux grattées et tenues, sur leur tas |
| Village agricole | Grain, farine, pain, lin, étoffe, argile, jarres, lait | **À faire** | — |
| Âge des métaux | Cuivre, étain, bronze, charbon de bois, laine | **À faire** | — |
| Âge du fer | Minerai de fer, fer, outils | **À faire** | — |
| Cité antique | Marchandises, sel, tuiles, monnaie | **À faire** | — |
| Moyen Âge | Planches, cuir, livres copiés, vêtements finis | **À faire** | — |
| Époque moderne | Papier, imprimés, instruments, charbon | **À faire** | — |
| Âge industriel | Acier, machines, énergie, conserves | **À faire** | — |
| Âge spatial | Carburant ou énergie de la voie, modules, lanceurs | **À faire** | — |

---

## 6. Interface

| Asset | Sert à | État | Dans la maquette |
| ----- | ------ | ---- | ---------------- |
| Titre et logo | Identité | **Existe** | [`public/brand/`](../../public/brand/) |
| Barre du haut | Temps, saison, stocks, température | **Existe** | [`gameHud.ts`](../../src/hud/gameHud.ts) |
| Barre de construction | Logement, ateliers, stockage | **Existe** | [`buildBar.ts`](../../src/hud/buildBar.ts) |
| Panneau des métiers | Affecter par nombre | **Existe** | [`jobsPanel.ts`](../../src/hud/jobsPanel.ts) |
| Fiches et infobulles | Lire une cible, agir | **Existe** | [`inspectHud.ts`](../../src/hud/inspectHud.ts), [`tooltip.ts`](../../src/hud/tooltip.ts) |
| Icônes de métier | Lire le travail dans la vallée | **Existe** | Icônes Lucide, [`icons.ts`](../../src/hud/icons.ts) |
| Journal et statistiques | Relire la partie | **Existe** | [`journalPanel.ts`](../../src/hud/journalPanel.ts), [`statsPanel.ts`](../../src/hud/statsPanel.ts) |
| Écran de chargement | Ouvrir sans à-coup | **Existe** | [`loadingScreen.ts`](../../src/hud/loadingScreen.ts) |
| Fenêtre de crise | Deux options, coût annoncé, trace montrée | **Partiel** | Deux boutons et un texte. Ni coût détaillé ni trace |
| Graine de la vallée | Choisir, lire, partager | **À faire** | — |
| Menu, parties sauvegardées | Reprendre, recommencer | **À faire** | Seulement « Rejouer » |
| Vue de l’arbre | Voir ce qui s’ouvre et pourquoi | **À faire** | — |
| Écran de passage d’ère | Palier, durée, ouvrage | **À faire** | — |
| Récit entre deux ères | Rappeler les choix | **À faire** | — |
| Fiche de famille, fiche de quartier | Grande population | **À faire** | — |
| Arbre de la lignée | Suivre les descendants | **À faire** | — |
| Commerce | Troc, achat de bêtes | **À faire** | — |
| Choix de la voie d’énergie | Prévenir avant d’engager | **À faire** | — |
| Bonus et achievements | Suivre sans écran séparé | **À faire** | — |
| Habillage par ère | Interface qui vieillit | **À faire** | — |
| Écran de fin | Dernier regard depuis la Lune, autre fin du tison | **À faire** | Seul l’écran d’échec existe |

---

## 7. Son

| Asset | Sert à | État | Dans la maquette |
| ----- | ------ | ---- | ---------------- |
| Ambiances | Vent, eau, pluie, nuit, saisons | **À faire** | — |
| Feu | Le foyer, son du jeu | **À faire** | — |
| Travail | Hache, pierre, meule, forge, machines | **À faire** | — |
| Bêtes et habitants | Vie du lieu, voix sans paroles | **À faire** | — |
| Cloche | Alerte entendue à toutes les ères | **À faire** | — |
| Alertes et interface | Crise, mort, naissance, chantier fini | **À faire** | — |
| Musique | Rare, liée aux ères et aux crises | **À faire** | — |
| Quatre voies, décollage, silence lunaire | Fin de partie | **À faire** | — |

---

## 8. Par où commencer à l’étape 4

**Proposition.** Une tranche complète et courte, en volumes gris, avant d’élargir :

1. Sauvegarde, années qui continuent après le printemps, naissances et âges.
2. Arbre et passage d’ère, joués une première fois du néolithique au village.
3. Accueil, peaux, pêche, champ et grenier.
4. « Le feu qui baisse », pour éprouver le modèle de crise à deux options.
5. Saut de générations, avec une première ruine et un premier récit.

La vallée actuelle suffit pour cette tranche. Dès ce moment, rivière, gué, gisements et camp passent par une seule description du terrain, lue aussi par les shaders. Le générateur vient ensuite et remplit la même description.

Un essai séparé, à faire tôt : 40, puis 300 habitants à l’écran. Il dit si le passage à la famille et au quartier tient dans le navigateur.
