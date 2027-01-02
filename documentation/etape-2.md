# Étape 2 — Spécification

**Statut :** validée. Saison jouable. Envie de relancer après la partie 3194493506. Rapport : [gameplay/rapport-saison-3194493506.md](gameplay/rapport-saison-3194493506.md)  
**Cadrage :** [cadrage.md](cadrage.md)  
**Roadmap :** [roadmap.md](roadmap.md)  
**Sprint :** [gameplay/sprint-maquette-gameplay.md](gameplay/sprint-maquette-gameplay.md)  
**Sélection :** [gameplay/selection.md](gameplay/selection.md), sprint [gameplay/sprint-selection.md](gameplay/sprint-selection.md)  
**Modèle de données :** [gameplay/modele-donnees.md](gameplay/modele-donnees.md), sprint [gameplay/sprint-modele-donnees.md](gameplay/sprint-modele-donnees.md)  
**Placement et gisements :** [gameplay/placement-gisements.md](gameplay/placement-gisements.md), sprint [gameplay/sprint-placement-gisements.md](gameplay/sprint-placement-gisements.md)  
**Performance boucle :** [gameplay/performance-boucle.md](gameplay/performance-boucle.md), sprint [gameplay/sprint-performance-boucle.md](gameplay/sprint-performance-boucle.md)  
**Orientation des chantiers :** [gameplay/orientation-chantier.md](gameplay/orientation-chantier.md), sprint [gameplay/sprint-orientation-chantier.md](gameplay/sprint-orientation-chantier.md)  
**Usure des chemins :** [gameplay/usure-chemins.md](gameplay/usure-chemins.md), sprint [gameplay/sprint-usure-chemins.md](gameplay/sprint-usure-chemins.md)  
**Icônes d’activité :** [gameplay/icones-activite.md](gameplay/icones-activite.md), sprint [gameplay/sprint-icones-activite.md](gameplay/sprint-icones-activite.md)  
**Banque d’animation :** [gameplay/banque-animation.md](gameplay/banque-animation.md), sprint [gameplay/sprint-banque-animation.md](gameplay/sprint-banque-animation.md)  
**Camp organique :** [gameplay/camp-organique.md](gameplay/camp-organique.md)  
**Variété d’abris :** [gameplay/variete-abris.md](gameplay/variete-abris.md), sprint [gameplay/sprint-variete-abris.md](gameplay/sprint-variete-abris.md)  
**Finition :** [gameplay/finition-etape-2.md](gameplay/finition-etape-2.md)  
**Dossier :** [gameplay/](gameplay/README.md)

La maquette DA de l’étape 1 est validée. Cette spécification dit quelles règles de jeu la maquette gameplay doit faire sentir. Les chiffres retenus vivent dans `src/game/balance.ts`. La faim redescend de 40 par jour quand la ration est couverte. Le froid redescend de 30. La chasse d’hiver tire entre 0 et 4.

![Maquette w3dts : zoom camp](mocup/ingame/03-camp-jour.jpg)

La partie se joue dans cette vallée. Captures, refaites en janv. 2027 : [mocup/ingame/](mocup/ingame/README.md).

## Objectif

Spécifier les fonctions de base et la boucle, puis en faire une maquette jouable.

Le joueur affecte, produit, construit, et tient le camp de la fin de l’été jusqu’au premier jour du printemps. Une partie dure environ 20 à 30 minutes. La boucle doit donner envie d’en lancer une autre.

La simulation est en TypeScript, déterministe, testée. Aucun fichier de `src/game/` n’importe un paquet `@naanouff/w3dts-*`. L’affichage 3D reste dans w3dts, via un adaptateur.

## Décisions déjà prises

- La maquette se joue dans la vallée w3dts existante, avec un HUD en DOM. Les graphismes provisoires sont acceptés.
- Une partie va de la fin de l’été au premier jour du printemps.
- La sauvegarde, les liens familiaux et le territoire organisé restent des idées. Elles n’entrent pas dans cette maquette.
- Le froid suit une température en degrés. Hutte, feu et vêtements sont des bonus sur cette même échelle.
- En fin d’été, le feu ne réchauffe que la nuit, hors hutte. Au-delà de 37 °C ressentis, le corps souffre.

## Temps et pause

- Un jour de jeu dure 60 secondes à vitesse x1. Vitesses : pause, x1, x2, x4. Raccourcis : Espace, 1, 2, 3.
- Calendrier : 5 jours de fin d’été, 10 jours d’automne, 10 jours d’hiver. La partie se gagne au jour 26, le premier jour du printemps.
- Le travail se fait de 7 h à 19 h. La nuit, un habitant logé rentre dans sa hutte ; s’il n’a pas de place, il revient au feu.
- L’horloge du ciel suit l’horloge de jeu. La météo suit la saison : neige en hiver, pluie en automne, avec des éclaircies. Une saison glisse vers la suivante ([gameplay/saisons-vegetation.md](gameplay/saisons-vegetation.md)).
- Une partie s’ouvre en pause, une fois la vallée chargée.
- Le jeu se met en pause tout seul à l’annonce d’un événement et à un décès.
- La pause fige l’horloge, les habitants et la pluie ou la neige.

## Population

Une femme et un homme, Awa et Tor. Le détail du départ est dans [gameplay/depart-couple.md](gameplay/depart-couple.md).

- Attributs : nom, classe d’âge, santé, faim, soif, froid. Chaque jauge va de 0 à 100.
- Rendement au travail : adulte 1, adolescent 0,75. Les enfants ne travaillent pas.
- Croissance au bilan de printemps : une naissance si la colonie a au moins 2 adultes vivants, au moins 15 rations en stock, et une place libre dans les huttes. C’est la promesse « plus de monde ».

## Besoins

**Faim.** Chaque jour, un adulte ou un adolescent mange 1 ration, un enfant 0,6. La faim monte de 25 par jour, au fil des heures, même quand le stock tient. Le repas de fin de journée la fait redescendre de 40, en proportion de la part mangée. Sans ration, elle reste haute. Au-delà de 50, le rendement est divisé par deux. À 100, la santé perd 20 par jour.

**Soif.** Un adulte boit 1 eau par jour, un enfant 0,6. Sans eau, la soif monte de 35 par jour. Au-delà de 50, le rendement est divisé par deux. À 100, la santé perd 25 par jour.

**Froid.** Le feu, une fois construit, brûle du bois chaque jour : 1 en été, 2 en automne, 4 en hiver. La température extérieure suit la saison, l’heure et le coup de froid. La température ressentie ajoute les bonus de chaleur. Dans une hutte, il fait 10 °C de plus que dehors, la nuit, pour qui a une place. Le feu de camp, s’il est allumé, réchauffe de 20 °C à 0 m jusqu’à 4 °C à 20 m, puis plus rien au-delà. En fin d’été, le feu ne réchauffe que la nuit, et seulement hors hutte : un jour de travail au feu dépasserait 37 °C. Les vêtements ajoutent un bonus selon la matière et la façon ; au départ, chacun est en slip, bonus 0. Sous 14 °C ressentis, le froid monte selon l’écart. Au-dessus, le froid redescend. Au-delà de 50, la santé perd 10 par jour. Au-delà de 37 °C ressentis, la santé perd 2 points par degré et par jour.

La faim redescend au repas si la ration est couverte. On se réchauffe dès que la température ressentie atteint 14 °C.

**Santé.** Chaque habitant part à 100. Pendant la journée, la faim, le froid et la chaleur au-delà de 37 °C usent la santé. En fin de journée, une faim à 100 retire 20, un froid au-delà de 50 retire 10. Si la faim et le froid sont sous 30, la santé remonte de 5. La santé ne change pas encore le travail. La remontée de nuit ignore encore la chaleur. Quand la faim est à 100 ou le froid au-delà de 50, l’usure de journée s’arrête et seules les pertes de fin de journée restent.

Un habitant meurt quand sa santé tombe à 0.

- **Échec :** moins de 2 survivants. La lignée s’arrête.
- **Victoire :** atteindre le printemps, puis voir l’écran de bilan.

## Stocks et production

Huit stocks : viande, fruits, légumes, œufs, séché, eau, bois, pierre.

Chaque aliment nourrit et se gâte à sa façon. On mange d’abord ce qui se gâte le plus vite. Le détail est dans [gameplay/chasse-aliments-statistiques.md](gameplay/chasse-aliments-statistiques.md).

L’affectation se fait par nombre de personnes par poste, et non personne par personne. Les inactifs restent au camp.

Postes, en unités par travailleur et par jour de rendement 1 :

| Poste | Rendement |
| ----- | --------- |
| Cueillette | prélève les gisements de flore, dans la limite du stockage |
| Chasse | suit une bête puis tire : lièvre 1 viande, canard 1, biche 4, sanglier 6 |
| Bois | prélève les arbres, dans la limite du stockage |
| Pierre | prélève rochers et affleurements, dans la limite du stockage |
| Eau | 6 à la rivière, 15 avec un puits |
| Séchoir | sèche 4 rations de viande, fruits ou légumes, sans en perdre |
| Construction | 1 point de chantier |

## Construction

Le joueur pose feu, hutte, puits et séchoir au sol, avec rotation. L’entrepôt existe mais reste verrouillé. Pas d’emplacement pré-posé. Plusieurs chantiers peuvent être ouverts.

- **Feu de camp :** coûte 6 bois, 4 pierre et 1 point. Un seul. En toute logique, le premier chantier.
- **Hutte :** 3 places. Coûte 15 bois et 4 points de chantier.
- **Puits :** coûte 8 bois, 12 pierre et 4 points. Ajoute 30 de réserve d’eau.
- **Séchoir :** coûte 10 bois et 3 points. Il débloque le poste de séchage. C’est la tension d’automne.
- **Entrepôt (verrouillé) :** coûte 18 bois, 8 pierre et 5 points. Capacité 120, perte du frais ralentie.

Un chantier réserve son coût au lancement, puis avance avec les points des bâtisseurs pendant les heures de travail. Le détail est dans [gameplay/placement-gisements.md](gameplay/placement-gisements.md).

Départ de partie : 20 légumes, 25 bois, 4 pierre, 8 eau, aucun bâtiment.

Le bois, la flore sauvage et la pierre se récoltent sur des gisements visibles. Le gibier vit dans la vallée.

## Un événement : le coup de froid

Il tombe une seule fois, entre les jours 18 et 23. Le jour est tiré avec une graine. Il est annoncé un jour avant.

Il dure 3 jours : le bois du feu est multiplié par 2, la chasse est impossible, la neige et le brouillard couvrent la vallée.

À l’annonce, le joueur choisit :

- **Rationner :** la consommation passe à 0,6, la faim monte de 10 par jour pendant l’événement ;
- **Tenir :** rien ne change.

## HUD

Le HUD est en DOM, habillé avec Tailwind, icônes Lucide. Les icônes portent l’interface ; le texte reste sur les nombres, les noms, et les choix d’événement.

- Barre du haut : saison, jour, heure, température extérieure, vitesse, le garde-manger, chaque aliment, puis eau, bois et pierre en `actuel / capacité`.
- Barre du bas : les postes, avec des boutons plus et moins, le nombre de personnes affectées, et le gain du jour estimé.
- Panneau des habitants : nom, faim, soif, froid, santé, température ressentie, poste actuel. L’âge reste dans l’infobulle.
- Menu de construction, dans la barre du bas : feu, hutte, séchoir et puits, avec le coût et les points. Un clic ouvre le fantôme ; `R` tourne de 45°.
- Fenêtre d’événement. Écran de bilan : survivants, stocks, naissance, cause des morts. Boutons Rejouer et Voir le journal.
- Statistiques, journal et réglages s’ouvrent à droite depuis la barre du haut, un seul à la fois. Détail : [gameplay/journal-partie.md](gameplay/journal-partie.md) et [gameplay/chasse-aliments-statistiques.md](gameplay/chasse-aliments-statistiques.md).

Le HUD lit l’état et envoie des commandes : affecter, construire, choisir, régler la vitesse. Il ne calcule aucune règle.

Un clic dans la vallée sélectionne un habitant, un animal, un bâtiment, un poste ou un gisement. La cible porte un contour d’un pixel d’écran, le survol la met en avant, et la fiche montre l’état avec les actions déjà là : affecter au poste, cibler un gisement en priorité. L’affectation reste par nombre. Le détail est dans [gameplay/selection.md](gameplay/selection.md).

## Ce que la vallée montre

- Le jour, un habitant affecté marche vers son gisement, son chantier, son poste ou la bête qu’il chasse. L’icône Lucide du poste, teintée, dit le poste : cueillette, chasse, bois, pierre, séchoir, construction. Le survol ou la sélection ouvre une mini-fiche : nom et action en cours.
- La nuit, un habitant logé marche vers la porte de sa hutte, disparaît en arrivant, et ressort de cette porte le matin. Sans place, il dort à même le sol, près du feu.
- Les réserves se lisent pièce par pièce : bûches, blocs, jarres et paniers ([gameplay/finition-etape-2.md](gameplay/finition-etape-2.md)).
- Un chantier montre le fantôme du bâtiment, à taille réelle. Un masque monte du bas vers le haut avec l’avancement, puis le GLB `r8` reste une fois le bâtiment fini.
- La marche, les virages, les déblocages et l’animation des habitants suivent la vitesse de l’horloge, pour que la nuit reste assez longue à x4 pour rentrer dans les huttes.
- Un habitant mort disparaît de la scène.
- Un clic sélectionne un habitant visible, un animal, un bâtiment, un poste ou un gisement. La nuit, un habitant caché dans sa hutte se sélectionne par la hutte. Un poste se sélectionne depuis la fiche d’un habitant.
- Les gisements se vident, disparaissent ou restent nus selon leur contrat. Les arbres poussent, meurent et tombent. Les feuillus perdent leurs feuilles en automne et passent à `r8-v12-arbre-hiver.glb`, puis se couvrent de neige.

## Critères de validation

La maquette est bonne si :

- une saison se joue, de la fin de l’été au premier jour du printemps ;
- on voit le groupe travailler, manger, avoir froid, et parfois perdre quelqu’un ;
- le coup de froid oblige un choix lisible ;
- une hutte ou un séchoir construit se voit dans le camp ;
- le bilan de printemps peut montrer une naissance ;
- un clic dans la vallée ouvre la fiche d’un habitant, d’un bâtiment, d’un poste ou d’un gisement, et permet l’action du camp ;
- la boucle donne envie d’en lancer une autre.

## Placement libre et gisements

Le sprint `PLG` est livré. Le détail est dans [gameplay/placement-gisements.md](gameplay/placement-gisements.md) et [gameplay/sprint-placement-gisements.md](gameplay/sprint-placement-gisements.md). L’orientation via un helper 3D sur la carte et l’annulation de construction sont livrées dans [gameplay/orientation-chantier.md](gameplay/orientation-chantier.md) (sprint [gameplay/sprint-orientation-chantier.md](gameplay/sprint-orientation-chantier.md), `OCH`). L’usure des chemins par les habitants est livrée dans [gameplay/usure-chemins.md](gameplay/usure-chemins.md) (sprint [gameplay/sprint-usure-chemins.md](gameplay/sprint-usure-chemins.md), `TCH`). Les icônes d’activité au-dessus des habitants sont livrées dans [gameplay/icones-activite.md](gameplay/icones-activite.md) (sprint [gameplay/sprint-icones-activite.md](gameplay/sprint-icones-activite.md), `ICA`). La banque d’animation, la locomotion à états et l’IK des mains sont livrées dans [gameplay/banque-animation.md](gameplay/banque-animation.md) (sprint [gameplay/sprint-banque-animation.md](gameplay/sprint-banque-animation.md), `BAN`).

Le camp organique est spécifié dans [gameplay/camp-organique.md](gameplay/camp-organique.md). La variété d’abris `VAB` est spécifiée, code en attente : [gameplay/variete-abris.md](gameplay/variete-abris.md), sprint [gameplay/sprint-variete-abris.md](gameplay/sprint-variete-abris.md). Tant que `VAB` n’est pas livré, toute hutte posée charge encore `r8-h2`.

La zone de déboisement dessinée attend une idée plus tard. Les champs, le reboisement, et les palissades restent des horizons, sous la DA actuelle.

`MGP-6` est validé. Rapport : [gameplay/rapport-saison-3194493506.md](gameplay/rapport-saison-3194493506.md). Une passe de look ne remplace pas une décision de jeu.

Tout arbre, buisson et rocher de la vallée se récolte, un gué mène à l’autre rive, et la rivière gèle en hiver : [gameplay/outils-glace-ressources.md](gameplay/outils-glace-ressources.md).

## Hors spécification

Sauvegarde, liens familiaux, zone de déboisement dessinée, ères, lore, assets finaux, équilibrage fin. Spike d’enveloppe gproc, champs, reboisement et palissades : horizons de [gameplay/camp-organique.md](gameplay/camp-organique.md). Zone d’habitat peinte, morphing, kit de pièces, monuments : hors tranche. Le blocking gris des systèmes reste l’étape 4. Les assets finaux restent l’étape 5. Les USDZ de cette passe (entrepôt, flore, arbre d’hiver) servent la maquette jouable, pas le livrable d’étape 5.

La santé n’a pas encore sa gestion complète. Restent des propositions, sans règle figée :

- le travail excessif peut user la santé ;
- une nourriture avariée peut user la santé ;
- une nourriture trop peu diversifiée peut user la santé ;
- l’environnement, au-delà du froid et de la chaleur déjà posés, peut user la santé ;
- les maladies, y compris celles qui déplacent la température corporelle, restent l’étape 4.
