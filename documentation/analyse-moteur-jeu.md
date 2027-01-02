# Analyse du moteur w3dts et du jeu

**Date :** 2027-01-01  
**Version étudiée :** Tison, commit `d39a293` ; w3dts, commit `19a90654` (core 0.0.39)  
**Méthode :** lecture du code par quatre passes parallèles : cœur du moteur, paquets satellites du moteur, simulation et HUD, rendu du jeu. Puis relecture des constats les plus lourds, un par un.

Sprint de correction : [sprint-corrections.md](sprint-corrections.md).

**Ce que ce rapport ne dit pas.** Rien n’a été profilé ni chronométré. Les coûts sont lus dans le code ou mesurés sur les fichiers. Chaque constat porte sa preuve :

- **relu** : les lignes ont été relues après l’audit, le constat tient ;
- **audit** : constat d’une seule passe, à confirmer avant de corriger ;
- **à observer** : le code le permet, l’effet n’a pas été vu à l’écran.

Les chemins du moteur sont donnés depuis `w3dts/packages/`, dans le dépôt du moteur.

## Verdict

**La base est saine.** Le typage passe, les 1 750 tests passent en 41 s, la simulation est pure et ne dépend ni de l’affichage ni du moteur.

**Quatre bugs de comportement** sont à corriger d’abord. Le reste est du coût :

- dans le moteur, du travail refait à chaque image alors que rien n’a changé ;
- dans le jeu, la scène et le HUD recalculés à chaque image, et un chargement lourd.

## Ce qui est bien fait

À ne pas reproposer.

| Côté | Force |
| ---- | ----- |
| Jeu | Simulation pure et immuable, hasard à graine, aucun `Math.random` dans `src/game` |
| Jeu | Pas de temps borné à 0,1 s : pas d’emballement au retour sur l’onglet |
| Jeu | Sauvegarde versionnée, migrations 1 à 16, une partie illisible n’est jamais effacée sans choix du joueur |
| Jeu | Herbe, arbres, rochers, tas et prairie en instances GPU ; survol sans lancer de rayon par image |
| Jeu | Chemins et bake du navmesh dans un worker, réponses périmées rejetées |
| Jeu | Intro chargée à part, cycle de vie des cut scenes propre |
| Moteur | Redimensionnement différé en début d’image, densité de pixels bornée à 2 |
| Moteur | Pipelines compilés sans bloquer, avec cache ; modules de shader cachés par empreinte |
| Moteur | Particules simulées sur le GPU, sans envoi d’instances par image |
| Moteur | Navmesh : index en grille, parcours de segment exact, état de recherche réutilisé |

Déjà traité par d’anciens sprints : grille spatiale du navmesh et écritures du HUD sur changement ([sprint performance boucle](gameplay/sprint-performance-boucle.md)), poids des textures de la maquette ([optimisation](mocup/optimisation.md)).

## Bugs

| # | Constat | Où | Preuve |
| - | ------- | -- | ------ |
| B1 | **Pause puis Espace gèle le jeu sans le dire.** Le bouton pause met `speed` à 0. `togglePause` enlève `paused` et laisse `speed` à 0 : l’horloge reste figée, l’indice de pause disparaît | [runner.ts](../src/game/kernel/runner.ts) l. 79-102, [clock.ts](../src/game/clock.ts) l. 98-103 | relu |
| B2 | **Le `Logger` du moteur n’écrit ni FATAL ni DEBUG dans la console.** Son `switch` ne traite que INFO, WARN et ERROR. Le jeu le crée sans autre sortie ([main.ts](../src/main.ts) l. 95). L’erreur de la boucle de rendu reste visible, car la boucle appelle aussi `console.error` ; les autres messages fatals, dont l’échec de reprise du GPU, ne le sont pas | `logger/src/Logger.ts` l. 88-98 | relu |
| B3 | **Une seule exception arrête le rendu pour de bon.** La boucle passe à l’arrêt sans reprise. Le jeu n’emploie pas `startWithDeviceRecovery` : une perte du GPU n’est pas rattrapée | `core/src/app/EngineFrameLoop.ts` l. 470-483, [main.ts](../src/main.ts) l. 106 | relu |
| B4 | **Les particules à état avancent d’un pas fixe de 1/60 s, écrit dans le shader.** Le feu irait 2,4 fois trop vite à 144 Hz, deux fois trop lentement à 30 images par seconde, et il ignore la pause | `particles/src/compiler/ParticleGraphCompiler.ts` l. 136 et 192 | relu, effet à observer |

### Risques

| # | Constat | Où | Preuve |
| - | ------- | -- | ------ |
| R1 | **Le journal entier est réécrit dans `localStorage` à chaque entrée.** Il vit à trois endroits et n’a pas de plafond. Une longue partie irait vers le quota de 5 Mo, et la sauvegarde échouerait | [journalPanel.ts](../src/hud/journalPanel.ts) l. 117-125, [journal.ts](../src/gameView/journal.ts) l. 112-119 | réécriture relue ; triple stockage et plafond : audit |
| R2 | **Les ombres des objets hors champ disparaissent.** La passe d’ombre lit une liste déjà triée par le champ de la caméra. Une ombre peut aussi rester après le retrait de son objet, tant que rien ne bouge | `core/src/rendering/graph/executors/RasterPassExecutor.ts` l. 587-676 | audit, à observer |
| R3 | **La clé d’un lot de rendu emploie le nom du matériau.** Deux matériaux de même nom sur un même maillage fusionnent. Les lots d’entités détruites ne sont jamais libérés | `core/src/core/ecs/systems/batching.system.ts` l. 206-209 | clé relue ; fuite : audit |
| R4 | **`syncDynamicStructures` part sans attente à chaque image**, avec des attentes dans sa boucle. Un appel périmé peut masquer un bâtiment posé entre-temps | [dynamicStructures.ts](../src/mocup/scene/dynamicStructures.ts) l. 52-94 | audit, à observer |
| R5 | **`localStorage` bloqué fait échouer le démarrage** : l’accès au global lève avant les `try` | [main.ts](../src/main.ts) l. 61-125 | audit |
| R6 | **Noms écrits par `innerHTML`.** Ils viennent de la sauvegarde, dont seuls les types sont vérifiés | [gameHud.ts](../src/hud/gameHud.ts) l. 293-301, [agentMarksHud.ts](../src/hud/agentMarksHud.ts) l. 84 | audit |
| R7 | **Le worker de chemins n’est jamais arrêté et n’écoute pas ses erreurs** : un plan qui lève se relance toutes les 2,5 s en silence | [campNavPlannerClient.ts](../src/mocup/campNavPlannerClient.ts) l. 115-125 | audit |
| R8 | **Un remboursement dans un stock plein se perd**, à l’annulation d’un chantier | [colonyState.ts](../src/game/colonyState.ts) l. 24-48, [buildings.ts](../src/game/systems/buildings.ts) l. 249-256 | audit |

## Coût par image, côté moteur

| # | Constat | Où | Piste | Preuve |
| - | ------- | -- | ----- | ------ |
| M1 | **Un compteur global de transformations invalide tout.** Un seul personnage animé fait recalculer toutes les matrices, réempaqueter et renvoyer tous les lots, redessiner les trois cascades d’ombre | `core/src/core/ecs/systems/transform.system.ts` l. 81-105, `batching.system.ts` l. 142-151 | Version par entité, lots statiques et mobiles séparés, ombres statiques gardées par cascade | signature relue ; étendue : audit |
| M2 | **La table des lumières par tuile est refaite et renvoyée à chaque image** : environ 8 160 tableaux et 1 Mo en 1080p, même à l’arrêt | `core/src/rendering/lightClusters.ts` l. 81-110, `light.system.ts` l. 599-610 | Écrire dans le tableau typé, sauter l’envoi si lumières et caméra n’ont pas changé | relu |
| M3 | **Un émetteur éteint est encore simulé et soumis.** Par temps clair, jusqu’à 92 000 instances de pluie, neige et orage | `core/src/core/ecs/systems/compute.system.ts` l. 196-231 | Un drapeau `active` | audit |
| M4 | **Objets GPU refaits à chaque passe** : envoi des données d’image pour les 8 passes, groupes de liaison et échantillonneurs recréés | `RasterPassExecutor.ts` l. 400-463, `FullscreenPassExecutor.ts` l. 262-281 | Un envoi par image, groupes gardés | audit |
| M5 | **Animation et skinning sans tri ni test de changement.** Un personnage hors champ ou immobile coûte autant qu’un autre | `gltf-animation-apply.system.ts`, `gltf-skin-matrix.system.ts` | Sauter les personnages triés, une palette par squelette | audit |
| M6 | **Le navmesh alloue un objet par triangle**, pour environ 90 000 triangles, et se construit trois fois par bake | `navmesh/src/pathfinding/triangleNavMesh.ts` l. 154-163 | Tableaux plats, voisinage à la demande, maillage déjà construit accepté | allocation relue ; triple construction : audit |
| M7 | **Fuites.** `ResourceManager.clear()` oublie les tampons de skin, de morph et les textures de repli. Les mipmaps créent un pipeline par texture | `core/src/rendering/ResourceManager.ts`, `core/src/resources/TextureLoader.ts` l. 565-610 | `disposeMesh`, `disposeMaterial`, pipeline gardé par format | audit |
| M8 | **L’animation n’a pas d’API sans allocation.** Le mélangeur de poses du jeu alloue donc par canal, par couche, par personnage, par image | `animation/src/trackEvaluator.ts`, [poseMixer.ts](../src/mocup/blockout/poseMixer.ts) l. 143-169 | Échantillonner dans un tampon dense, avec curseur | audit |

### Manques du moteur qui forcent le jeu à contourner

| # | Manque | Contournement dans le jeu |
| - | ------ | ------------------------- |
| A1 | `stopRenderLoop()` existe, pas de reprise | Le rendu complet tourne derrière l’accueil opaque |
| A2 | Pas de point le plus proche sur le navmesh | Balayage de tous les triangles, et une seconde grille spatiale ([navSpatialGrid.ts](../src/mocup/blockout/navSpatialGrid.ts)) |
| A3 | `initializeParticleEmitters` n’est pas réentrant | Une chaîne de promesses ([particleEmitters.ts](../src/mocup/blockout/particleEmitters.ts) l. 67-75) |
| A4 | `w3dts-core` est un seul fichier, sans `sideEffects: false` | Les workers embarquent du code de rendu : 563 Ko et 315 Ko |
| A5 | `TerrainPipelineExecutor.run()` calcule toujours pente, écoulement et bassins | Le jeu écrase ensuite toutes les hauteurs reçues ([valleyHeight.ts](../src/mocup/blockout/valleyHeight.ts) l. 63-67) |

## Coût par image, côté jeu

| # | Constat | Où | Piste | Preuve |
| - | ------- | -- | ----- | ------ |
| J1 | **`followColony` rederive la scène à chaque image**, par signatures en chaînes et `JSON.stringify` | [ValleyProject.ts](../src/mocup/ValleyProject.ts) l. 340-411, [groundWear.ts](../src/mocup/blockout/groundWear.ts) l. 182 | La simulation est immuable : comparer les références | relu |
| J2 | **`stepGame` rend une nouvelle colonie même en pause.** Journal, HUD et scène retravaillent à chaque image de pause | [runner.ts](../src/game/kernel/runner.ts) l. 171 | Rendre la même référence si l’horloge n’a pas avancé | relu |
| J3 | **Soleil, ciel et eau recalculés à chaque image**, alors que l’heure avance par paliers | [ValleyProject.ts](../src/mocup/ValleyProject.ts) l. 309 et 511-518 | Sauter si l’heure et la météo n’ont pas changé | relu |
| J4 | **Le HUD recalcule sa vue à chaque image**, et une jauge qui bouge refait toute la liste des habitants | [gameHud.ts](../src/hud/gameHud.ts) l. 137 et 211-222, [knowledgePanel.ts](../src/hud/knowledgePanel.ts) l. 32 | Une ligne par habitant, gardée par clé ; panneaux rafraîchis sur changement | audit |
| J5 | **Le logement d’un habitant se recherche à chaque appel** : coût en habitants × huttes, par habitant, par image | [colonyState.ts](../src/game/colonyState.ts) l. 240-252, [thermal.ts](../src/game/systems/thermal.ts) l. 31-39 | Une table calculée une fois par pas | audit |
| J6 | **La cible de récolte est retriée à chaque image** | [harvesting.ts](../src/game/systems/harvesting.ts) l. 289-303 et 387-402 | Garder la cible tant que le gisement n’est pas vide | audit |
| J7 | **L’herbe foulée est triée et renvoyée à chaque image**, même en pause | [navPoseSystem.ts](../src/mocup/navPoseSystem.ts) l. 21-36 | Envoyer si quelqu’un a bougé | audit |
| J8 | **Le pas de foule cherche par `find` dans ses boucles** : coût au carré du nombre d’habitants | [navCrowdStep.ts](../src/mocup/navCrowdStep.ts) l. 146-185 | Une table par entité | audit |
| J9 | **Le jeu réécrit la recherche de chemin et le lissage** que `TriangleNavMesh.findPath` fait déjà | [navRouteSearch.ts](../src/mocup/blockout/navRouteSearch.ts), [navPath.ts](../src/mocup/blockout/navPath.ts) | Passer par le moteur, après avoir vérifié que les chemins restent les mêmes | audit |
| J10 | **Tout changement d’obstacle refait le navmesh entier** | [valleyNavMesh.ts](../src/mocup/blockout/valleyNavMesh.ts) l. 113-168 | Un maillage de terrain fixe, des triangles fermés par coût | audit |

## Chargement et poids

Tailles mesurées sur les fichiers.

| # | Constat | Mesure | Piste |
| - | ------- | ------ | ----- |
| C1 | **Tous les modèles du jeu arrivent avant le démarrage du moteur** ([main.ts](../src/main.ts) l. 91-105, [modelPrefetch.ts](../src/mocup/blockout/modelPrefetch.ts)) | 82 fichiers, 32,7 Mo, 20 Mo une fois compressés | Charger plus tard ce que les premières minutes n’emploient pas : anciens, enfants, tenues de voyage, bâtiments tardifs |
| C2 | **Aucun GLB n’est compressé en géométrie** | `anim-banque.glb` : 7 Mo, dont 5,9 Mo de clés brutes pour 19 clips | `gltf-transform` : clés rééchantillonnées, puis quantification si le lecteur du jeu la lit |
| C3 | **Textures envoyées au GPU en RGBA8 avec mipmaps** ([uploadGlbTexture.ts](../src/mocup/blockout/uploadGlbTexture.ts)) | 8 textures en 4096², environ 85 Mo de mémoire vidéo chacune | Plafonner à 2048² ; KTX2 plus tard, le moteur le lit déjà |
| C4 | **Démarrage en série** | 10 graphes, 11 modules de shader, une douzaine de poses de décor, 27 clips recalés par squelette | `Promise.all` ; recaler un clip à son premier emploi |
| C5 | **Scripts lourds** | `main` 1,47 Mo, `navWorker` 563 Ko, `groundWorker` 315 Ko | Dépend d’A4 ; côté jeu, un morceau séparé pour le moteur |
| C6 | **Le cache des modèles garde ses tampons toute la partie** | 32,7 Mo | Libérer un tampon une fois le modèle envoyé au GPU |
| C7 | **Cibles de rendu larges** ([ValleyLitGraph.json](../public/graphs/ValleyLitGraph.json)) | masques de survol et de sélection en `rgba16float`, pleine taille | `r8unorm` ; un réglage d’échelle de rendu |
| C8 | **Pas de règle de cache pour `/models`, `/shaders`, `/shader-graphs`** ; des shaders d’exemple du moteur sont publiés | non vérifié sur le site en ligne | En-têtes de cache dans `vercel.json`, tri des exemples |

## Outillage et architecture

| # | Constat | Preuve |
| - | ------- | ------ |
| O1 | **L’intégration continue ne lance ni le typage ni les tests.** Elle ne vérifie que le nom des branches | relu |
| O2 | **Aucun outil de lint**, alors que les règles du dépôt en supposent un | relu |
| O3 | **`dist/` garde d’anciens builds** : deux `main-*.js` de 1,47 Mo | relu |
| O4 | **Le worktree `zz-wt/` est dans le dépôt sans être ignoré** | relu |
| O5 | **`src/mocup` est le jeu livré**, pas une maquette. `cinematic` l’importe 86 fois, `gameView` en dépend dans 6 fichiers | audit |
| O6 | **[materials.ts](../src/mocup/blockout/materials.ts) fait 968 lignes**, au-delà de la limite du dépôt | relu |
| O7 | **Règles en double.** Le seuil de faim existe dans la simulation, le journal et le HUD. La vague de froid est stockée deux fois | audit |
| O8 | **Pas de pas de temps fixe** : le résultat d’une journée dépend du nombre d’images par seconde | audit |
| O9 | **Code mort et doubles chemins d’import** dans `src/game` : `coldSnap`, `construction`, `heat`, `needs`, `production`, `climate`, `step` | audit |
| O10 | **Deux boucles d’animation non synchronisées** : celle du moteur et `follow` dans [main.ts](../src/main.ts) l. 326-396 | audit |

## Priorités proposées

1. Les quatre bugs, B1 à B4. Peu de code, effet immédiat.
2. Le filet : typage et tests dans l’intégration continue (O1).
3. Le journal (R1), avant qu’une longue partie ne perde sa sauvegarde.
4. « Rien ne change, rien ne se refait » côté jeu : J1, J2, J3. Peu risqué, la simulation est déjà immuable.
5. Le chargement : C1, C2, C3, C4.
6. Le HUD et la simulation : J4, J5.
7. Côté moteur, le compteur global (M1) : le plus gros gain par image, et le chantier le plus lourd.

Le détail, ticket par ticket : [sprint-corrections.md](sprint-corrections.md).
