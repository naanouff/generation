# Navmesh — déplacement des habitants

La maquette DA est validée. Les six habitants marchent au hasard sur le navmesh du camp, s’arrêtent, puis repartent. `NMH-6` est validé, jour et nuit. L’atelier peut afficher le navmesh, la vision, les waypoints et l’emprise au sol. Le rayon de corps, les virages en Bézier, le regard de tête borné, l’écart des huttes, pierres et buissons, le pas dans l’axe du corps, la transition marche / idle, l’écart entre habitants, le déblocage des parcours, le replacement hors mesh, le demi-tour face à face, l’écart entre chemins, le pas qui reste sur le mesh, le pli de l’herbe sous les pieds et le plan de marche hors thread principal sont posés.

Ce déplacement sert la relecture du lieu : un petit groupe vivant dans le camp. La maquette reste hors boucle de jeu, hors affectation, hors HUD.

![Habitants dans le camp](ingame/01-gestion-jour.jpg)

Sprint : [sprint-navmesh-habitants.md](sprint-navmesh-habitants.md).  
Cadrage : [../cadrage.md](../cadrage.md).  
Habitants : [sprint-maquette-da.md](sprint-maquette-da.md).

## Ce que le plan garde

- Six corps types, idle retargeté, échelles adolescent et enfant.
- Camp, feu, huttes, stocks, sol, herbe, lumière, caméra, atelier.
- w3dts uniquement.
- Maquette non jouable.

## Partage moteur

Le [cadrage](../cadrage.md) fixe déjà les gens dans l’espace : navmesh pour les trajets, agents pour suivre le chemin.

- [`@naanouff/w3dts-navmesh`](https://www.npmjs.com/package/@naanouff/w3dts-navmesh) `0.0.20` : `TriangleNavMesh`, `NavMeshSurfaceComponent`, `NavMeshRegistry`, `createNavMeshSystem`. `findPath` rend les waypoints.
- [`@naanouff/w3dts-ai-agents`](https://www.npmjs.com/package/@naanouff/w3dts-ai-agents) `0.0.21` : `NavAgentComponent`. Le suivi moteur pose les waypoints au centre des triangles ; le camp suit le chemin lissé.
- [`@naanouff/w3dts-animation`](https://www.npmjs.com/package/@naanouff/w3dts-animation) `0.0.15` : `AnimationMixer`, déjà tiré par le core `0.0.38`.

Les versions suivent le socle actuel. Le jeu consomme le moteur.

Le FSM de patrouille, la vision et le ramassage d’`ai-agents` restent hors de ce plan. Le snap vertical physique aussi : le heightfield suffit.

## Comportement visé

Les six habitants partent de leur pose actuelle dans `CAMP.inhabitants`. Chacun tire un point au hasard sur la zone marchable du camp, suit le chemin, s’arrête un instant, puis repart.

Zone marchable : pad du village, rayon d’environ 16 m. Hors mesh : eau, cœur du foyer, huttes, stocks, grosses pierres, buissons du pad. Ces trous sont élargis du rayon de corps `0,49 m`. Les emprises des huttes et des stocks suivent les GLB. Les pierres sont exclues à leur pose réelle. Un triangle n’entre que si ses sommets et son centroïde sont marchables. La grille du pad est à `0,25 m`, pour garder les couloirs après cet élargissement.

Pendant la marche : clip `Walking`, déjà présent sur les six GLB, joué en place. À l’arrêt : `Short_Breathe_and_Look_Around`. Les deux clips se mélangent sur environ 0,28 s. Le chemin des centres de triangles est tendu par ligne de vue, puis les virages s’arrondissent en Bézier. Le corps tourne vers l’avant de ce chemin, et n’avance que lorsqu’il est dans cette direction. La tête et le cou prennent l’écart de regard, bornés pour ne pas casser le cou. Les pieds restent sur le heightfield, avec le même enfoncement que `characterPlacement`. Si une route manque, l’habitant reprend une destination après la pause.

Deux habitants ne se traversent pas : après le suivi, leurs poses s’écartent d’un diamètre de corps, `0,98 m`, en restant sur le mesh. Un marcheur ne marche pas dans un voisin : il contourne, ou le groupe tassé se disperse pour reprendre la route. Lorsque deux marcheurs se font face, l’un des deux fait demi-tour et recule. Deux chemins restent à au moins deux rayons d’emprise, `0,98 m`. Si le pas droit vers le waypoint quitte le mesh, le marcheur contourne et reprend sa route. Dans la prairie, l’herbe se plie et s’abaisse sous les pieds, la racine restant plantée. La terre du camp n’a pas d’herbe. Le clip `Running` reste hors de ce jet ; le pli suit la pose.

Si un écart pousse un habitant hors du navmesh, un gestionnaire voit tous les corps et repose le fautif sur la case valide la plus proche.

Le tirage de destination, `findPath`, le lissage et les virages en Bézier tournent dans un worker. Le thread principal garde le pas, l’écart entre corps, le replacement sur le mesh, le sol et le pli d’herbe. Un seul worker suffit pour six habitants. Tant que la route n’est pas revenue, l’habitant attend ; une réponse trop ancienne est ignorée.

Vitesse autour de 1,3 m/s, pour coller au clip d’environ 1 s. Le clip n’a pas de root motion.

Hors de ce premier jet : marche dans toute la vallée, clip `Running`, métiers simulés.

Pour relire la marche, l’atelier propose quatre cases Debug, coupées au premier chargement : Navmesh (surface bleue bordée, relevée de 12 cm), Vision (cône jaune, 6 m, demi-ouverture 55°), Waypoints (chemin orange restant), Emprise (cercle rose du rayon de corps).

Plus tard : raccourcir la vision sous la pluie, le brouillard ou la neige, et la nuit.

## Blocages

L’auteur a constaté des marcheurs bloqués par un habitant à l’arrêt sur leur chemin. Le garde-fou de progrès, le replan, la pause retenue et le recul borné sont posés. `NMH-30` est validé.

```mermaid
flowchart LR
  planA["A planifie à 0,98 m de B"] --> drift["B dérive : évitement, écart, arrivée à 0,18 m"]
  drift --> blockA["l'évitement rend à A sa propre position"]
  blockA --> noReplan["A garde son chemin, sans replan"]
  blockA --> bFail["B ne trouve aucune sortie, plan vide"]
  bFail --> pause["B attend 1,4 s puis réessaie"]
  pause --> bFail
```

Constat dans le code :

- L’écart de chemin (`PATH_CLEARANCE`) vaut la distance d’évitement (`AGENT_SEPARATION`, `0,98 m`). Il n’y a aucune marge : quelques centimètres de dérive après le plan rendent le chemin de A impraticable.
- Le suivi ne voit pas qu’un marcheur n’avance plus. Il ne replanifie qu’à la fin du chemin.
- B se tient dans le chemin réservé de A. Toute sortie doit s’en éloigner strictement, donc le plan de B échoue en boucle. Les deux se bloquent.
- Un habitant prêt à repartir, retenu parce qu’un autre plan est en cours, relance une pause complète de 1,4 s.
- Celui qui cède dans un face-à-face recule sans limite de temps, même contre une hutte ou le bord du mesh.

Correction retenue, la plus simple :

- **Garde-fou de progrès.** Un marcheur qui ne se rapproche pas de son waypoint d’au moins `0,05 m` pendant environ 2 s abandonne son chemin. Il redemande un plan tout de suite, sans pause, avec la position des autres comme réserve. Le délai dépasse un pivot sur place.
- **Pause retenue.** Un habitant prêt mais retenu reste prêt, sans relancer sa pause.
- **Recul borné.** Le recul du face-à-face s’arrête après `2,5 s`, le temps du demi-tour puis de quelques pas, ou dès que le pas arrière est refusé. L’habitant reprend son chemin. S’il reste coincé, le garde-fou prend le relais.

Écartés pour l’instant : élargir `PATH_CLEARANCE`, un plan de secours qui ignore les réserves, un évitement par vitesses (RVO / ORCA). Ils sont rangés dans les [idées](../idees.md) si le garde-fou ne suffit pas.

## Architecture

```mermaid
flowchart TD
  heightfield[ValleyHeightfield]
  bake[BakeNavMeshCamp]
  surface[NavMeshSurfaceComponent]
  registry[NavMeshRegistry]
  wander[WanderSystem]
  planner[CampNavPlannerWorker]
  follow[CampFollowSmoothed]
  separate[BodySeparation]
  guard[PlacementGuard]
  pose[FaceGroundClip]
  trample[GrassTrample]
  look[HeadNeckLook]
  heightfield --> bake
  bake --> surface
  surface --> registry
  bake --> planner
  wander --> planner
  planner --> follow
  registry --> separate
  follow --> separate
  separate --> guard
  guard --> pose
  pose --> trample
  pose --> look
```

Le mesh navmesh est un buffer XYZ compact, stride 3. Le mesh terrain actuel est en stride 20 : `TriangleNavMesh` reçoit un bake dédié.

Grille du pad, pas d’environ 0,25 m. Un triangle entre si ses trois sommets et son centroïde sont marchables, pour que le mesh ne déborde plus dans les trous. `findTriangleContainingXZ` parcourt les triangles : cette emprise reste légère.

Les systèmes nav se posent en tête du scheduler (`prependSystems`) après `engine.start`, pour que le déplacement précède la passe de transforms. `addFeatureSystem` tourne après cette passe dans le builder actuel.

Le lecteur glTF joue `clips[0]` et ignore `activeClipIndex`. Pour changer d’allure, on remplace le `AnimationMixer` du `GltfAnimationPlayerComponent`.

Aujourd’hui les corps hors homme adulte ne reçoivent que l’idle retargeté. Leurs clips `Walking` natifs reviennent dans le lecteur, avec l’idle.

## Fichiers

```text
src/mocup/blockout/valleyNavMesh.ts
src/mocup/blockout/inhabitantWander.ts
src/mocup/blockout/navPath.ts
src/mocup/blockout/inhabitantLook.ts
src/mocup/blockout/inhabitantGait.ts
src/mocup/blockout/inhabitantSeparation.ts
src/mocup/blockout/inhabitantAvoidance.ts
src/mocup/blockout/inhabitantPlacementGuard.ts
src/mocup/blockout/inhabitantFacing.ts
src/mocup/blockout/inhabitantStall.ts
src/mocup/blockout/pathClearance.ts
src/mocup/blockout/grassTrample.ts
src/mocup/blockout/campNavPlanner.ts
src/mocup/campNavPlannerClient.ts
src/mocup/navWorker.ts
src/mocup/blockout/inhabitantModels.ts
src/mocup/blockout/inhabitants.ts
src/mocup/ValleyProject.ts
src/mocup/navDebug.ts
src/mocup/navRuntime.ts
src/main.ts
tests/valleyNavMesh.test.ts
tests/inhabitantWander.test.ts
tests/navPath.test.ts
tests/inhabitantLook.test.ts
tests/inhabitantGait.test.ts
tests/inhabitantSeparation.test.ts
tests/inhabitantAvoidance.test.ts
tests/inhabitantPlacementGuard.test.ts
tests/inhabitantFacing.test.ts
tests/inhabitantStall.test.ts
tests/inhabitantMeshStep.test.ts
tests/pathClearance.test.ts
tests/grassTrample.test.ts
tests/campNavPlanner.test.ts
tests/campNavPlannerClient.test.ts
tests/valleyGroundFunctions.test.ts
tests/inhabitantModel.test.ts
tests/navDebug.test.ts
tests/mockupSettings.test.ts
```

`valleyNavMesh.ts` bake la zone marchable, élargie du rayon de corps. `inhabitantWander.ts` tient la pause et lit l’arrivée. `campNavPlanner.ts` tire une destination et construit le chemin. `navWorker.ts` le fait hors du thread principal. `navPath.ts` tend le chemin. `inhabitantLook.ts` borne le regard de tête et de cou. `inhabitantGait.ts` n’avance que dans l’axe du corps, et mélange marche et idle. `inhabitantSeparation.ts` écarte deux corps trop proches. `inhabitantAvoidance.ts` fait céder ou contourner un voisin. `inhabitantPlacementGuard.ts` ramène un corps hors mesh sur la case valide la plus proche. `inhabitantFacing.ts` fait faire demi-tour à l’un des habitants qui se font face. `inhabitantStall.ts` repère un marcheur qui n’avance plus. `pathClearance.ts` garde deux chemins à deux rayons d’emprise. `grassTrample.ts` plie l’herbe sous les pieds. Le RNG est injectable pour les tests.

## TDD

Tests d’abord, en anglais, sans GPU :

- un point d’eau, le foyer, une hutte et un stock sont hors mesh ; un point de terre du camp est dedans ;
- les six poses actuelles de `CAMP.inhabitants` tombent sur le mesh ;
- un chemin entre deux poses du camp reste sur le mesh et contourne l’eau ;
- à l’arrivée, le wander tire une autre destination marchable, distincte de la pose courante ;
- le lecteur d’un corps hors homme adulte contient `Walking` et l’idle retargeté ;
- le budget de 4 à 6 habitants tient toujours ;
- les waypoints restants partent de l’agent ; le cône de vision s’ouvre devant lui ; le navmesh se montre en un seul mesh, relevé de 12 cm ;
- navmesh, vision, waypoints et emprise restent masqués par défaut, et un aller-retour les garde ;
- le cercle d’emprise a le rayon de corps ;
- un chemin de camp arrondit ses virages et reste sur le mesh ;
- une route absente redemande une destination ;
- huttes, grosses pierres posées et buissons du camp restent hors mesh ;
- un point à 1,40 m du centre d’une hutte, et un point à 0,60 m du tas de bûches, restent hors mesh une fois le rayon de corps pris en compte ;
- les six poses restent marchables après cet élargissement ;
- un chemin de camp lissé garde moins de virages brusques que les centres de triangles, et reste sur le mesh ;
- le regard se partage entre le cou et la tête, sans dépasser les bornes ;
- le rayon de corps est entre 50 % et 100 % plus large que `0,28 m` ;
- un agent tourné à l’opposé du prochain pas reste sur place et pivote, puis avance une fois aligné ;
- le mélange marche / idle monte à l’amorce et descend à l’arrêt ;
- deux habitants trop proches s’écartent d’un diamètre de corps, y compris dans un couloir étroit ;
- un brin proche d’un pied se plie et s’abaisse, un brin lointain reste droit ;
- un chemin de camp planifié entre deux poses reste sur le mesh ;
- une destination absente tire un point marchable et un chemin vers lui ;
- seule la dernière réponse de plan d’un habitant est gardée ;
- une route encore en cours n’est pas une arrivée ;
- deux habitants face à face se croisent sans se bloquer ;
- un groupe tassé près du foyer reprend ses routes de camp ;
- un habitant poussé hors mesh revient sur la case valide la plus proche ;
- deux marcheurs qui se font face : l’un des deux fait demi-tour ;
- deux chemins restent à au moins deux rayons d’emprise ;
- un marcheur dont le pas droit quitte le mesh reprend sa route ;
- un marcheur bloqué par un habitant à l’arrêt sur son chemin replanifie ;
- un habitant prêt, retenu par un autre plan, ne relance pas sa pause ;
- le recul du face-à-face s’arrête après sa durée maximale, ou contre un obstacle.

La lecture visuelle se fait dans le navigateur : vue de gestion et zoom camp, jour et nuit.
