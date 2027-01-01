# Gameplay — Tison

Dossier de l’étape 2. La maquette se joue dans la vallée w3dts de l’étape 1.

Cadrage : [../cadrage.md](../cadrage.md). Roadmap : [../roadmap.md](../roadmap.md). Spécification : [../etape-2.md](../etape-2.md). État courant : [../README.md](../README.md).

## Étape 2 — maquette gameplay

La maquette jouable s’ouvre avec `pnpm dev`. `MGP-6` est validé : une saison se joue, et l’auteur a envie de relancer. Rapport : [rapport-saison-3194493506.md](rapport-saison-3194493506.md). La suite est l’étape 4 : [../etape-4.md](../etape-4.md). GDD : [../gdd/gdd.md](../gdd/gdd.md).

Une partie s’ouvre en fin d’été. Depuis l’étape 4, elle continue après le printemps, à raison de 24 jours par an. Le joueur affecte, produit, construit, et tient le camp. La simulation reste hors w3dts. L’affichage 3D reste dans la vallée. Le HUD montre la température dehors et la température ressentie. Tailwind et Lucide allègent l’interface : les icônes portent les commandes, les nombres restent lisibles. Dans la vallée, un habitant logé dort dans sa hutte, l’icône Lucide du poste dit le travail, le survol ou la sélection ouvre une mini-fiche, et un chantier se lit comme un fantôme à taille réelle, masqué du bas vers le haut.

## Plans et sprints

- Spécification gameplay : [../etape-2.md](../etape-2.md).
- Sprint de la maquette : [sprint-maquette-gameplay.md](sprint-maquette-gameplay.md).
- Plan d’architecture des systèmes : [architecture-systemes.md](architecture-systemes.md).
- Sprint d’architecture des systèmes : [sprint-architecture-systemes.md](sprint-architecture-systemes.md) (`MAS` livré).
- Sélection dans la vallée : [selection.md](selection.md). Sprint : [sprint-selection.md](sprint-selection.md) (`SEL` livré, contour d’un pixel d’écran et survol).
- Modèle de données par contrats et instances : [modele-donnees.md](modele-donnees.md). Sprint : [sprint-modele-donnees.md](sprint-modele-donnees.md) (`MOD` livré).
- Placement libre, gisements et entrepôt primitif : [placement-gisements.md](placement-gisements.md). Sprint : [sprint-placement-gisements.md](sprint-placement-gisements.md) (`PLG` livré).
- Performance de la boucle jouable après `PLG` : [performance-boucle.md](performance-boucle.md). Sprint : [sprint-performance-boucle.md](sprint-performance-boucle.md) (`PFB` livré).
- Orientation sur la carte et annulation des chantiers : [orientation-chantier.md](orientation-chantier.md). Sprint : [sprint-orientation-chantier.md](sprint-orientation-chantier.md) (`OCH` livré).
- Usure des chemins par les habitants : [usure-chemins.md](usure-chemins.md). Sprint : [sprint-usure-chemins.md](sprint-usure-chemins.md) (`TCH` livré).
- Icônes d’activité au-dessus des habitants : [icones-activite.md](icones-activite.md). Sprint : [sprint-icones-activite.md](sprint-icones-activite.md) (`ICA` livré).
- Banque d’animation et locomotion des habitants : [banque-animation.md](banque-animation.md). Sprint : [sprint-banque-animation.md](sprint-banque-animation.md) (`BAN` livré). Catalogue des clips : [catalogue-animations.md](catalogue-animations.md).
- Camp organique : [camp-organique.md](camp-organique.md) (spécifié). Tranche retenue, pipeline GLB `r8` → graphe gproc, horizons procéduraux sous DA.
- Variété d’abris : [variete-abris.md](variete-abris.md). Sprint : [sprint-variete-abris.md](sprint-variete-abris.md) (`VAB` spécifié, code en attente).
- Départ à deux, feu, puits, eau et trajets : [depart-couple.md](depart-couple.md) (livré, à relire en jeu).
- Journal de partie, survie de l’hiver et réglages : [journal-partie.md](journal-partie.md) (livré, à relire en jeu).
- Locomotion, sommeil sur le dos, pluie et neige : [locomotion-sommeil-precipitations.md](locomotion-sommeil-precipitations.md) (livré, à relire en jeu).
- Saisons, neige, croissance et mort des plantes : [saisons-vegetation.md](saisons-vegetation.md) (livré, à relire en jeu).
- Animaux, éclaboussures, flaques et rivière : [animaux-pluie-riviere.md](animaux-pluie-riviere.md) (livré, à relire en jeu).
- Finition de l’étape 2, animaux, réserves et départ : [finition-etape-2.md](finition-etape-2.md) (livré, à relire en jeu).
- Barre de construction et métiers : [barre-construction-metiers.md](barre-construction-metiers.md) (livré, à relire en jeu).
- Outils, gestes, glace et vraies ressources : [outils-glace-ressources.md](outils-glace-ressources.md) (livré, à relire en jeu).
- Gibier, aliments, statistiques et ciel : [chasse-aliments-statistiques.md](chasse-aliments-statistiques.md) (livré, à relire en jeu).
- Rapport de saison 3194493506 : [rapport-saison-3194493506.md](rapport-saison-3194493506.md).

## Plus tard

- Étape 3 : GDD, maintenant que la boucle tient.
- Sauvegarde, liens familiaux, zone de déboisement dessinée : idées consignées, hors de cette passe.
- Santé complète : travail excessif, nourriture avariée ou trop peu diversifiée, environnement, maladies. Consigné, hors règle figée de cette maquette.
- Spike d’enveloppe gproc, champs, reboisement, palissades : [camp-organique.md](camp-organique.md). Hors `VAB`, sous la DA actuelle, instancing GPU conservé.
- Particules et impacts, dans le jeu et dans l’intro : [particules-impacts.md](particules-impacts.md). Recensement consigné, chantier pas encore ouvert.
- Zone d’habitat peinte, morphing de huttes, kit de pièces, monuments : hors tranche, consignés dans [../idees.md](../idees.md).

## Rendu

Tout affichage 3D passe par w3dts. Pas d’autre runtime 3D.
