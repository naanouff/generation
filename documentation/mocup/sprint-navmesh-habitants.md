# Sprint — Navmesh habitants (`NMH`)

**Statut :** `NMH-1` à `NMH-30` validés  
**Date :** 2026-12-26  
**Branche :** `feature/etape-1-navmesh-habitants` ; correctif des blocages sur `fix/habitants-blocage`  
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
src/mocup/navDebug.ts
src/mocup/navRuntime.ts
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
src/mocup/blockout/meadowScatter.ts
src/mocup/blockout/valleyTrees.ts
src/mocup/blockout/inhabitantModels.ts
src/mocup/blockout/inhabitants.ts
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
tests/layout.test.ts
```

`valleyNavMesh.ts` porte le contrat marchable, élargi du rayon de corps. `inhabitantWander.ts` porte le tirage et la pause. `navPath.ts` tend le chemin. `inhabitantLook.ts` borne le regard de tête et de cou. `inhabitantGait.ts` n’avance que dans l’axe du corps, et mélange marche et idle. `inhabitantSeparation.ts` écarte deux corps trop proches. `inhabitantAvoidance.ts` fait céder ou contourner un voisin. `inhabitantPlacementGuard.ts` ramène un corps hors mesh sur la case valide la plus proche. `inhabitantFacing.ts` fait faire demi-tour à l’un des habitants qui se font face. `pathClearance.ts` garde deux chemins à deux rayons d’emprise. `grassTrample.ts` plie l’herbe sous les pieds. `campNavPlanner.ts` tire la destination et construit le chemin. Un worker le fait hors du thread principal.

## TDD

Hors TDD : dosage visuel de la vitesse, durée de pause, largeur des trous autour des huttes. Ces lectures se font dans le navigateur.

Sous TDD, tests en anglais, d’abord rouges :

- un point d’eau, le foyer, une hutte et un stock sont hors mesh ;
- un point de terre du camp est sur le mesh ;
- les six poses de `CAMP.inhabitants` sont sur le mesh ;
- un chemin entre deux poses du camp reste sur le mesh et contourne l’eau ;
- à l’arrivée, le wander tire une autre destination marchable, distincte de la pose courante ;
- le lecteur d’un corps hors homme adulte contient `Walking` et l’idle retargeté ;
- le camp garde 4 à 6 habitants ;
- waypoints restants, cône de vision, arêtes du navmesh relevées ; overlays masqués par défaut ;
- un point à 1,40 m du centre d’une hutte, et un point à 0,60 m du tas de bûches, restent hors mesh une fois le rayon de corps pris en compte ;
- les six poses restent marchables après cet élargissement ;
- un chemin de camp lissé garde moins de virages brusques que les centres de triangles, et reste sur le mesh ;
- le regard se partage entre le cou et la tête, sans dépasser les bornes ;
- l’emprise au sol de l’agent est un cercle du rayon de corps ;
- un chemin de camp arrondit ses virages et reste sur le mesh ;
- une route absente redemande une destination ;
- les emprises des huttes, les grosses pierres posées et les buissons du camp restent hors mesh ;
- le rayon de corps est entre 50 % et 100 % plus large que `0,28 m` ;
- un agent tourné à l’opposé du prochain pas reste sur place et pivote ;
- une fois aligné, il avance ;
- le mélange marche / idle monte à l’amorce et descend à l’arrêt ;
- deux habitants trop proches s’écartent d’un diamètre de corps, y compris dans un couloir étroit ;
- un brin proche d’un pied se plie et s’abaisse, un brin lointain reste droit ;
- un chemin de camp planifié entre deux poses reste sur le mesh ;
- une destination absente tire un point marchable et un chemin vers lui ;
- seule la dernière réponse de plan d’un habitant est gardée ;
- une route encore en cours n’est pas une arrivée ;
- deux habitants face à face se croisent sans se bloquer ;
- un marcheur dépasse un voisin à l’arrêt et atteint l’autre côté ;
- un groupe tassé se disperse et reprend chaque destination ;
- cinq habitants coincés près du foyer reprennent leurs routes de camp ;
- deux habitants bloqués près du tas de bûches reprennent la marche ;
- un habitant déjà sur une case valide y reste ;
- un habitant poussé dans le foyer, une hutte ou un stock revient sur la case valide la plus proche ;
- deux marcheurs qui se font face : l’un des deux fait demi-tour ;
- dans un couloir trop étroit pour se croiser, celui qui cède recule après le demi-tour ;
- deux chemins restent à au moins deux rayons d’emprise l’un de l’autre ;
- une destination de flânerie ne se pose pas sur un chemin déjà réservé ;
- un marcheur dont le pas droit vers le waypoint quitte le mesh continue d’avancer ;
- `flags an agent that makes no progress toward its waypoint` ;
- `does not flag an agent turning in place briefly` ;
- `resets when the waypoint advances` ;
- `replans a walker blocked by an idle inhabitant on its path` ;
- `keeps an agent ready to pick while another plan is pending` ;
- `ends a yield after the maximum duration` ;
- `ends a yield when the back step is blocked`.

Pas de test GPU. Le dosage du pli d’herbe se lit dans le navigateur.

## Tickets

| Id | Titre | Dépend | Statut |
| -- | ----- | ------ | ------ |
| **NMH-0** | Consigne plan, sprint, index | — | ✅ |
| **NMH-1** | Paquets navmesh, agents, animation | NMH-0 | ✅ |
| **NMH-2** | Bake du navmesh du camp | NMH-1 | ✅ |
| **NMH-3** | Agents : suivi de chemin | NMH-2 | ✅ |
| **NMH-4** | Destinations aléatoires et pause | NMH-3 | ✅ |
| **NMH-5** | Clip `Walking`, yaw, collage au sol | NMH-4 | ✅ |
| **NMH-6** | Relecture navigateur, jour et nuit | NMH-5, NMH-8 à NMH-25 | ✅ |
| **NMH-7** | Atelier : navmesh, vision, waypoints | NMH-5 | ✅ |
| **NMH-8** | Rayon de corps et trous élargis | NMH-5 | ✅ |
| **NMH-9** | Courbe de marche lissée | NMH-8 | ✅ |
| **NMH-10** | Regard de tête et de cou, borné | NMH-9 | ✅ |
| **NMH-11** | Debug : cercle d’emprise au sol | NMH-8 | ✅ |
| **NMH-12** | Virages en Bézier | NMH-9 | ✅ |
| **NMH-13** | Relancer la marche si la route manque | NMH-4 | ✅ |
| **NMH-14** | Écarter huttes, grosses pierres, buissons | NMH-8 | ✅ |
| **NMH-15** | Emprise au sol élargie | NMH-14 | ✅ |
| **NMH-16** | Marcher seulement dans l’axe du corps | NMH-12 | ✅ |
| **NMH-17** | Transition marche / idle | NMH-5 | ✅ |
| **NMH-18** | Deux habitants ne se traversent pas | NMH-15 | ✅ |
| **NMH-19** | L’herbe plie sous les pieds | NMH-5 | ✅ |
| **NMH-20** | Plan de marche hors thread principal | NMH-4 | ✅ |
| **NMH-21** | Débloquer un parcours coincé entre habitants | NMH-18 | ✅ |
| **NMH-22** | Restaurer un habitant poussé hors du navmesh | NMH-18 | ✅ |
| **NMH-23** | Faire demi-tour quand deux habitants se font face | NMH-21 | ✅ |
| **NMH-24** | Deux chemins restent à deux rayons d’emprise | NMH-20 | ✅ |
| **NMH-25** | Reprendre la marche quand le pas quitte le mesh | NMH-21 | ✅ |
| **NMH-26** | Garde-fou de progrès : repérer un marcheur qui n’avance plus | NMH-25 | ✅ |
| **NMH-27** | Replanifier un marcheur bloqué par un habitant à l’arrêt | NMH-26 | ✅ |
| **NMH-28** | Ne pas relancer la pause d’un habitant retenu | NMH-24 | ✅ |
| **NMH-29** | Borner le recul du face-à-face | NMH-23, NMH-26 | ✅ |
| **NMH-30** | Relecture navigateur des blocages | NMH-26 à NMH-29 | ✅ |

## Détail

### NMH-0 — Consigne

- [x] Plan navmesh habitants
- [x] Ce sprint
- [x] Index documentation, maquettes, journal, idées

### NMH-1 — Paquets

- [x] Ajouter `w3dts-navmesh` `0.0.20`, `w3dts-ai-agents` `0.0.21`, `w3dts-animation` `0.0.15`.
- [x] Garder l’override `@naanouff/w3dts-core` `0.0.38`.
- [x] `pnpm test` et `pnpm check` restent verts.

### NMH-2 — Bake

- [x] Buffer XYZ stride 3, indices de triangles, depuis le heightfield.
- [x] Pad du village, pas d’environ 0,5 m, puis 0,25 m en `NMH-15`.
- [x] Hors mesh : eau, foyer, huttes, stocks, gros rochers du camp.
- [x] Les six poses actuelles restent sur le mesh.
- [x] Un chemin de camp contourne l’eau.
- [x] Surface `NavMeshSurfaceComponent` posée après le bake de vallée.

Un triangle entre si son centroïde est marchable, pour que les poses près d’un stock restent sur le mesh.

### NMH-3 — Agents

- [x] `NavMeshRegistry`, `createNavMeshSystem`. Le suivi de `createNavAgentSystem` a été remplacé en `NMH-9` par le suivi du chemin lissé. Pas de snap physique.
- [x] Un `NavAgentComponent` par racine d’habitant.
- [x] Systèmes en tête du scheduler, après `engine.start`.
- [x] Vitesse autour de 1,3 m/s.

### NMH-4 — Wander

- [x] Destination au hasard sur le mesh, distincte de la pose courante.
- [x] À l’arrivée : pause, puis nouvelle destination.
- [x] RNG injectable.
- [x] Les habitants restent dans le camp.

### NMH-5 — Allure

- [x] `Walking` pendant la marche, idle à l’arrêt.
- [x] Remplacer le `AnimationMixer` : le lecteur ignore `activeClipIndex`.
- [x] Remettre le `Walking` natif des corps hors homme adulte, avec l’idle retargeté.
- [x] Yaw selon la direction du pas.
- [x] Y collé au heightfield, même enfoncement que `characterPlacement`.

### NMH-6 — Relecture

Ouvrir la maquette dans le navigateur, jour puis nuit, vue de gestion puis zoom camp.

La passe tient si :

- les six habitants marchent, s’arrêtent, puis repartent ;
- ils restent dans le camp, hors de l’eau, hors des huttes, des grosses pierres et des buissons ;
- la marche suit une courbe lisible, sans zigzag de centres de triangles, avec des virages arrondis ;
- le corps ne se déplace que dans sa direction, sans glisser dans les virages ni au demi-tour ;
- le regard joue sur la tête et le cou, sans casser le cou ;
- la marche lit `Walking`, l’arrêt relit l’idle, avec une transition entre les deux ;
- le camp reste lisible, sans HUD de jeu ;
- on a encore envie de poser les yeux sur le lieu.

L’auteur a validé `NMH-6`, jour et nuit. L’étape 2 attend d’être ouverte.

### NMH-7 — Overlays atelier

L’auteur demande ensuite, dans l’UI atelier, des toggles pour afficher ou cacher le navmesh, les champs de vision des agents et leurs waypoints restants.

- [x] Cases Debug Navmesh, Vision, Waypoints, coupées au premier chargement.
- [x] Persist `tison.mocup.atelier`.
- [x] Fil bleu du mesh, relevé de 8 cm.
- [x] Cônes jaunes et chemins orange restants.
- [x] Tests des réglages, des waypoints, du cône et des arêtes.

### NMH-8 — Rayon de corps

L’auteur note que les agents n’ont pas de rayon, et peuvent entrer dans les volumes exclus du navmesh.

- [x] Rayon de corps unique pour le camp : `CAMP_AGENT_RADIUS` 0,28 m.
- [x] Trous du foyer, des huttes, des stocks, des rochers, de l’eau et du bord du pad élargis de ce rayon.
- [x] Emprises des stocks calées sur les GLB.
- [x] Les six poses restent sur le mesh. Trois poses ont été décalées pour rester dans la zone marchable.

### NMH-9 — Courbe lissée

L’auteur note un zigzag gauche / droite. `findPath` pose aujourd’hui les waypoints au centre des triangles.

- [x] Chemin tendu par ligne de vue sur le mesh.
- [x] Suivi du chemin lissé, yaw du corps interpolé.
- [x] Les waypoints atelier montrent le chemin restant lissé.

### NMH-10 — Regard de tête

L’auteur note que le regard tourne tout le corps. Il demande de jouer sur la tête, sans casser le cou.

- [x] Pendant la marche, le corps suit la courbe, la tête et le cou prennent l’écart de regard.
- [x] Bornes de lacet sur le cou et la tête.
- [x] Application après le clip, avant la passe de transforms.
- [x] À l’arrêt, le clip `Short_Breathe_and_Look_Around` garde le regard.

### NMH-11 — Emprise au sol

L’auteur demande le dessin debug du cercle d’emprise au sol des agents.

- [x] Case Debug Emprise, coupée au premier chargement.
- [x] Cercle rose du rayon de corps, relevé de 8 cm.
- [x] Persist `tison.mocup.atelier`.

### NMH-12 — Virages en Bézier

L’auteur note que le zigzag a disparu, et demande des Bézier pour les virages.

- [x] Arrondir chaque coin restant par une Bézier quadratique.
- [x] Garder la courbe sur le mesh ; sinon garder le coin.
- [x] Les waypoints atelier suivent la courbe.

### NMH-13 — Marche qui s’arrête

L’auteur note qu’après une certaine période, les agents arrêtent de se déplacer.

- [x] Une route vide compte comme une arrivée, puis une nouvelle destination.
- [x] Un départ hors mesh se recale sur le triangle le plus proche.

### NMH-14 — Huttes, pierres, buissons

L’auteur note encore des collisions avec les huttes, les grosses pierres et les buissons.

- [x] Emprises des huttes calées sur les GLB.
- [x] Grosses pierres exclues à leur pose réelle, avec leur largeur.
- [x] Buissons du pad exclus.
- [x] Un triangle n’entre que si ses trois sommets et son centroïde sont marchables.
- [x] Poses du camp recalées sur le mesh.

### NMH-15 — Emprise élargie

L’auteur demande d’augmenter l’emprise au sol de 50 à 100 %.

- [x] Rayon de corps `0,49 m`, soit 75 % de plus que `0,28 m`.
- [x] Grille du pad à `0,25 m`, pour que les couloirs restent connexes après cet élargissement.
- [x] Une pose d’enfant a été décalée pour rester marchable.

### NMH-16 — Pas dans l’axe

L’auteur note que les agents glissent dans les virages et au demi-tour. Le déplacement ne se fait que lorsque l’agent est dans la direction de son déplacement.

- [x] Le corps pivote d’abord vers l’avant du chemin.
- [x] Le pas n’avance que si l’écart de lacet reste sous environ 18°.
- [x] Pendant le pivot, l’habitant reste sur place.

### NMH-17 — Transition d’allure

L’auteur note l’absence de transition entre marche et idle.

- [x] `Blend1DMixer` du paquet animation mélange `Walking` et l’idle.
- [x] La vitesse de mélange monte à l’amorce du pas et descend à l’arrêt, sur environ 0,28 s.
- [x] Le pivot sur place reste en idle.

### NMH-18 — Pas de traversée

L’auteur demande que deux agents ne puissent pas se traverser.

- [x] Après le suivi de chemin, deux corps trop proches s’écartent d’un diamètre, `0,98 m`.
- [x] Si un côté sort du mesh, l’autre prend tout l’écart.
- [x] Dans un couloir étroit, les corps glissent le long du passage.

### NMH-19 — Herbe sous les pieds

L’auteur demande que l’herbe plie sous les pieds, à la marche comme à la course. Le clip `Running` reste hors sprint ; le pli suit la pose, marche ou arrêt dans l’herbe.

- [x] Six places d’uniformes portent la position des habitants.
- [x] Le vertex de l’herbe écarte et abaisse le brin proche, la racine restant plantée.
- [x] La terre du camp n’a pas d’herbe ; le pli se lit dans la prairie du pad.

### NMH-20 — Plan hors thread principal

L’auteur constate des drops de frame. Le suivi, le lissage et l’arrondi du chemin ne tiennent pas au thread principal.

- [x] Un worker reçoit une copie du mesh et calcule destination, `findPath`, lissage et Bézier.
- [x] Le thread principal ne bloque pas : l’habitant attend la réponse, puis marche.
- [x] Une réponse trop ancienne est ignorée.
- [x] L’écart entre corps reste sur le thread principal, dans la même frame.
- [x] Un seul worker suffit pour six habitants. Sans `Worker`, le même calcul reste local.

### NMH-21 — Parcours débloqué

L’auteur constate encore des blocages de parcours. Les habitants s’empilent près du foyer et du tas de bûches, puis ne reprennent pas leur route.

- [x] Un pas qui entrerait dans un autre corps est refusé ; le marcheur contourne ou attend.
- [x] Un groupe tassé se disperse, y compris près du foyer.
- [x] Deux habitants bloqués près du tas de bûches reprennent la marche.
- [x] L’arrivée se mesure au sol, et un waypoint déjà dépassé est sauté.

### NMH-22 — Replacement sur le mesh

L’auteur demande un gestionnaire d’erreur : un habitant poussé hors du navmesh revient sur la case valide la plus proche.

- [x] Après l’écart entre corps, le gestionnaire voit tous les habitants.
- [x] Un habitant déjà sur le mesh y reste.
- [x] Un habitant hors mesh est reposé sur le point marchable le plus proche, pas sur un centre de triangle lointain.

### NMH-23 — Demi-tour face à face

L’auteur demande que, lorsque deux habitants ou plus se font face, l’un des deux fasse demi-tour.

- [x] Deux marcheurs qui se dirigent l’un vers l’autre sont vus comme un face-à-face.
- [x] Celui dont l’identifiant est le plus haut cède : il pivote, puis recule.
- [x] Un voisin à l’arrêt ne force pas ce demi-tour.
- [x] Dans un couloir trop étroit pour se croiser, le groupe ne reste pas bloqué.

### NMH-24 — Écart entre chemins

L’auteur demande que deux chemins ne puissent pas être plus proches l’un de l’autre que deux rayons d’emprise d’agent.

- [x] L’écart de chemin vaut deux rayons, `0,98 m`.
- [x] Une nouvelle route de camp reste à cet écart d’un chemin déjà réservé.
- [x] Une destination de flânerie ne se pose pas sur un chemin réservé.
- [x] Un plan se calcule à la fois, pour que deux routes neuves ne se croisent pas.

### NMH-25 — Pas hors mesh

Un pas droit vers le waypoint peut quitter le navmesh alors que les deux bouts restent marchables. Le marcheur doit contourner et reprendre sa route.

- [x] Un pas dont le bout quitte le mesh cherche un écart assez large pour rester marchable.
- [x] Le marcheur coincé près du foyer reprend son chemin.

### NMH-26 — Garde-fou de progrès

L’auteur constate encore des marcheurs bloqués par un habitant à l’arrêt sur leur chemin. Diagnostic : [navmesh-habitants.md](navmesh-habitants.md#blocages).

- [x] Module pur `inhabitantStall.ts` : `stepStallWatch(state, { waypointIndex, distance, deltaTime })` rend `{ state, stalled }`.
- [x] Le compteur repart quand le waypoint change, ou quand la distance baisse d’au moins `STALL_PROGRESS`, `0,05 m`.
- [x] `stalled` passe à vrai après `STALL_SECONDS`, environ 2 s, plus long qu’un pivot sur place.
- [x] Tests d’abord, rouges.

### NMH-27 — Replan du marcheur bloqué

- [x] `CampFollow` tient le garde-fou de chaque marcheur.
- [x] Un marcheur `stalled` saute la pause du wander : chemin vidé, plan demandé tout de suite, avec la position des autres comme réserve.
- [x] Test runtime : deux agents, B à l’arrêt sur le chemin de A. Après quelques secondes simulées, A a une nouvelle route et a avancé.

### NMH-28 — Pause retenue

Un habitant prêt (`pickNext`), retenu parce qu’un autre plan est en cours, retombe à `waitRemaining` 0. L’image suivante relance une pause complète de 1,4 s.

- [x] Un état « prêt » distinct, au lieu de lire `waitRemaining <= 0` comme le début d’une pause.
- [x] Test d’abord, rouge.

### NMH-29 — Recul borné

- [x] Le recul du face-à-face s’arrête après `YIELD_MAX_SECONDS`, `2,5 s`, assez pour le demi-tour puis quelques pas.
- [x] Il s’arrête aussi dès que le pas arrière est refusé : hutte, pierre, bord du mesh.
- [x] L’habitant reprend son chemin. S’il reste coincé, `NMH-26` prend le relais.
- [x] Tests d’abord, rouges.

### NMH-30 — Relecture des blocages

Ouvrir la maquette, zoom camp, Debug Waypoints et Emprise. Regarder environ trois minutes.

`tsc` et les 233 tests passent. L’auteur valide la [PR #8](https://github.com/naanouff/generation/pull/8).

La passe tient si :

- [x] aucun marcheur ne reste figé plus de 2 s environ devant un habitant à l’arrêt ;
- [x] les demi-tours restent lisibles, sans recul interminable ;
- [x] les pauses gardent leur durée ;
- [x] `npx vitest run --maxWorkers=2` et `tsc` passent.

## Hors sprint

- Marche dans toute la vallée.
- Clip `Running`.
- FSM de patrouille, vision de jeu, ramassage.
- Vision d’agent selon la météo et l’heure : plus courte sous pluie, brouillard ou neige, plus courte la nuit.
- Physique verticale, physique de colonie.
- Métiers simulés, affectation, boucle jouable.
- Étape 2.

## Ordre d’exécution

1. NMH-1, les paquets.
2. NMH-2, le mesh marchable, tests d’abord.
3. NMH-3, le suivi de chemin.
4. NMH-4, le hasard et la pause.
5. NMH-5, l’allure, le yaw, le sol.
6. NMH-7, overlays atelier, à la demande de l’auteur.
7. NMH-8, le rayon de corps.
8. NMH-9, la courbe lissée.
9. NMH-10, le regard de tête.
10. NMH-11, le cercle d’emprise.
11. NMH-12, les virages en Bézier.
12. NMH-13, la marche qui reprend.
13. NMH-14, huttes, pierres et buissons.
14. NMH-15, l’emprise élargie.
15. NMH-16, le pas dans l’axe.
16. NMH-17, la transition d’allure.
17. NMH-18, l’écart entre habitants.
18. NMH-19, l’herbe sous les pieds.
19. NMH-20, le plan hors thread principal.
20. NMH-21, le déblocage des parcours.
21. NMH-22, le replacement sur le mesh.
22. NMH-23, le demi-tour face à face.
23. NMH-24, l’écart entre chemins.
24. NMH-25, le pas qui reste sur le mesh.
25. NMH-6, relecture auteur, validée.
26. NMH-26, le garde-fou de progrès.
27. NMH-27, le replan du marcheur bloqué.
28. NMH-28, la pause retenue.
29. NMH-29, le recul borné.
30. NMH-30, relecture des blocages, validée.

Pas d’étape 2 dans ce sprint.
