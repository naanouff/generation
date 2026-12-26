# Navmesh — déplacement des habitants

La maquette DA est validée. Les six habitants restent à leur pose de camp et jouent l’idle. L’auteur demande d’exploiter le navmesh w3dts pour le déplacement, en commençant par une marche aléatoire.

Ce déplacement sert la relecture du lieu : un petit groupe vivant dans le camp. La maquette reste hors boucle de jeu, hors affectation, hors HUD.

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
- [`@naanouff/w3dts-ai-agents`](https://www.npmjs.com/package/@naanouff/w3dts-ai-agents) `0.0.21` : `NavAgentComponent`, `createNavAgentSystem`. Le suivi de waypoints reste dans ce paquet.
- [`@naanouff/w3dts-animation`](https://www.npmjs.com/package/@naanouff/w3dts-animation) `0.0.15` : `AnimationMixer`, déjà tiré par le core `0.0.38`.

Les versions suivent le socle actuel. Le jeu consomme le moteur.

Le FSM de patrouille, la vision et le ramassage d’`ai-agents` restent hors de ce plan. Le snap vertical physique aussi : le heightfield suffit.

## Comportement visé

Les six habitants partent de leur pose actuelle dans `CAMP.inhabitants`. Chacun tire un point au hasard sur la zone marchable du camp, suit le chemin, s’arrête un instant, puis repart.

Zone marchable : pad du village, rayon d’environ 16 m. Hors mesh : eau, cœur du foyer, huttes, stocks, gros rochers du camp.

Pendant la marche : clip `Walking`, déjà présent sur les six GLB, joué en place. À l’arrêt : `Short_Breathe_and_Look_Around`. Le yaw suit la direction du pas. Les pieds restent sur le heightfield, avec le même enfoncement que `characterPlacement`.

Vitesse autour de 1,3 m/s, pour coller au clip d’environ 1 s. Le clip n’a pas de root motion.

Hors de ce premier jet : marche dans toute la vallée, évitement entre habitants, clip `Running`, overlay de debug navmesh, métiers simulés.

## Architecture

```mermaid
flowchart TD
  heightfield[ValleyHeightfield]
  bake[BakeNavMeshCamp]
  surface[NavMeshSurfaceComponent]
  registry[NavMeshRegistry]
  wander[WanderSystem]
  agent[NavAgentSystem]
  pose[FaceGroundClip]
  heightfield --> bake
  bake --> surface
  surface --> registry
  wander --> agent
  registry --> agent
  agent --> pose
```

Le mesh navmesh est un buffer XYZ compact, stride 3. Le mesh terrain actuel est en stride 20 : `TriangleNavMesh` reçoit un bake dédié.

Grille du pad, pas d’environ 0,5 m. Un triangle n’entre que si ses trois sommets sont marchables. `findTriangleContainingXZ` parcourt les triangles : cette emprise reste légère.

Les systèmes nav se posent en tête du scheduler (`prependSystems`) après `engine.start`, pour que le déplacement précède la passe de transforms. `addFeatureSystem` tourne après cette passe dans le builder actuel.

Le lecteur glTF joue `clips[0]` et ignore `activeClipIndex`. Pour changer d’allure, on remplace le `AnimationMixer` du `GltfAnimationPlayerComponent`.

Aujourd’hui les corps hors homme adulte ne reçoivent que l’idle retargeté. Leurs clips `Walking` natifs reviennent dans le lecteur, avec l’idle.

## Fichiers

```text
src/mocup/blockout/valleyNavMesh.ts
src/mocup/blockout/inhabitantWander.ts
src/mocup/blockout/inhabitantModels.ts
src/mocup/blockout/inhabitants.ts
src/mocup/ValleyProject.ts
src/main.ts
tests/valleyNavMesh.test.ts
tests/inhabitantWander.test.ts
tests/inhabitantModel.test.ts
```

`valleyNavMesh.ts` bake la zone marchable. `inhabitantWander.ts` tire une destination, tient la pause, lit l’arrivée. Le RNG est injectable pour les tests.

## TDD

Tests d’abord, en anglais, sans GPU :

- un point d’eau, le foyer, une hutte et un stock sont hors mesh ; un point de terre du camp est dedans ;
- les six poses actuelles de `CAMP.inhabitants` tombent sur le mesh ;
- un chemin entre deux poses du camp reste sur le mesh et contourne l’eau ;
- à l’arrivée, le wander tire une autre destination marchable, distincte de la pose courante ;
- le lecteur d’un corps hors homme adulte contient `Walking` et l’idle retargeté ;
- le budget de 4 à 6 habitants tient toujours.

La lecture visuelle se fait dans le navigateur : vue de gestion et zoom camp, jour et nuit.
