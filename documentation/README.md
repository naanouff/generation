# Documentation — Tison

![Logo Tison](../public/brand/tison-logo.svg)

Index de la documentation du projet. À voir d’abord : [l’introduction du jeu, sur YouTube](https://www.youtube.com/watch?v=HPQYHcGASlA).

![Le village, en été de l’an 2](mocup/ingame/01-gestion-jour.jpg)

Capture du jeu. Catalogue : [mocup/ingame/](mocup/ingame/README.md). Cible peinte : [mocup/illustrations/](mocup/illustrations/README.md).

## Projet

- [Identité](identite.md) — titre Tison, logo 04, usages.
- [Cadrage](cadrage.md) — identité, cap personnel, piliers, boucle, ères, inspirations, direction artistique, contrainte w3dts.
- [GDD](gdd/README.md) — game design document du jeu entier, lore compris.
- [Roadmap](roadmap.md) — les six étapes, livrables, critères de passage, état actuel.
- [Contribuer](../CONTRIBUTING.md) — gitflow, TDD, YAGNI, SOLID, DRY, KISS.

## Étape 1

- [Étape 1](etape-1.md) — spécification de la maquette DA.
- [Maquettes](mocup/README.md) — dossier des maquettes, d’abord la DA néolithique.
- [Captures ingame](mocup/ingame/README.md) — le jeu en seize vues : jour, nuit, camp, rivière, météo, saisons, interface.
- [Détails de sol](mocup/details-sol.md) — chemins, berges, terre du village, variation d’herbe, champ d’herbe en relief.
- [Herbe performance](mocup/herbe-perf.md) — champ dense, coût de frame.
- [Atelier UI](mocup/atelier-ui.md) — panneau masquable de relecture.
- [Navmesh habitants](mocup/navmesh-habitants.md) — déplacement aléatoire des habitants.
- [Flaques de pluie](mocup/flaques-pluie.md) — flaques d’eau PBR sur la terre nue.
- [Optimisation](mocup/optimisation.md) — étape 1.5 : textures, VRAM, chargement, coût par image.

## Étape 2

- [Étape 2](etape-2.md) — spécification gameplay : population, besoins, stocks, construction, temps, pause, un événement.
- [Gameplay](gameplay/README.md) — dossier de la maquette jouable.
- [Sprint maquette gameplay](gameplay/sprint-maquette-gameplay.md) — tickets `MGP`.
- [Architecture des systèmes](gameplay/architecture-systemes.md) — ségrégation et interopérabilité de toute la pile.
- [Sprint architecture systèmes](gameplay/sprint-architecture-systemes.md) — tickets `MAS`.
- [Sélection dans la vallée](gameplay/selection.md) — clic sur un habitant, un bâtiment, un poste ou un gisement.
- [Sprint sélection](gameplay/sprint-selection.md) — tickets `SEL`.
- [Modèle de données](gameplay/modele-donnees.md) — contrats (`Housing`, `HeatSource`, `Workshop`, `Storage`) et instances pures dans `Colony`.
- [Sprint modèle de données](gameplay/sprint-modele-donnees.md) — tickets `MOD`.
- [Placement libre, gisements et entrepôt](gameplay/placement-gisements.md) — chantiers au sol, gisements quantitatifs, pierre, entrepôt primitif.
- [Sprint placement et gisements](gameplay/sprint-placement-gisements.md) — tickets `PLG`.
- [Performance de la boucle jouable](gameplay/performance-boucle.md) — analyse et correctif des chutes de FPS et freezes post-`PLG`.
- [Sprint performance boucle](gameplay/sprint-performance-boucle.md) — tickets `PFB`.
- [Orientation sur la carte et annulation des chantiers](gameplay/orientation-chantier.md) — helper 3D d’orientation, validation et annulation sur la carte et dans le HUD.
- [Sprint orientation des chantiers](gameplay/sprint-orientation-chantier.md) — tickets `OCH`.
- [Usure des chemins par les habitants](gameplay/usure-chemins.md) — terre live sous les trajets, recul si plus personne ne passe.
- [Sprint usure des chemins](gameplay/sprint-usure-chemins.md) — tickets `TCH`.
- [Icônes d’activité au-dessus des habitants](gameplay/icones-activite.md) — icône Lucide du poste, mini-fiche au survol ou à la sélection.
- [Sprint icônes d’activité](gameplay/sprint-icones-activite.md) — tickets `ICA`.
- [Banque d’animation et locomotion](gameplay/banque-animation.md) — clips Meshy retargetés, machine Wait / Turn / Locomote / Work, blend, fondus, IK des mains.
- [Catalogue des animations](gameplay/catalogue-animations.md) — clips joués et clips hors banque, rangés par catégorie.
- [Sprint banque d’animation](gameplay/sprint-banque-animation.md) — tickets `BAN`.
- [Camp organique](gameplay/camp-organique.md) — tranche Foundation retenue, enveloppe GLB `r8` vers graphes gproc, horizons procéduraux sous DA.
- [Variété d’abris](gameplay/variete-abris.md) — trois silhouettes `r8` pour les huttes posées, fantôme aligné.
- [Sprint variété d’abris](gameplay/sprint-variete-abris.md) — tickets `VAB`.
- [Départ à deux, feu, puits et eau](gameplay/depart-couple.md) — nouveau départ, besoin en eau, trajets, modularité.
- [Journal de partie, survie de l’hiver et réglages](gameplay/journal-partie.md) — cause des morts, journal exportable, interface en une grille.
- [Gibier, aliments, statistiques et ciel](gameplay/chasse-aliments-statistiques.md) — vraie chasse, apport par aliment, panneau de statistiques.
- [Locomotion, sommeil sur le dos, pluie et neige](gameplay/locomotion-sommeil-precipitations.md) — états, foulée commune, chute continue.
- [Saisons et végétation](gameplay/saisons-vegetation.md) — passage d’une saison à l’autre, neige, croissance et mort des plantes.
- [Animaux, pluie et rivière](gameplay/animaux-pluie-riviere.md) — bêtes animées, éclaboussures, flaques, rivière en courbe.
- [Outils, gestes, glace et vraies ressources](gameplay/outils-glace-ressources.md) — un geste par métier, gué, rivière gelée.
- [Particules et impacts](gameplay/particules-impacts.md) — moments du jeu et de l’intro qui demandent des particules ; réflexion, chantier pas encore ouvert.
- [Rapport de saison 3194493506](gameplay/rapport-saison-3194493506.md) — partie gagnée, départ à deux, printemps atteint.

## Étape 3

- [Étape 3](etape-3.md) — spécification du GDD : jeu entier, lore compris.
- [GDD](gdd/gdd.md) — vision, départ, ères, arbre, événements, sources.
- [Scénario](gdd/scenario.md) — un chapitre par ère ; le néolithique est écrit.
- [Storyboard](gdd/storyboard.md) — plans des séquences et prompts des croquis ; l’intro d’abord.
- [Inventaire de l’intro](gdd/assets-intro.md) — modèles, effets, gestes et sons des dix plans : ce qui est fait, ce qui reste.

## Étape 4

- [Étape 4](etape-4.md) — spécification du blocking : néolithique complet et premier saut, en cinq lots.
- [Dossier blocking](blocking/README.md) — lots et sprints.
- [Analyse du moteur w3dts et du jeu](analyse-moteur-jeu.md) — bugs, coût par image, chargement et architecture, le 1ᵉʳ janv. 2027.
- [Sprint corrections](sprint-corrections.md) — tickets `COR`, proposé.

## Outils

- [Studio de cut scenes](studio.md) — outil local, hors du jeu publié, pour monter les séquences en temps réel, avec le son, et les exporter en film 4K ou en photo ; `pnpm studio`.
- [Studio d’avatar](avatar.md) — outil local pour composer les personnages importants et tester leurs émotions ; `pnpm avatar`. Tickets `AVA`.
- [À faire : Awa et Tor en gros plan](gdd/todo-awa-tor-gros-plan.md) — la liste des modèles et des étapes, livrée.
- [À faire : coiffures et barbes](gdd/todo-coiffures-barbes.md) — huit modèles pour varier les têtes des adultes, avec leurs prompts et leurs triangles.
- [Bases détaillées et pièces d’avatar](gdd/bases-gros-plan.md) — deux résolutions par personnage, coupes, barbes, visages et cicatrices à combiner : budgets, prompts et réglages 3D.
- [Faire parler les personnages](lipsync.md) — le lipsync : langue inventée, bouche, voix de synthèse et sous-titres, livrés pour l’intro ; tickets `PAR`.
- [Le son](son.md) — banques analysées, manques, thème, intro sonorisée plan par plan, lots `SON`.
- [La chanson d’Awa et de Tor](gdd/chanson.md) — texte à deux voix pour l’écran titre, dans leur langue, et les voix qui le chantent.
- [La voix de synthèse](voix.md) — Piper dans le studio d’avatar : installation, licences, limites.
- [Essai de voix](essai-voix.md) — feuille d’enregistrement des syllabes de Tor.
- [La langue de la montagne](gdd/langue.md) — alphabet, grammaire et vocabulaire du néolithique.

## Sprints

- [Sprint maquette DA](mocup/sprint-maquette-da.md) — tickets `MDA`.
- [Sprint détails de sol](mocup/sprint-details-sol.md) — tickets du heightfield.
- [Sprint herbe performance](mocup/sprint-herbe-perf.md) — instancing, cases et LOD.
- [Sprint atelier UI](mocup/sprint-atelier-ui.md) — tickets `MUI`.
- [Sprint navmesh habitants](mocup/sprint-navmesh-habitants.md) — tickets `NMH`.
- [Sprint flaques de pluie](mocup/sprint-flaques-pluie.md) — tickets `MFP`.
- [Sprint optimisation](mocup/sprint-optimisation.md) — tickets `MOP`.
- [Sprint maquette gameplay](gameplay/sprint-maquette-gameplay.md) — tickets `MGP`.
- [Sprint architecture systèmes](gameplay/sprint-architecture-systemes.md) — tickets `MAS`.
- [Sprint sélection](gameplay/sprint-selection.md) — tickets `SEL`.
- [Sprint modèle de données](gameplay/sprint-modele-donnees.md) — tickets `MOD`.
- [Sprint placement et gisements](gameplay/sprint-placement-gisements.md) — tickets `PLG`.
- [Sprint performance boucle](gameplay/sprint-performance-boucle.md) — tickets `PFB`.
- [Sprint orientation des chantiers](gameplay/sprint-orientation-chantier.md) — tickets `OCH`.
- [Sprint usure des chemins](gameplay/sprint-usure-chemins.md) — tickets `TCH`.
- [Sprint icônes d’activité](gameplay/sprint-icones-activite.md) — tickets `ICA`.
- [Sprint banque d’animation](gameplay/sprint-banque-animation.md) — tickets `BAN`.
- [Sprint variété d’abris](gameplay/sprint-variete-abris.md) — tickets `VAB`, code en attente.
- [Sprint partie qui dure](blocking/sprint-partie-qui-dure.md) — tickets `PQD`, joué par l’auteur.
- [Sprint arbre et passage](blocking/sprint-arbre-passage.md) — tickets `ARB`, livré.
- [Sprint fin du néolithique](blocking/sprint-fin-neolithique.md) — tickets `NEO`, en cours.
- [Chantier fin du néolithique, accueil et intro](blocking/sprint-ouverture.md) — tickets `OUV`, et ordre des derniers `NEO` ; en cours, l’accueil est livré.
- [Sprint studio de cut scenes](sprint-studio.md) — tickets `STU`, tous livrés sauf `STU-7`.
- [Analyse du studio](studio-analyse.md) — forces, faiblesses et priorités proposées, le 31 déc. 2026.
- [Sprint corrections](sprint-corrections.md) — tickets `COR`, proposé, après l’[analyse du moteur et du jeu](analyse-moteur-jeu.md).

## Cible DA

- [Illustrations DA](mocup/illustrations/README.md) — planches générées, cible acceptée.
- [Illustrations runtime 3D](mocup/illustrations/runtime/README.md) — niveaux de détail web, budget B lissé retenu.
- [Inventaire r8](mocup/illustrations/runtime/r8-inventaire.md) — personnages et assets visibles sur l’artwork de lissage.
- [Planches d’assets r8](mocup/illustrations/assets-r8/README.md) — fiches fond blanc, budget tri / quad.
- [Corps types](mocup/illustrations/corps-types/README.md) — six fiches fond blanc.
- [Prompts Gemini DA](mocup/prompts-gemini-da.md)
- [Prompts Gemini runtime 3D](mocup/prompts-gemini-runtime-3d.md)
- [Prompts assets r8](mocup/prompts-gemini-assets-r8.md)
- [Prompts personnages](mocup/prompts-gemini-personnages.md)
- [Modèles de test](mocup/models/README.md) — GLB `r8` du blocking, essai Meshy hors maquette.

## Mémoire

- [Version et diffusion](diffusion.md) — numéro de version, build, mise en ligne sur Vercel.
- [Journal](journal.md) — échanges et décisions.
- [Idées](idees.md) — boîte à idées, puis backlog priorisé, rangé par étape.

## État actuel

Étape 3 close, [etape-3.md](etape-3.md). GDD validé : [gdd/gdd.md](gdd/gdd.md).

Étape 4 ouverte, développement en blocking : [etape-4.md](etape-4.md), périmètre retenu. Le studio de cut scenes est livré, sauf le trident sur les clés (`STU-7`) : `pnpm studio`. L’intro y est montée en entier, 91 secondes avec ses sons, ses deux répliques et son titre, et s’exporte en film 4K. Le jeu s’ouvre sur son nouvel accueil : une braise, le titre et la chanson, puis le menu. Une nouvelle partie joue l’intro, puis une nuit passe jusqu’au premier matin ; dans la partie, seuls les gestes du travail s’entendent. Le studio d’avatar compose les personnages : `pnpm avatar`. Premier sprint : [blocking/sprint-partie-qui-dure.md](blocking/sprint-partie-qui-dure.md) (`PQD`). La partie s’enregistre et se reprend, les années continuent, des enfants naissent et grandissent, la fiche dit leur famille, la vallée compte ses arbres et son gibier, la fin est racontée, `PQD-0` à `PQD-8`. Le lot 2 est livré : le travail ouvre des savoirs, chaque printemps dresse un bilan, et l’objectif de l’ère se suit à l’écran, [blocking/sprint-arbre-passage.md](blocking/sprint-arbre-passage.md) (`ARB`). Le lot 3 est ouvert : la pêche, les graines, le champ, le grenier et les tenues sont livrés ; restent la santé complète et les départs : [blocking/sprint-fin-neolithique.md](blocking/sprint-fin-neolithique.md) (`NEO`). Prochain chantier proposé : finir l’ère, jouer l’intro dans le jeu et refaire l’accueil, [blocking/sprint-ouverture.md](blocking/sprint-ouverture.md) (`OUV`). Branche `feature/etape-4-blocking`.

Étape 2 validée. Maquette gameplay jouable dans la vallée w3dts, [etape-2.md](etape-2.md). Sprint : [gameplay/sprint-maquette-gameplay.md](gameplay/sprint-maquette-gameplay.md). `MGP-6` : une saison se joue, et l’auteur a envie de relancer. Rapport : [gameplay/rapport-saison-3194493506.md](gameplay/rapport-saison-3194493506.md). L’architecture modulaire et interopérable est livrée ([gameplay/architecture-systemes.md](gameplay/architecture-systemes.md), sprint [gameplay/sprint-architecture-systemes.md](gameplay/sprint-architecture-systemes.md), `MAS`). La sélection dans la vallée est livrée : clic sur un habitant, un bâtiment, un poste ou un gisement, contour d’un pixel d’écran, survol, fiche et action du camp ([gameplay/selection.md](gameplay/selection.md), sprint [gameplay/sprint-selection.md](gameplay/sprint-selection.md), `SEL`). Le modèle de données par contrats et instances est livré ([gameplay/modele-donnees.md](gameplay/modele-donnees.md), sprint [gameplay/sprint-modele-donnees.md](gameplay/sprint-modele-donnees.md), `MOD`). Le placement libre, les gisements quantitatifs et l’entrepôt primitif sont livrés ([gameplay/placement-gisements.md](gameplay/placement-gisements.md), [gameplay/sprint-placement-gisements.md](gameplay/sprint-placement-gisements.md), `PLG`). Le correctif des chutes de performance post-`PLG` est livré ([gameplay/performance-boucle.md](gameplay/performance-boucle.md), [gameplay/sprint-performance-boucle.md](gameplay/sprint-performance-boucle.md), `PFB`). L’orientation 3D sur la carte et l’annulation des chantiers sont livrées ([gameplay/orientation-chantier.md](gameplay/orientation-chantier.md), sprint [gameplay/sprint-orientation-chantier.md](gameplay/sprint-orientation-chantier.md), `OCH`). L’usure des chemins par les habitants est livrée : plus de rubans figés, terre sous les trajets, recul si plus personne ne passe, cache d’herbe et hystérésis ([gameplay/usure-chemins.md](gameplay/usure-chemins.md), sprint [gameplay/sprint-usure-chemins.md](gameplay/sprint-usure-chemins.md), `TCH`). Les correctifs de l’analyse du 28 déc. 2026 sont livrés : Rejouer, ids de bâtiments, chantiers multiples, dilemme, navmesh, sélection par id. Les icônes d’activité au-dessus des habitants sont livrées ([gameplay/icones-activite.md](gameplay/icones-activite.md), sprint [gameplay/sprint-icones-activite.md](gameplay/sprint-icones-activite.md), `ICA`). La banque d’animation, la locomotion à états et l’IK des mains sont livrées : marches et courses retargetées, gestes de cueillette et de bois, hache et panier provisoires ([gameplay/banque-animation.md](gameplay/banque-animation.md), sprint [gameplay/sprint-banque-animation.md](gameplay/sprint-banque-animation.md), `BAN`). Le camp organique est spécifié : tranche Foundation retenue, enveloppe des GLB `r8` vers graphes gproc plus tard, horizons de champs, reboisement, palissades et végétation de saison sous la DA actuelle ([gameplay/camp-organique.md](gameplay/camp-organique.md)). La variété d’abris `VAB` est spécifiée, sprint prêt, code en attente ([gameplay/variete-abris.md](gameplay/variete-abris.md), sprint [gameplay/sprint-variete-abris.md](gameplay/sprint-variete-abris.md)). Toute hutte posée charge encore `r8-h2`. Faim, froid, température ressentie et santé bougent pendant la journée. La santé n’a pas encore sa gestion complète : travail, avarié, diversité, environnement et maladies restent ouverts. Le HUD et l’atelier s’appuient sur Tailwind et des icônes Lucide. La nuit, les habitants logés rentrent dans leur hutte, y compris à x4. Leur marche et leur animation suivent la vitesse de l’horloge. L’icône Lucide du poste dit le travail ; le survol ou la sélection ouvre une mini-fiche. Un chantier se lit comme un fantôme à taille réelle, masqué du bas vers le haut. La pause fige les habitants et la météo. `pnpm dev` ouvre la vallée, le HUD et l’atelier masquable.

Étape 1 : maquette DA w3dts validée. Étape 1.5 validée. Correctif des blocages d’habitants validé, `NMH-30`. La vallée néolithique s’ouvre avec `pnpm dev`. Vue de gestion, jour et nuit, camp, habitants qui marchent, rivière, source et grotte, météo, forêt mixte. Le détail vit dans [mocup/README.md](mocup/README.md). Les captures sont dans [mocup/ingame/](mocup/ingame/README.md).
