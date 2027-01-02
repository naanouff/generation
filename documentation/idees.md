# Idées — Tison

Backlog priorisé. Une idée n’entre en production que dans son étape. Le détail du jeu est dans le [cadrage](cadrage.md). L’ordre est dans la [roadmap](roadmap.md).

Priorités dans l’étape courante :

- **P0** — débloque le livrable de l’étape
- **P1** — renforce le plaisir ou la clarté de l’étape
- **P2** — utile, peut attendre la fin de l’étape

Les idées des étapes suivantes restent visibles, sans passer devant.

## Boîte à idées

Les idées neuves arrivent ici, dans les mots de l’auteur, sans priorité ni étape. Quand une idée est triée, elle passe dans le tableau de son étape et quitte cette boîte.

| Reçue le | Idée | À préciser |
| -------- | ---- | ---------- |
| 2026-12-31 | Avatars HQ dans les cinématiques : gestion des expressions, des IK, du lipsync… | Expressions, regard, lipsync et voix livrés dans l’intro — [studio.md](studio.md), [lipsync.md](lipsync.md). Restent les clés d’IK, `AVA-7` — [avatar.md](avatar.md) |
| 2027-01-01 | Un lexique avec des hyperliens (definition tooltip), pour expliquer des mots comme « langueur » | Les mots à expliquer, et les textes où ils deviennent des liens : cartes, fiches, journal. L’infobulle existe déjà : [`tooltip.ts`](../src/hud/tooltip.ts). À ne pas confondre avec le lexique de la langue inventée |

## Étape 1 — maquette DA validée

| Priorité | Idée | État |
| -------- | ---- | ---- |
| P0 | Spécification d’étape 1 : DA, caméra, lieu, palette néolithique, critères de maquette | fait — [etape-1.md](etape-1.md) |
| P0 | Illustrations Gemini d’aide à la décision DA | planches reçues — [mocup/illustrations/](mocup/illustrations/README.md) |
| P0 | Trancher DA à partir des illustrations : caméra, ton cozy vs survie | cible acceptée ; runtime 3D à revoir à la baisse |
| P0 | Voir le niveau de détail 3D web à partir de la cible | fait — niveau B retenu, [mocup/illustrations/runtime/](mocup/illustrations/runtime/README.md) |
| P0 | Tester le niveau B en rendu lissé, sans low-poly | fait — lissage `r8` retenu, densité B conservée |
| P0 | Maquette DA w3dts : vallée, camp, feu, silhouettes, vue de gestion, jour et nuit | validée — [mocup/sprint-maquette-da.md](mocup/sprint-maquette-da.md) |
| P0 | Elevation map de vallée : thalweg descendant, 0 sous le plan d’eau, berges lisibles | posée dans la maquette — validé |
| P0 | Plateau du village à plat, relief plafonné à 6 m | posé dans la maquette — validé |
| P0 | Relief organique : berges et sol du village dans le heightfield, sans meshes de détail au sol | posé dans la maquette — validé |
| P0 | Village entièrement à plat, relief doux, berges de 20 à 60 cm | posé dans la maquette — validé |
| P0 | Détails de sol : terre du village, chemins, berges, variation d’herbe | posé dans la maquette — validé, [mocup/sprint-details-sol.md](mocup/sprint-details-sol.md) |
| P0 | Finesse du sol : herbe olive en taches, berges étroites, clairière irrégulière, chemins lisibles | posé dans la maquette — validé |
| P0 | Bords de sol au pixel : clairière douce, chemins et berges francs, sans escalier de grille | posé dans la maquette — validé |
| P0 | Sol organique : lobes d’usage, chemins usés, berge irrégulière, terre marbrée | posé dans la maquette — validé |
| P0 | Sol en taches : herbe, clairière, usure, comme l’artwork | posé dans la maquette — validé |
| P0 | Relief de lumière aux transitions de tache | gardé |
| P0 | Ombres simples de jour et HBAO sur la maquette | posé — validé |
| P1 | Cascades d’ombres CSM w3dts, splits calés sur le zoom de la vallée | posé |
| P0 | Cycle automatique de la skybox, en plus de la bascule jour / nuit | posé — validé |
| P0 | Herbe dense en relief : couleur du brin = herbe peinte, plus le sol est sombre plus le brin est long | posé — validé |
| P0 | Pas d’herbe dans la terre du village, des chemins et des berges | posé — validé |
| P0 | Vent dans l’herbe : ondes comme un champ au printemps | posé — validé |
| P0 | Herbe éclairée des deux côtés de la caméra, sans face sombre | posé — validé |
| P0 | Herbe : instancing, cases, LOD selon le zoom, sans vider la vue de gestion | posé — validé, [mocup/herbe-perf.md](mocup/herbe-perf.md) |
| P0 | Méthode de blockout : terrain moteur + primitives lisses, sans assets finaux | tranché — blocking du camp, des arbres et des rochers remplacé par les GLB `r8` |
| P0 | Remplacer les huttes de blocking par les modèles `r8-h1` `r8-h2` `r8-h3` | posé — validé |
| P0 | Remplacer le blocking restant par les assets `r8` | posé — foyer, tas, paniers, arbres, blocs ; validé |
| P0 | Feu de camp en particules w3dts : flamme et fumée hors mesh | posé — validé |
| P0 | Feu cartoon : transparence, aplats, animation plus lente | posé — validé |
| P0 | Feu sans carré sombre : HBAO avant les particules transparentes | posé — validé |
| P0 | Semer cailloux, buissons, pierres et fleurs dans l’herbe, en plus petite quantité que les brins | posé — validé |
| P0 | Animer marguerites, buissons et arbres au vent, comme l’herbe | posé — validé |
| P1 | Atelier UI masquable : lumière, herbe, rendu, caméra, FPS | posé — validé, [mocup/sprint-atelier-ui.md](mocup/sprint-atelier-ui.md) |
| P1 | Trancher le titre définitif | fait — **Tison**, [identite.md](identite.md) |
| P1 | Nommer ce qui rend une session amusante pour le joueur unique | en partie tranché : survie et croissance Banished, durée et évolution Civ III-V |
| P1 | Trancher le ton des crises : dureté désirable | ouvert |
| P1 | DA colorée, simplifiée, esprit Nintendo | tranché — [cadrage.md](cadrage.md) |
| P1 | Personnages stylisés et simplifiés, sans ultra-réalisme ni bonhommes bâton | tranché — [cadrage.md](cadrage.md) |
| P2 | Test Meshy homme adulte : juger une silhouette 3D hors maquette | consigné — hors maquette, [mocup/models/README.md](mocup/models/README.md) |
| P2 | Inventaire des assets et personnages visibles sur l’artwork `r8` | fait — [mocup/illustrations/runtime/r8-inventaire.md](mocup/illustrations/runtime/r8-inventaire.md) |
| P2 | Prompts fond blanc de chaque asset `r8`, personnages de côté | fait — [mocup/prompts-gemini-assets-r8.md](mocup/prompts-gemini-assets-r8.md) |
| P2 | Ranger et exploiter les fiches fond blanc des assets `r8` | 23 fiches — [mocup/illustrations/assets-r8/](mocup/illustrations/assets-r8/README.md) ; foyer `r8-f1` sans flammes, pour le modelage ; fiches ciel et lumière encore absentes |
| P2 | Budget tri / quad de chaque prop `r8` | porté sur les fiches — [mocup/illustrations/assets-r8/](mocup/illustrations/assets-r8/README.md) |
| P2 | Garder l’isométrie orthographique comme option de lisibilité | ouvert |
| P0 | Remplacer le blocking de l’homme et de la femme adultes | posé — validé |
| P0 | Jouer la respiration présente sur le GLB homme | posé — `Short_Breathe_and_Look_Around` |
| P0 | Retargeter l’idle homme sur les autres types de personnage | posé — les six corps de la maquette |
| P0 | Finaliser le remplacement du blocking par les six corps types | posé — validé |
| P2 | Six corps types sans vêtement, même squelette humanoïde ; vêtements d’ère par-dessus | proposition ouverte — six corps posés dans la maquette ; vêtements encore absents |
| P2 | Fiches fond blanc des six corps types | 6 fiches rangées, vues découpées — [mocup/illustrations/corps-types/](mocup/illustrations/corps-types/README.md) |
| P1 | Navmesh et agents : déplacement aléatoire des habitants dans le camp | validé — `NMH-6`, [mocup/sprint-navmesh-habitants.md](mocup/sprint-navmesh-habitants.md) |
| P1 | Rayon de corps des habitants : élargir les trous du navmesh autour des volumes exclus | posé — `NMH-8` |
| P1 | Lisser la courbe de marche : le chemin actuel suit les centres de triangles | posé — `NMH-9` |
| P1 | Regard de tête et de cou, borné, sans tourner tout le corps | posé — `NMH-10` |
| P1 | Atelier : afficher ou cacher le navmesh, la vision des agents et leurs waypoints | posé — `NMH-7`, [mocup/atelier-ui.md](mocup/atelier-ui.md) |
| P1 | Debug : cercle d’emprise au sol des agents | posé — `NMH-11` |
| P1 | Virages de marche en Bézier | posé — `NMH-12` |
| P1 | Relancer la marche quand une route manque | posé — `NMH-13` |
| P1 | Écarter huttes, grosses pierres et buissons du navmesh | posé — `NMH-14` |
| P1 | Élargir l’emprise au sol des habitants de 50 à 100 % | posé — `NMH-15`, rayon `0,49 m` |
| P1 | Ne marcher que dans la direction du corps, sans glisser aux virages | posé — `NMH-16` |
| P1 | Transition entre marche et idle | posé — `NMH-17` |
| P1 | Deux habitants ne se traversent pas | posé — `NMH-18` |
| P1 | L’herbe plie sous les pieds des habitants | posé — `NMH-19` |
| P1 | Calculer les routes des habitants hors du thread principal | posé — `NMH-20`, un worker |
| P1 | Débloquer un parcours coincé entre habitants | posé — `NMH-21` |
| P1 | Restaurer un habitant poussé hors du navmesh sur la case valide la plus proche | posé — `NMH-22` |
| P1 | Faire demi-tour quand deux habitants se font face | posé — `NMH-23` |
| P1 | Deux chemins restent à deux rayons d’emprise d’agent | posé — `NMH-24` |
| P1 | Reprendre la marche quand le pas droit quitte le navmesh | posé — `NMH-25` |
| P0 | Débloquer un marcheur arrêté par un habitant immobile sur son chemin : garde-fou de progrès, pause retenue, recul borné | validé — `NMH-30`, [mocup/sprint-navmesh-habitants.md](mocup/sprint-navmesh-habitants.md) |
| P2 | Marge entre l’écart de chemin et la distance d’évitement (`PATH_CLEARANCE` au-dessus de `0,98 m`) | plus tard — si le garde-fou ne suffit pas |
| P2 | Plan de secours qui ignore les chemins réservés quand un habitant ne trouve aucune sortie | plus tard — si le garde-fou ne suffit pas |
| P3 | Évitement par vitesses partagées (RVO / ORCA) à la place des corrections successives | plus tard — refonte, pas de besoin prouvé |
| P2 | Vision des agents selon la météo et l’heure : plus courte sous pluie, brouillard ou neige, plus courte la nuit | plus tard |
| P1 | Skybox sans nuage, étoiles de nuit immobiles | posé |
| P1 | Eau de rivière travaillée : courant et rides, plus un ruban mat | validé — transparence, écume, pierres ; plan baissé, rides organiques, fond déformé, caustiques sous Clair, profondeur, terre mouillée, pierres de virage, nénuphares, iris et joncs |
| P1 | Habiller le début et la fin de la rivière : jardin de pierres à la source, grotte où l’eau disparaît | posé — `r8-l4`, `r8-l5`, échelle ×2, cascade en marches dans le lit de rochers, écume sur les chutes, gerbes, sans ondulation ; grotte avancée de 3 m et enfoncée de 0,32 m |
| P1 | Essais météo : pluie, brouillard, neige, atmosphère et terrain | validé — pas une simulation ; pluie et neige sur la vallée |
| P1 | Flaques de pluie PBR, sur la terre nue du village, des chemins et des berges | validé — `MFP-4`, eau sombre, reflet ciel, silhouettes variées, relief de bord, [mocup/sprint-flaques-pluie.md](mocup/sprint-flaques-pluie.md) |
| P1 | Sapin comme second type d’arbre, petite forêt mixte, pose organique des assets de terrain | validé — `r8-v8` et `r8-v1`, colline gauche |
| P1 | Mise au propre de la documentation, captures ingame dans le README et les pages du lieu | fait — [mocup/ingame/](mocup/ingame/README.md) |

## Étape 1.5 — optimisation

| Priorité | Idée | État |
| -------- | ---- | ---- |
| P0 | Textures des GLB runtime en paliers 1024 / 512, WebP, sources 2048 gardées | validé — `MOP-7`, [mocup/sprint-optimisation.md](mocup/sprint-optimisation.md) |
| P1 | Retirer les clips inutiles des cinq corps autres que l’homme adulte | validé — `MOP-4` |
| P1 | Charger les GLB en parallèle | validé — `MOP-5` |
| P2 | Ciel, lumière et panneau recalculés seulement quand l’affichage change | abandonné — `MOP-6`, le profil ne montre pas de gain |
| P2 | Textures KTX2 / BC7 compressées en VRAM | plus tard — le moteur sait les lire, il reste à convertir les textures |
| P2 | Géométrie meshopt ou quantifiée | plus tard — géométrie déjà légère, pas de besoin mesuré |

## Étape 2 — spécification consignée

| Priorité | Idée | État |
| -------- | ---- | ---- |
| P0 | Spécifier population, besoins, stocks, construction, temps, pause, un événement | figée — [etape-2.md](etape-2.md), `src/game/balance.ts` |
| P0 | Maquette gameplay : affecter, produire, construire, survivre une saison | validé — `MGP-6`, [gameplay/sprint-maquette-gameplay.md](gameplay/sprint-maquette-gameplay.md), rapport [gameplay/rapport-saison-3194493506.md](gameplay/rapport-saison-3194493506.md) |
| P0 | Rendre la saison moins contemplative, pour donner envie de relancer | tranché — relecture du 28 déc. 2026 au soir, départ à deux : l’auteur a envie de relancer |
| P0 | Placement libre des chantiers, gisements quantitatifs, pierre et entrepôt primitif | livré — `PLG`, [gameplay/placement-gisements.md](gameplay/placement-gisements.md), [gameplay/sprint-placement-gisements.md](gameplay/sprint-placement-gisements.md) |
| P0 | Corriger les chutes de FPS et les freezes post-`PLG` (navmesh `30 m`, syncs async, contours `world.generation`, masquage GPU) | livré — `PFB`, [gameplay/performance-boucle.md](gameplay/performance-boucle.md), [gameplay/sprint-performance-boucle.md](gameplay/sprint-performance-boucle.md) |
| P1 | Helper 3D d’orientation sur la carte, validation et annulation des chantiers (clavier `R` / `Échap` en fallback) | livré — `OCH`, [gameplay/orientation-chantier.md](gameplay/orientation-chantier.md), [gameplay/sprint-orientation-chantier.md](gameplay/sprint-orientation-chantier.md) |
| P1 | Relier la terre du terrain aux chemins fortement empruntés par les habitants | livré — `TCH`, [gameplay/usure-chemins.md](gameplay/usure-chemins.md), [gameplay/sprint-usure-chemins.md](gameplay/sprint-usure-chemins.md) |
| P1 | Remplacer le prisme de poste par une icône, et ouvrir une mini-fiche au survol ou à la sélection | livré — `ICA`, [gameplay/icones-activite.md](gameplay/icones-activite.md), [gameplay/sprint-icones-activite.md](gameplay/sprint-icones-activite.md) |
| P1 | Banque d’animation commune et locomotion à états : marche, course, virage, attentes, gestes de cueillette et de bois | livré — `BAN`, [gameplay/banque-animation.md](gameplay/banque-animation.md), [gameplay/sprint-banque-animation.md](gameplay/sprint-banque-animation.md) |
| P0 | Nouveau départ : une femme et un homme, sans hutte ni feu ; feu constructible en bois et pierre | livré, à relire — [gameplay/depart-couple.md](gameplay/depart-couple.md) |
| P0 | Besoin en eau : ressource, soif, poste, puits | livré, à relire — [gameplay/depart-couple.md](gameplay/depart-couple.md) |
| P0 | Agents bloqués, trajets trop longs à x4, travailleurs superposés | livré, à relire — [gameplay/depart-couple.md](gameplay/depart-couple.md) |
| P0 | Survie de l’hiver : la cueillette s’arrêtait au premier buisson vidé | livré, à relire — [gameplay/journal-partie.md](gameplay/journal-partie.md) |
| P0 | Un geste et un outil modélisé par métier, vraies ressources sur les deux rives, gué, rivière gelée | livré, à relire — [gameplay/outils-glace-ressources.md](gameplay/outils-glace-ressources.md) |
| P0 | Locomotion à états, sommeil sur le dos, pluie et neige continues | livré, à relire — [gameplay/locomotion-sommeil-precipitations.md](gameplay/locomotion-sommeil-precipitations.md) |
| P0 | Saisons qui glissent, végétation aux quatre saisons, neige sur les bâtiments, croissance et mort des plantes | livré, à relire — [gameplay/saisons-vegetation.md](gameplay/saisons-vegetation.md) |
| P1 | Eau en hiver : casser la glace ou faire fondre la neige au feu, au lieu de puiser comme en été | à décider |
| P0 | Journal de partie exportable, cause des morts, réglages intégrés à la grille du HUD | livré, à relire — [gameplay/journal-partie.md](gameplay/journal-partie.md) |
| P0 | Gibier dans la vallée et vraie chasse | livré, à relire — [gameplay/chasse-aliments-statistiques.md](gameplay/chasse-aliments-statistiques.md) |
| P0 | Apport propre à chaque aliment : viande, œufs, légumes, fruits, séché | livré, à relire — [gameplay/chasse-aliments-statistiques.md](gameplay/chasse-aliments-statistiques.md) |
| P0 | Statistiques consultables en jeu | livré, à relire — [gameplay/chasse-aliments-statistiques.md](gameplay/chasse-aliments-statistiques.md) |
| P1 | Dormir au sol sans hutte, retirer les cercles de poste, ciel selon le temps | livré, à relire — [gameplay/chasse-aliments-statistiques.md](gameplay/chasse-aliments-statistiques.md) |
| P0 | Animaux animés de l’auteur, éclaboussures, flaques qui se rejoignent, rivière en courbe qui reflète le ciel | livré, à relire — [gameplay/animaux-pluie-riviere.md](gameplay/animaux-pluie-riviere.md) |
| P2 | Modèle d’auteur du nid, à la place de l’assemblage provisoire | plus tard |
| P2 | Sélectionner une bête et la désigner au chasseur | plus tard |
| P1 | Rattraper un repas manqué | livré, repas à 40 — [gameplay/journal-partie.md](gameplay/journal-partie.md) |
| P1 | Rendre « Rationner » vraiment intéressant face à « Tenir » | ouvert — [gameplay/journal-partie.md](gameplay/journal-partie.md) |
| P1 | Faire grandir le camp pendant la saison : arrivées ou naissances avant le bilan | écarté le 28 déc. 2026 — le camp reste à deux jusqu’au bilan de printemps |
| P2 | Clairière de départ sans la trace des anciennes huttes | plus tard |
| P2 | Modèle d’auteur du puits, à la place de l’assemblage provisoire | plus tard |
| P1 | Variété d’abris : chaque hutte posée prend `r8-h1`, `r8-h2` ou `r8-h3`, fantôme aligné, abris de départ inchangés | spécifié — `VAB`, code en attente, [gameplay/variete-abris.md](gameplay/variete-abris.md), [gameplay/sprint-variete-abris.md](gameplay/sprint-variete-abris.md) ; plan parent [gameplay/camp-organique.md](gameplay/camp-organique.md) |
| P2 | Spike d’enveloppe gproc : un GLB `r8` en graphe identité (`MeshAsset`), capture DA indiscernable, sans MeshLOD | plus tard — après `VAB` ; pas d’ajout de `@naanouff/w3dts-gproc` tant que le spike n’est pas demandé ; [gameplay/camp-organique.md](gameplay/camp-organique.md) |
| P1 | Synchroniser la lecture des clips de marche et de course avec la vitesse au sol, sans changer la nav | livré — foulée calée sur le déplacement, [gameplay/banque-animation.md](gameplay/banque-animation.md) |
| P1 | Couche IK des mains pour tenir hache et panier, outils provisoires | livré — dans `BAN`, [gameplay/banque-animation.md](gameplay/banque-animation.md) |
| P1 | Stocks physiquement portés par les marcheurs, avec capacité individuelle | plus tard — hors `ICA` ; la mini-fiche lira le portage quand la règle existera |
| P1 | Déporter `bakeCampNavMesh` hors du thread principal : la pose d’un chantier a encore mesuré ~`580 ms` à pas `0,25 m` | livré — sommets évalués une fois, clé sans état, bake dans le worker |
| P1 | Alléger l’usure du sol : cache d’herbe et de semis, hystérésis, envois de texture regroupés | livré — correctif `TCH` avant commit |
| P1 | Corriger les cinq bugs hors tests : rejouer, ids, chantiers multiples, vitesse pendant un dilemme, hutte fantôme du navmesh | livré — analyse du 28 déc. 2026 |
| P1 | Désigner chaque bâtiment par son id dans la sélection, les contours et la scène | livré — séchoir, entrepôt et chantier multiples |
| P2 | Trajets qui évitent les autres habitants : coût pendant la recherche, délai en temps réel | plus tard — `P3` de l’analyse du 28 déc. 2026 |
| P2 | `colonyView` et logements une fois par état, une seule vue par image | plus tard — `P4`, pas urgent à six habitants |
| P0 | Sélectionner un habitant, un bâtiment ou un poste dans la vallée, lire sa fiche, agir | livré — `SEL`, contour d’un pixel d’écran et survol, [gameplay/selection.md](gameplay/selection.md), [gameplay/sprint-selection.md](gameplay/sprint-selection.md) |
| P1 | Sélectionner les tas de bois et de nourriture | plus tard — hors première passe de sélection |
| P0 | Ségréguer les systèmes et les rendre interopérables sur toute la pile avant l’ajout de systèmes complexes | livré — `MAS`, [gameplay/architecture-systemes.md](gameplay/architecture-systemes.md), [gameplay/sprint-architecture-systemes.md](gameplay/sprint-architecture-systemes.md) |
| P0 | Poser un modèle de données par contrats (`Logement`, `SourceChaleur`, `Atelier`, `Stockage`, `Ressource`, `Habitant`) et instances pures dans `Colony` | livré — `MOD`, [gameplay/modele-donnees.md](gameplay/modele-donnees.md), [gameplay/sprint-modele-donnees.md](gameplay/sprint-modele-donnees.md) |
| P1 | Lire la nuit, les postes et le chantier dans la vallée | posé — hutte la nuit, icône de poste, fantôme de chantier masqué du bas vers le haut |
| P0 | Faire bouger la faim des habitants pendant la journée, pas seulement au solde | posé — montée continue, repas en fin de journée |
| P0 | Faire bouger le froid et la santé des habitants pendant la journée | posé — froid continu, feu en fin de journée, santé usée par les besoins |
| P0 | Afficher la température extérieure et en faire dépendre le froid | posé — saison, heure, coup de froid ; confort 14 °C |
| P0 | Bonus de chaleur : hutte, feu à 20 m, vêtements | posé — hutte +10 °C, feu +20 à +4, slip +0 |
| P0 | Feu d’été seulement la nuit, souffrance au-delà de 37 °C | posé — fin d’été : feu de jour éteint pour la chaleur ; nuit hors hutte ; santé −2 / °C / jour |
| P1 | Travail excessif qui use la santé | proposition ouverte — aujourd’hui le travail ne touche pas la santé |
| P1 | Nourriture avariée qui impacte la santé | proposition ouverte — chaque aliment perd sa part par jour comme stock ; personne ne mange encore d’avarié |
| P1 | Nourriture trop peu diversifiée qui impacte la santé | proposition ouverte — les aliments sont distincts, la variété n’a pas encore d’effet |
| P1 | Environnement qui impacte la santé | proposition ouverte — froid et chaleur au-delà de 37 °C usent déjà ; le reste attend |
| P1 | Santé comme gestion à part : effet sur le travail, récupération, soin | proposition ouverte — aujourd’hui la santé suit faim, froid et chaleur ; elle ne change pas le travail |
| P1 | HUD allégé : Tailwind et icônes Lucide | posé — icônes pour les commandes, nombres et noms conservés |
| P1 | Bonus de vêtement selon la matière et la complexité | plus tard — étape 5, habits encore absents ; slip au départ |
| P0 | Faire sentir la croissance : plus d’habitants et plus de capacité, comme Banished | dans la spec : naissance au bilan de printemps |
| P1 | Individus nommés, postes de travail | dans la spec : six habitants nommés, affectation par poste |
| P1 | Liens familiaux simples | livrés à l’étape 4, `PQD` |
| P1 | Sauvegarde d’une partie longue | livrée à l’étape 4, `PQD` |
| P1 | Territoire local à organiser : champs, bois, pierre, implantation | en partie dans `PLG` — implantation libre, bois, pierre, flore sauvage ; champs et pêche plus tard |
| P1 | Zone de déboisement ou de récolte dessinée à la main | plus tard — `selectHarvestTarget` prépare le branchement ; hors sprint `PLG` |
| P2 | Champs dessinés, procéduraux, calés sur le terrain : terre peinte, plants `r8` instanciés | plus tard — sédentarisation ; [gameplay/camp-organique.md](gameplay/camp-organique.md) |
| P2 | Zone de reboisement dessinée, jeunes arbres instanciés sur le relief | plus tard — même geste que le déboisement dessiné ; [gameplay/camp-organique.md](gameplay/camp-organique.md) |
| P2 | Palissades, murets et murs procéduraux suivant une polyligne et le heightfield | plus tard — ères ; pieu d’auteur au palier DA, pas un cylindre gris ; [gameplay/camp-organique.md](gameplay/camp-organique.md) |
| P2 | Végétation et ressources qui suivent saisons et météo, sans perdre l’instancing GPU | livré, à relire — [gameplay/saisons-vegetation.md](gameplay/saisons-vegetation.md) |
| P2 | Zone d’habitat peinte, fondations posées par les habitants | hors tranche — pas l’étape 2 ; pose joueur conservée |
| P2 | Morphing de volume entre huttes voisines, kit de pièces, outil monuments | hors tranche — kit éventuel en étape 4 ou 5 |
| P2 | Habitat qui change d’aspect avec la densité ou le rang | hors tranche — hors étape 2 |
| P2 | Placement libre des bâtiments | livré — `PLG` |
| P2 | Pêche, peaux, métiers au-delà des postes | pêche et peaux livrées à l’étape 4, `NEO` et `ARB` |

## Étape 3 — GDD

| Priorité | Idée | État |
| -------- | ---- | ---- |
| P0 | Game design document du jeu entier, lore compris | validé par l’auteur le 29 déc. 2026 — [gdd/gdd.md](gdd/gdd.md) |
| P0 | Histoire du lieu et de la première lignée | proposition dans le GDD — la Combe, Awa et Tor, tison |
| P1 | Cadre des ères et des événements au service des parties | dans le GDD validé |
| P1 | Arbre des technologies ouvert par le travail, neuf ères, sources | dans le GDD validé ; premiers savoirs en jeu |
| P2 | Un descendant du camp voit, des générations plus tard, la première fusée | consigné — GDD et [cadrage.md](cadrage.md) |
| P1 | Quatre voies vers la Lune : vapeur, pétrole, plasma, atome | figé dans le GDD |
| P1 | Achievement « protecteur de la nature » : pollution maîtrisée, ou jamais au-delà de ce que la vallée absorbe | figé dans le GDD |
| P1 | Vallée tirée d’une graine : toute la région dès le départ, révélée ère par ère | figé dans le GDD, section 4 |
| P0 | Une crise majeure par ère : deux options, leur coût, leur trace | figé dans le GDD |
| P1 | Essayer « Le feu qui baisse » dans la maquette, à la place de « Rationner » ou « Tenir » | à décider, hors étape 3 |
| P0 | Jouer de 2 à 600 habitants : personne, famille, quartier ; lignée suivie par son nom | figé dans le GDD |
| P2 | Mode à deux : même carte, commerce, migrations, colonie lunaire | nommé dans le GDD, règles plus tard |
| P1 | Écrire le lore, l’histoire et le scénario du jeu : un chapitre par ère, au service du jeu | plan consigné — [gdd/scenario.md](gdd/scenario.md) ; chapitre néolithique écrit, à relire ; d’abord le squelette des neuf chapitres et le néolithique en entier, les chapitres 2 à 9 ensuite |
| P1 | Storyboard des séquences, plan par plan, croquis générés par l’auteur avec Gemini | intro écrite et montée dans le studio, 10 croquis sur 10 retenus — [gdd/storyboard.md](gdd/storyboard.md) ; les autres séquences ensuite |
| P1 | Langue étrangère inventée, qui évolue d’ère en ère : entendue dans les cinématiques, lue en jeu avec sa traduction | figé — [gdd/scenario.md](gdd/scenario.md#la-langue) ; lexique du néolithique et voix livrés, [gdd/langue.md](gdd/langue.md) ; affichage en jeu et évolution plus tard |

## Étape 4 — blocking

| Priorité | Idée | État |
| -------- | ---- | ---- |
| P0 | Greybox jouable des systèmes de base, rendu w3dts | spécifié en cinq lots — [etape-4.md](etape-4.md) |
| P0 | Années qui continuent, sauvegarde, naissances, âges, lignée | sprint `PQD` joué par l’auteur ; sauvegarde, années, naissances, âges, lignée, compte de la vallée et fin racontée livrés — [blocking/sprint-partie-qui-dure.md](blocking/sprint-partie-qui-dure.md) |
| P0 | Savoirs ouverts par le travail, bilan de l’année, palier de l’ère | sprint `ARB` livré — [blocking/sprint-arbre-passage.md](blocking/sprint-arbre-passage.md) |
| P0 | Essai de foule : 40, puis 300 silhouettes | `PQD-F` fait jusqu’à 100 habitants, 300 reste à essayer |
| P1 | Déformation du fond de la rivière : elle ne se voyait pas | corrigée, à relire par l’auteur — le fond ondule avec les rides, sans copie nette par-dessus |
| P2 | Exporter une partie dans un fichier | plus tard |
| P1 | Caméra, timings, UI fonctionnelle | au fil des lots |
| P1 | Maladies, dont celles qui déplacent la température corporelle | lot 3 — hors maquette d’étape 2 ; fièvre ou refroidissement s’ajoutent aux bonus en degrés |
| P1 | Studio local de cut scenes en temps réel, sur w3dts-editor et w3dts-editor-ui, commité mais jamais publié | livré, sauf `STU-7`, le trident sur les clés — [studio.md](studio.md), [sprint-studio.md](sprint-studio.md) |
| P1 | Compositeur d’avatar : habitants tous différents, visages qui jouent des émotions pour les cut scenes | livré pour les adultes et les anciens, avec `pnpm avatar` ; restent les adolescents, les enfants et les pièces à combiner — [avatar.md](avatar.md) |
| P2 | Studio : gizmos pour déplacer une clé, neige et pluie sur les îlots de montagne, image qui varie pendant un plan, eau du torrent | pluie, neige et torrent faits ; restent `STU-7` et l’image qui varie pendant un plan — [sprint studio](sprint-studio.md#bilan-du-2026-12-30) |
| P1 | Particules aux impacts et aux contacts avec le décor : hache, pic, maillet, pas, eau, et gestes de l’intro | plus tard — recensement et piste technique consignés, [gameplay/particules-impacts.md](gameplay/particules-impacts.md) |
| P0 | L’intro jouée dans le jeu, en plein écran, au début d’une partie | proposé, `OUV-0` à `OUV-4` — [blocking/sprint-ouverture.md](blocking/sprint-ouverture.md) |
| P0 | Refaire l’écran d’accueil : une braise à allumer, le titre chanté, le menu sur une image peinte | proposé, `OUV-3` — [blocking/sprint-ouverture.md](blocking/sprint-ouverture.md#ouv-3-écran-daccueil) |
| P2 | Les autres cut scenes en petite fenêtre sur le jeu | plus tard — après l’intro, avec le même lecteur |
| P2 | Sous-titres des cut scenes, dans la langue inventée et en traduction | livrés dans le studio — [studio.md](studio.md#les-répliques) |
| P2 | Export vidéo d’une séquence depuis le studio | livré : film MP4 en 4K 60 avec le son, et photo — [studio.md](studio.md#sortir-un-film-ou-une-photo---exporter-) |
| P1 | Studio : ajouter, dupliquer ou déplacer un plan, créer une séquence, glisser les clés dans la timeline | ouvert — nécessaire pour les scènes de découverte, [studio-analyse.md](studio-analyse.md#priorités-proposées) |
| P1 | Corrections après l’analyse du moteur et du jeu : pause, journal, pannes, travail refait à chaque image, démarrage | proposé, `COR-0` à `COR-8` — [sprint-corrections.md](sprint-corrections.md) |
| P1 | Demandes au moteur w3dts : erreurs fatales visibles, boucle qui survit à une erreur, pas de temps des particules, ombres hors champ, transformations par entité | à ouvrir dans le dépôt de w3dts, `COR-W1` à `COR-W11` — [sprint-corrections.md](sprint-corrections.md#cor-w-demandes-au-moteur) |
| P2 | Renommer `src/mocup`, qui est le jeu livré, et découper `materials.ts` | plus tard — [analyse-moteur-jeu.md](analyse-moteur-jeu.md#outillage-et-architecture) |
| P2 | Un outil de lint, que les règles du dépôt supposent déjà | plus tard — le choix de l’outil reste à faire |
| P2 | Chemins calculés par `findPath` du moteur, à la place de la recherche du jeu | plus tard — après `COR-W10`, et la preuve que les chemins restent les mêmes |

## Étape 5 — assets

| Priorité | Idée | État |
| -------- | ---- | ---- |
| P0 | Remplacer le blocking par les assets de la DA validée | plus tard |
| P2 | Reprendre la partie après une perte du GPU, sans recharger la page | plus tard — demande de refaire toute la scène ; aujourd’hui la partie est gardée et un bouton recharge, [sprint-corrections.md](sprint-corrections.md) |
| P1 | Textures en KTX2 et géométrie compressée, avec un lecteur de GLB qui les lit | plus tard — [analyse-moteur-jeu.md](analyse-moteur-jeu.md#chargement-et-poids) |
| P1 | Habitants GLB : six corps types skinnés, même squelette, vêtements d’ère par-dessus, métier lisible, budget web | plus tard — proposition ouverte ; test homme adulte reçu, hors maquette, [mocup/models/README.md](mocup/models/README.md) |
| P1 | UI qui vieillit avec la civilisation | plus tard |
| P2 | Intention sonore : vent, feu, travail, puis machines | écran titre et musique de l’intro validés, intro sonorisée ; le jeu reste à faire, `SON-4` à `SON-6` — [son.md](son.md) |
| P2 | Awa et Tor chantent l’écran titre à deux voix, dans leur langue | chanson et voix validées — [gdd/chanson.md](gdd/chanson.md) |
| P2 | Petites mélodies tirées du thème : savoir débloqué, objectif accompli | validées, à brancher dans le jeu avec `SON-6` — [son.md](son.md#deux-signatures--savoir-et-objectif) |
| P2 | Son et voix des cut scenes | livré pour l’intro ; restent de vraies prises de souffle, de cuir et de cigales, `SON-3` — [son.md](son.md) |

## Étape 6 — équilibrage

| Priorité | Idée | État |
| -------- | ---- | ---- |
| P0 | Sessions réelles, rythme, difficulté, plaisir | plus tard |
| P1 | Pas de temps fixe pour la simulation : une journée donne le même résultat à 30 et à 144 images par seconde | plus tard — change les résultats, à faire avec l’équilibrage |

## Horizon, hors étapes proches

Ces idées restent dans le cadrage. Elles n’entrent pas dans l’étape 1.

- Ères après le néolithique, jusqu’à la Lune — cadre dans le GDD, jeu plus tard
- Combat de masse, diplomatie, carte galactique
- Mode à deux : même carte, commerce, émigration et immigration, première colonie lunaire — nommé dans le GDD, règles plus tard
- Victoire contre d’autres joueurs comme objectif principal du solo
- Arbre technologique complet — premier jet dans le GDD ; arbre de culture écarté
- Assets finaux de toutes les ères
