# Sprint — Corrections après l’analyse (`COR`)

**Statut :** `COR-0` à `COR-8` codés, à juger par l’auteur ; `COR-W` à ouvrir  
**Date :** 2027-01-01  
**Branche :** `fix/corrections-analyse`  
**Étape :** 4 — correctif du blocking, il ne relance pas la chaîne

Constats et preuves : [analyse-moteur-jeu.md](analyse-moteur-jeu.md). Les renvois `B1`, `J2`, `M1`… désignent ses lignes.

Aucune règle de jeu ne change. Les choix faits en codant, et les écarts au plan, sont réunis dans [Ce qui a été livré](#ce-qui-a-été-livré).

## Pourquoi maintenant

Le lot 3 allonge les parties. Trois constats touchent d’abord une longue partie : la pause qui gèle, le journal qui remplit le stockage, le rendu qui s’arrête sur une seule erreur. Les autres tickets enlèvent du travail refait à chaque image, avant que l’étape 5 n’ajoute le poids des vrais assets.

**Fini quand** (proposition) :

- les tickets `COR-0` à `COR-8` sont livrés, chacun avec son test ;
- `pnpm check`, `pnpm test` et `pnpm build` passent, en local et dans l’intégration continue ;
- une partie en pause ne refait ni la scène, ni le HUD, ni le journal ;
- le poids téléchargé avant la première image a baissé, mesure avant et après notée ici ;
- les tickets `COR-W` sont ouverts dans le dépôt de w3dts, ou écartés par l’auteur.

## Mesure de départ

Les images par seconde n’ont pas été relevées avant `COR-4`. Le gain de `COR-4` à `COR-6` n’est donc pas mesuré. Pour le mesurer, comparer avec le commit `b59a9a1`.

| Mesure | Comment | Avant | Après |
| ------ | ------- | ----- | ----- |
| Images par seconde, jeu lancé, camp de l’an 2 | compteur du jeu | à relever | |
| Images par seconde, en pause | compteur du jeu | à relever | |
| Images par seconde, accueil affiché | compteur du navigateur | à relever | |
| Temps jusqu’à « La vallée est prête », jeu publié servi en local, médiane de 3 | `performance.now()` | 7,0 s | 5,8 s |
| Modèles attendus avant la première image, compressés | onglet Réseau | 85 fichiers, 20,8 Mo | 53 fichiers, 11,9 Mo |
| Taille de `tison.save` et des deux journaux, après 2 ans de jeu | onglet Application | à relever | |

## Paliers

| Palier | Contenu | Constats | Taille | État |
| ------ | ------- | -------- | ------ | ---- |
| `COR-0` Filet | Typage et tests dans l’intégration continue ; `dist/` vidé ; `zz-wt/` ignoré | O1, O3, O4 | Petit | À juger |
| `COR-1` Pause juste | La pause ne touche plus à la vitesse | B1 | Petit | À juger |
| `COR-2` Journal léger | Écriture en fin de journée et à la fermeture ; plafond ; pause et vitesse hors du journal | R1 | Moyen | À juger |
| `COR-3` Une panne se voit | Reprise après perte du GPU ; erreurs du worker de chemins écoutées ; stockage bloqué toléré ; noms écrits en texte | B3, R5, R6, R7 | Moyen | À juger |
| `COR-4` Rien ne change, rien ne se refait | `stepGame` rend la même colonie à l’arrêt ; scène, ciel et herbe foulée suivent les changements | J1, J2, J3, J7, R4 | Moyen | À juger |
| `COR-5` HUD sur changement | Une ligne par habitant, gardée par clé ; vue du HUD refaite quand la colonie change | J4 | Moyen | À juger |
| `COR-6` Simulation sans recherche répétée | Table des logements une fois par pas ; cible de récolte gardée | J5, J6 | Moyen | À juger |
| `COR-7` Démarrage | Chargements en parallèle ; modèles tardifs chargés plus tard ; clés d’animation allégées ; textures de gros plan plafonnées | C1, C2, C3, C4, C6 | Moyen | À juger |
| `COR-8` Une seule source | Seuils de besoin lus dans la simulation ; vague de froid stockée une fois ; remboursement qui ne se perd plus | O7, R8 | Petit | À juger |
| `COR-W` Moteur | Onze demandes pour le dépôt de w3dts | B2, B3, B4, R2, R3, M1 à M6, A1, A2, A4 | — | À ouvrir |

```mermaid
flowchart LR
  C0["COR-0<br/>Filet"] --> C1["COR-1<br/>Pause"]
  C0 --> C2["COR-2<br/>Journal"]
  C0 --> C3["COR-3<br/>Panne"]
  C1 --> C4["COR-4<br/>Rien ne se refait"]
  C4 --> C5["COR-5<br/>HUD"]
  C4 --> C6["COR-6<br/>Simulation"]
  C0 --> C7["COR-7<br/>Démarrage"]
  C2 --> C8["COR-8<br/>Une seule source"]
```

`COR-1` précède `COR-4` : les deux touchent l’horloge dans [runner.ts](../src/game/kernel/runner.ts). `COR-2` précède `COR-8` : les deux touchent la sauvegarde.

## Ce qui a été livré

| Ticket | Écart au plan, ou choix fait |
| ------ | ---------------------------- |
| `COR-0` | `dist/` se vide déjà : un fichier témoin disparaît au build. Rien à corriger. Le workflow n’a pas encore tourné sur GitHub |
| `COR-2` | Plafond du journal à 30 jours, comme proposé |
| `COR-3` | Après une perte du GPU, la partie est gardée et un bouton recharge le jeu. Reprendre sans recharger demande de refaire toute la scène : noté dans les [idées](idees.md) |
| `COR-6` | Pas de cible gardée : la recherche se fait en un passage, sans tri, avec le même résultat |
| `COR-7` | La banque de clips est **déjà** à 30 clés par seconde. Son poids venait de pistes que le jeu jette : elles sont retirées, sans changer un geste. 7,0 Mo → 2,8 Mo en mémoire, 2,3 → 2,1 Mo à télécharger |
| `COR-7` | Les tenues de voyage d’Awa et Tor arrivent avec leur corps, pas plus tard |
| `COR-7` | Les gros plans passent de 4096² à 2048² à l’envoi au GPU. Les fichiers ne changent pas. **À juger par l’auteur** ; une constante dans [uploadGlbTexture.ts](../src/mocup/blockout/uploadGlbTexture.ts) |
| `COR-7` | Le chargement de fond fait deux accrocs de 300 à 420 ms, derrière l’accueil |
| `COR-8` | Le journal dit ce qu’un stock plein perd à l’annulation d’un chantier. Un tas au sol serait une mécanique nouvelle. **À trancher par l’auteur** |

## `COR-0` Filet

**Proposition.** Un workflow `checks.yml` lance `pnpm check` puis `pnpm test` sur chaque pull request vers `develop` et `main`. `zz-wt/` entre dans `.gitignore`. Le build vide `dist/` avant d’écrire.

Pas de lint dans ce sprint : choisir l’outil est une décision à part, notée dans les [idées](idees.md).

**Test.** Aucun test de code : la preuve est le workflow vert sur la pull request du sprint.

**À vérifier.** Pourquoi `dist/` garde deux builds, alors que Vite vide ce dossier par défaut.

## `COR-1` Pause juste

**Constat.** Le bouton pause envoie une vitesse 0. `togglePause` enlève ensuite `paused` sans rendre la vitesse : l’horloge reste figée et rien ne le dit.

**Proposition.**

| Règle | Choix |
| ----- | ----- |
| Pause | Un seul état : `paused`. La vitesse garde sa dernière valeur non nulle |
| Bouton pause | Il envoie `togglePause`, comme Espace |
| Commande `speed` à 0 | Elle met en pause et ne touche pas à la vitesse |
| Ancienne sauvegarde avec `speed` à 0 | Relue avec la vitesse 1, en pause |

**Tests**, dans [tests/game/kernel.test.ts](../tests/game/kernel.test.ts) et [tests/game/clock.test.ts](../tests/game/clock.test.ts) :

- `resumes at the previous speed when the pause is toggled off after the pause button`
- `keeps the speed when pausing`
- `reads a saved game paused at speed zero as paused at normal speed`

## `COR-2` Journal léger

**Constat.** Chaque entrée réécrit tout le journal dans `localStorage`, dans l’image en cours. Le journal vit dans `tison.journal.current`, `tison.journal.previous` et `tison.save`, sans plafond.

**Proposition.**

| Règle | Choix |
| ----- | ----- |
| Quand écrire le journal en texte | En fin de journée, à la fermeture de la page et quand l’onglet se cache : les mêmes moments que la sauvegarde |
| Pause et changement de vitesse | Hors du journal |
| Plafond | Les ordres et les alertes de plus de 30 jours de jeu s’effacent. Les bilans de journée et les moments forts restent |
| Quota dépassé | La partie s’enregistre d’abord, sans le journal en texte, et le joueur est prévenu une fois |

Le plafond de 30 jours est à trancher par l’auteur : le journal exporté sert à juger une saison.

**Tests**, dans [tests/hud/journalPanel.test.ts](../tests/hud/journalPanel.test.ts) et [tests/gameView/journal.test.ts](../tests/gameView/journal.test.ts) :

- `does not write the journal to storage when an entry is added during the day`
- `writes the journal once when the day settles`
- `drops orders older than thirty days and keeps the day summaries`
- `does not record pause or speed changes`
- `still saves the game when the journal text no longer fits`

## `COR-3` Une panne se voit

**Constat.** Une perte du GPU n’est pas rattrapée. Le worker de chemins n’écoute pas ses erreurs. Un `localStorage` bloqué arrête le démarrage. Des noms venus de la sauvegarde passent par `innerHTML`.

**Proposition.**

| Sujet | Choix |
| ----- | ----- |
| Perte du GPU | [main.ts](../src/main.ts) démarre par `startWithDeviceRecovery`. Pendant la reprise, la partie se met en pause et un message le dit |
| Reprise impossible | Un écran le dit et propose de recharger. La partie est enregistrée avant |
| Worker de chemins | Une erreur s’écrit dans la console, une fois par cause. Le worker s’arrête avec la scène |
| Stockage bloqué | Une enveloppe `safeStorage()` rend un stockage en mémoire. L’accueil dit que la partie ne sera pas gardée |
| Noms | `textContent`, jamais `innerHTML` |

**À vérifier avant de coder.** Ce que `startWithDeviceRecovery` rend à la scène après une reprise : les ressources du jeu sont-elles à refaire ? Si oui, ce point devient un ticket à part.

**Tests** :

- `falls back to memory when the browser storage throws`, nouveau fichier `tests/safeStorage.test.ts`
- `logs a planner error once and stops retrying the same plan`, dans [tests/campNavPlannerClient.test.ts](../tests/campNavPlannerClient.test.ts)
- `writes an inhabitant name as text, not as markup`, dans [tests/hud/gameHud.test.ts](../tests/hud/gameHud.test.ts)

## `COR-4` Rien ne change, rien ne se refait

**Constat.** `stepGame` rend une nouvelle colonie à chaque appel, même en pause. Derrière, `followColony` compare la scène par chaînes, et le ciel se recalcule à chaque image.

**Proposition.**

| Sujet | Choix |
| ----- | ----- |
| `stepGame` à l’arrêt | Même référence de colonie, liste d’événements vide |
| Journal et HUD | Retour immédiat si la colonie est la même référence |
| Gisements, bâtiments, stocks, sol nu, obstacles | Chaque synchronisation compare la référence de sa part de colonie, puis la saison et l’aspect |
| Soleil, ciel, eau | Recalculés si l’heure, la météo ou l’aspect ont changé |
| Herbe foulée | Envoyée si un habitant a bougé |
| `syncDynamicStructures` | Un seul passage à la fois, qui relit la dernière colonie : la garde `syncSeq` de [resourceNodeScene.ts](../src/mocup/scene/resourceNodeScene.ts) |

Les signatures en chaînes restent là où une référence ne suffit pas. On ne les retire qu’après avoir vérifié que la simulation rend bien la même référence quand la part n’a pas changé.

**Tests** :

- `returns the same colony when the clock does not advance`, dans [tests/game/kernel.test.ts](../tests/game/kernel.test.ts)
- `does not rebuild the resource nodes when the colony keeps the same nodes`
- `recomputes the sky only when the hour or the weather changes`
- `shows a structure built while an earlier sync was still loading`
- `uploads the trampled grass only when someone moved`

## `COR-5` HUD sur changement

**Proposition.** La vue du HUD se refait quand la colonie change de référence. Chaque habitant garde sa ligne, retrouvée par identifiant : une jauge qui bouge ne réécrit que sa ligne. Le panneau des savoirs compare ses entrées sans `JSON.stringify`. Les infobulles ne s’écrivent que si leur texte change.

**Tests**, dans [tests/hud/gameHud.test.ts](../tests/hud/gameHud.test.ts) :

- `keeps the other rows untouched when one inhabitant's gauge changes`
- `does not touch the DOM when the colony is unchanged`

## `COR-6` Simulation sans recherche répétée

**Proposition.** Un pas de simulation calcule une fois la table « habitant → logement » et les modificateurs, puis les passe aux systèmes. Le type `SimulationContext` existe déjà dans [kernel/system.ts](../src/game/kernel/system.ts), sans emploi. Un récolteur garde sa cible tant que le gisement n’est pas vide.

Les résultats ne changent pas : les tests existants de [needs](../tests/game/needs.test.ts), [heat](../tests/game/heat.test.ts) et [resourceNodes](../tests/game/resourceNodes.test.ts) sont la preuve.

**Tests** :

- `gives the same day with a hundred inhabitants, with and without the shared context`
- `keeps the harvest target until the node is empty`

## `COR-7` Démarrage

**Proposition.**

| Sujet | Choix |
| ----- | ----- |
| Graphes, modules de shader, poses de décor | Chargés ensemble, par `Promise.all` |
| Modèles attendus avant le moteur | Ceux du départ : Awa, Tor, leur camp, la vallée. Les anciens, les enfants, les tenues de voyage et les bâtiments tardifs se chargent en fond, après la première image |
| Modèle demandé avant son arrivée | Le jeu l’attend, comme aujourd’hui |
| Clips recalés | Au premier emploi, par squelette |
| `anim-banque.glb` | Pistes inutiles retirées dans [extract-anim-banque.mjs](../scripts/extract-anim-banque.mjs) |
| Textures de gros plan | 2048² au plus |
| Cache des modèles | Un tampon se libère une fois son modèle envoyé au GPU |

**Hors du ticket.** La quantification et meshopt : le lecteur du jeu n’accepte que des positions en flottants ([skinnedGlb.ts](../src/mocup/blockout/skinnedGlb.ts) l. 310). KTX2 aussi. Les deux sont dans les [idées](idees.md).

**À juger par l’auteur.** Les gros plans en 2048², sur les plans serrés de l’intro.

**Tests** :

- `waits only for the models of the first morning before starting`
- `loads a late model on demand when the game asks for it early`
- `retargets a clip once, on first use`
- `keeps the hand and foot contacts after trimming the clip bank`, sur les clips de marche et de travail

## `COR-8` Une seule source

**Proposition.**

| Sujet | Choix |
| ----- | ----- |
| Seuils de faim, de soif et d’épuisement | La simulation exporte ses prédicats. Le journal et le HUD les lisent |
| Vague de froid | Seul `events.coldSnap` reste. Sauvegarde au format 17, avec sa migration |
| Remboursement d’un chantier annulé dans un stock plein | À trancher : le surplus reste au sol près du chantier, ou le journal dit ce qui est perdu |

**Tests** :

- `warns in the journal at the same hunger level that halves the work`
- `reads a format 16 save and keeps its cold snap`
- `says what a cancelled site loses when the storage is full`

## `COR-W` Demandes au moteur

À ouvrir dans le dépôt de w3dts, une demande par ligne. Le jeu ne corrige pas le moteur dans ses propres fichiers. Chaque correctif arrive par une montée de version.

| Ticket | Demande | Constat | Taille | Ce que le jeu y gagne |
| ------ | ------- | ------- | ------ | --------------------- |
| `COR-W1` | `Logger` : FATAL et DEBUG dans la console | B2 | Petit | Une panne du GPU se lit |
| `COR-W2` | Boucle de rendu : sauter l’image en erreur, arrêter après plusieurs échecs de suite | B3 | Petit | Une erreur passagère ne fige plus le jeu |
| `COR-W3` | Particules : le pas de temps réel dans `emitter.w` | B4 | Petit | Feu et fumée à la même vitesse sur tous les écrans, et à l’arrêt en pause |
| `COR-W4` | Particules : un émetteur éteint n’est ni simulé ni soumis | M3 | Petit | Pluie, neige et orage gratuits par temps clair |
| `COR-W5` | Table des lumières : écrite sans tableaux, envoyée sur changement | M2 | Petit | 1 Mo d’envoi en moins par image |
| `COR-W6` | Lots de rendu : clé par identifiant du matériau, lots vides libérés, une seule instance pour un maillage à squelette | R3 | Moyen | Pas de matériau confondu, pas de fuite |
| `COR-W7` | Ombres : liste de projeteurs triée par cascade, pas par la caméra | R2 | Moyen | Plus d’ombre qui disparaît au bord de l’écran |
| `COR-W8` | Transformations : une version par entité, lots statiques et mobiles séparés | M1 | Grand | Le plus gros gain par image |
| `COR-W9` | Rendu : mettre en pause et reprendre | A1 | Petit | Rien ne se dessine derrière l’accueil |
| `COR-W10` | Navmesh : tableaux plats, voisinage à la demande, point le plus proche | M6, A2 | Moyen | Bake plus court, une grille en moins dans le jeu |
| `COR-W11` | Paquets : `sideEffects: false` et entrées séparées | A4 | Moyen | Workers sans code de rendu |

Ordre proposé : `W1` à `W5` d’abord, petits et sûrs. `W8` en dernier, avec une mesure avant et après.

`COR-W7` demande d’abord une capture : une ombre qui disparaît, soleil bas, au bord de l’écran.

## Hors du sprint

Consigné dans les [idées](idees.md), pas codé ici.

| Sujet | Pourquoi pas maintenant |
| ----- | ----------------------- |
| Renommer `src/mocup` et découper `materials.ts` | Grand déplacement de fichiers, sans effet sur la partie |
| Pas de temps fixe (O8) | Change les résultats de la simulation : à faire avec l’équilibrage, étape 6 |
| Passer par `findPath` du moteur (J9, J10) | Il faut d’abord prouver que les chemins restent les mêmes, après `COR-W10` |
| KTX2, quantification, meshopt (C2, C3) | Le lecteur de GLB du jeu est à étendre ; utile à l’étape 5, avec les vrais assets |
| Herbe usée dans le shader | Le coût actuel n’est pas mesuré |
| Cibles de rendu en `r8`, échelle de rendu (C7) | À décider avec une mesure en 4K |
| Règles de cache du site (C8) | À vérifier d’abord sur le site en ligne |
| Lint (O2) | Le choix de l’outil est une décision à part |
| Code mort de `src/game` (O9), deux boucles d’animation (O10) | Sans effet sur la partie |
