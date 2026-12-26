# Sprint — Navmesh habitants (`NMH`)

**Statut :** plan et sprint prêts, implémentation à venir  
**Date :** 2026-12-25  
**Branche :** `feature/etape-1-navmesh-habitants`  
**Étape :** 1

Plan : [navmesh-habitants.md](navmesh-habitants.md).  
Spécification : [../etape-1.md](../etape-1.md).  
Dossier des maquettes : [README.md](README.md).  
Sprint blockout : [sprint-maquette-da.md](sprint-maquette-da.md).

En cas de divergence : [../etape-1.md](../etape-1.md) > [navmesh-habitants.md](navmesh-habitants.md) > ce sprint > le code.

## Objectif

Faire marcher les six habitants du camp sur le navmesh w3dts, chacun vers un point tiré au hasard, puis une pause, puis un autre point. Le groupe reste lisible en vue de gestion.

La maquette reste non jouable. Pas d’affectation, pas de métier simulé, pas de HUD.

Critère de sortie : en vue de gestion et au zoom camp, jour et nuit, on voit un petit groupe qui se déplace dans le camp, hors de l’eau et hors des huttes, puis s’arrête en idle.

## Socle

La maquette w3dts existe. `pnpm dev` l’ouvre.

Paquets à ajouter, alignés sur le core `0.0.38` :

- `@naanouff/w3dts-navmesh` `0.0.20`
- `@naanouff/w3dts-ai-agents` `0.0.21`
- `@naanouff/w3dts-animation` `0.0.15`

Pas de React. Pas de physique de colonie.

Fichiers prévus :

```text
package.json
src/main.ts
src/mocup/ValleyProject.ts
src/mocup/blockout/valleyNavMesh.ts
src/mocup/blockout/inhabitantWander.ts
src/mocup/blockout/inhabitantModels.ts
src/mocup/blockout/inhabitants.ts
tests/valleyNavMesh.test.ts
tests/inhabitantWander.test.ts
tests/inhabitantModel.test.ts
tests/layout.test.ts
```

`valleyNavMesh.ts` porte le contrat marchable. `inhabitantWander.ts` porte le tirage et la pause. Les agents suivent le chemin via `createNavAgentSystem`.

## TDD

Hors TDD : dosage visuel de la vitesse, durée de pause, largeur des trous autour des huttes. Ces lectures se font dans le navigateur.

Sous TDD, tests en anglais, d’abord rouges :

- un point d’eau, le foyer, une hutte et un stock sont hors mesh ;
- un point de terre du camp est sur le mesh ;
- les six poses de `CAMP.inhabitants` sont sur le mesh ;
- un chemin entre deux poses du camp reste sur le mesh et contourne l’eau ;
- à l’arrivée, le wander tire une autre destination marchable, distincte de la pose courante ;
- le lecteur d’un corps hors homme adulte contient `Walking` et l’idle retargeté ;
- le camp garde 4 à 6 habitants.

Pas de test GPU.

## Tickets

| Id | Titre | Dépend | Statut |
| -- | ----- | ------ | ------ |
| **NMH-0** | Consigne plan, sprint, index | — | ✅ |
| **NMH-1** | Paquets navmesh, agents, animation | NMH-0 | à faire |
| **NMH-2** | Bake du navmesh du camp | NMH-1 | à faire |
| **NMH-3** | Agents : suivi de chemin | NMH-2 | à faire |
| **NMH-4** | Destinations aléatoires et pause | NMH-3 | à faire |
| **NMH-5** | Clip `Walking`, yaw, collage au sol | NMH-4 | à faire |
| **NMH-6** | Relecture navigateur, jour et nuit | NMH-5 | auteur |

## Détail

### NMH-0 — Consigne

- [x] Plan navmesh habitants
- [x] Ce sprint
- [x] Index documentation, maquettes, journal, idées

### NMH-1 — Paquets

- Ajouter `w3dts-navmesh` `0.0.20`, `w3dts-ai-agents` `0.0.21`, `w3dts-animation` `0.0.15`.
- Garder l’override `@naanouff/w3dts-core` `0.0.38`.
- `pnpm test` et `pnpm check` restent verts.

### NMH-2 — Bake

- Buffer XYZ stride 3, indices de triangles, depuis le heightfield.
- Pad du village, pas d’environ 0,5 m.
- Hors mesh : eau, foyer, huttes, stocks, gros rochers du camp.
- Les six poses actuelles restent sur le mesh.
- Un chemin de camp contourne l’eau.
- Surface `NavMeshSurfaceComponent` posée après le bake de vallée.

### NMH-3 — Agents

- `NavMeshRegistry`, `createNavMeshSystem`, `createNavAgentSystem` sans snap physique.
- Un `NavAgentComponent` par racine d’habitant.
- Systèmes en tête du scheduler, après `engine.start`.
- Vitesse autour de 1,3 m/s.

### NMH-4 — Wander

- Destination au hasard sur le mesh, distincte de la pose courante.
- À l’arrivée : pause, puis nouvelle destination.
- RNG injectable.
- Les habitants restent dans le camp.

### NMH-5 — Allure

- `Walking` pendant la marche, idle à l’arrêt.
- Remplacer le `AnimationMixer` : le lecteur ignore `activeClipIndex`.
- Remettre le `Walking` natif des corps hors homme adulte, avec l’idle retargeté.
- Yaw selon la direction du pas.
- Y collé au heightfield, même enfoncement que `characterPlacement`.

### NMH-6 — Relecture

Ouvrir la maquette dans le navigateur, jour puis nuit, vue de gestion puis zoom camp.

La passe tient si :

- les six habitants marchent, s’arrêtent, puis repartent ;
- ils restent dans le camp, hors de l’eau et hors des huttes ;
- la marche lit `Walking`, l’arrêt relit l’idle ;
- le camp reste lisible, sans HUD de jeu ;
- on a encore envie de poser les yeux sur le lieu.

L’auteur tranche `NMH-6`. L’étape 2 attend d’être ouverte.

## Hors sprint

- Marche dans toute la vallée.
- Évitement entre habitants.
- Clip `Running`.
- Overlay de debug navmesh.
- FSM de patrouille, vision, ramassage.
- Physique verticale, physique de colonie.
- Métiers simulés, affectation, boucle jouable.
- Étape 2.

## Ordre d’exécution

1. NMH-1, les paquets.
2. NMH-2, le mesh marchable, tests d’abord.
3. NMH-3, le suivi de chemin.
4. NMH-4, le hasard et la pause.
5. NMH-5, l’allure, le yaw, le sol.
6. NMH-6, relecture auteur.

On s’arrête à NMH-6. Pas d’étape 2 dans ce sprint.
