# Banque d’animation et locomotion des habitants

**Statut :** livré  
**Étape :** 2 — maquette gameplay  
**Spécification :** [../etape-2.md](../etape-2.md)  
**Sprint :** [sprint-banque-animation.md](sprint-banque-animation.md)  
**Navmesh habitants :** [../mocup/navmesh-habitants.md](../mocup/navmesh-habitants.md)  
**Modèles :** [../mocup/models/README.md](../mocup/models/README.md)  
**Catalogue :** [catalogue-animations.md](catalogue-animations.md)  
**Dossier :** [README.md](README.md)

Les six corps types marchent et respirent. Un travailleur arrive au gisement et rejoue l’idle. Un virage pivote tout le corps, sans clip. Cette passe pose une banque de clips Meshy, retargetable sur les six binds, une locomotion à états avec mélange et fondus, et une couche IK minimale pour tenir un outil, pour que le camp se lise en mouvement. Les graphismes provisoires restent acceptés. Les meshes d’habitants ne changent pas.

## Constat dans le code actuel

1. **Deux clips seulement.** [`navPoseSystem.ts`](../../src/mocup/navPoseSystem.ts) mélange `Short_Breathe_and_Look_Around` et `Walking` via `Blend1DMixer`, selon un booléen `translating`, avec une rampe de `0,28 s`. [`characterIdleClipForRole`](../../src/mocup/blockout/inhabitantModels.ts) ignore le poste.
2. **Le travail n’a pas de geste.** [`colonyView.ts`](../../src/gameView/colonyView.ts) expose déjà `activity` et `intent`. La pose ne les lit pas. Cueillette, bois, pierre, chasse, séchoir et construction se terminent par la même respiration.
3. **Le virage n’a pas de clip.** [`inhabitantGait.ts`](../../src/mocup/blockout/inhabitantGait.ts) n’avance que si le cap est aligné (`WALK_ALIGN_RADIANS`). Pendant le pivot, `translating` est faux : le blend retombe vers l’idle.
4. **Changer de clip saute.** Le lecteur glTF joue `clips[0]` et ignore `activeClipIndex`. Pour changer d’allure, on remplace le mixer. `@naanouff/w3dts-animation` `0.0.15` fournit `AnimationMixer` (un clip), `Blend1DMixer` (idle + marche) et l’évaluation de pistes. Pas de blend tree à trois seuils, pas de fondu entre deux états.
5. **À x4, la même marche s’accélère.** [`navWalkSpeed`](../../src/mocup/navPace.ts) multiplie `1,3 m/s` par le palier. [`navAnimDelta`](../../src/mocup/navPace.ts) accélère déjà les clips. Aucune course n’est jouée.
6. **Le retarget existe déjà.** [`retargetIdleClip.ts`](../../src/mocup/blockout/retargetIdleClip.ts) copie les rotations par nom d’os et la translation relative des `Hips`. Les six corps partagent les 56 noms d’os. L’idle de l’homme adulte est déjà retargeté sur les cinq autres.
7. **La source Meshy partage ce squelette.** Le GLB `Meshy_AI_Friendly_3D_Character_20261225_animate (2).glb` (~13,0 Mo, 35 clips) a la même bind pose que `corps-h-adulte`, à l’erreur flottante près. Son mesh Friendly ne remplace pas les corps types.
8. **Aucune IK de main, aucun outil tenu.** Les os `LeftArm` / `LeftForeArm` / `LeftHand` et la chaîne droite existent sur les six corps. `solveTwoBoneIk` du paquet `@naanouff/w3dts-animation` résout deux os vers une cible, en positions seulement. Le journal `NMH` le range déjà après le clip. Le regard tête / cou s’applique déjà après l’animation ([`inhabitantLook.ts`](../../src/mocup/blockout/inhabitantLook.ts)). Aucune hache n’est dans le dépôt. Les paniers `r8-s4` sont un prop de camp, pas un objet en main. Le portage de stocks reste hors règle : la récolte crédite le camp tout de suite.

## Décisions

- **Passe de lisibilité d’étape 2.** Aucun chiffre de [`src/game/balance.ts`](../../src/game/balance.ts) ne bouge. `src/game/` reste hors w3dts. La simulation ne choisit aucun clip.
- **Banque commune, six meshes inchangés.** La source entre dans [`../mocup/models/`](../mocup/models/README.md). Le runtime [`public/models/anim-banque.glb`](../../public/models/) ne garde ni mesh ni texture Friendly, seulement les clips joués. Extraction par script Node ponctuel, sans nouvelle dépendance npm.
- **Retarget générique.** [`retargetIdleClip`](../../src/mocup/blockout/retargetIdleClip.ts) devient le retarget de tout clip de la banque. Même contrat : rotations par nom, translation des `Hips` seulement. Pour les virages, ignorer aussi la rotation des `Hips`, afin que le yaw de marche reste maître.
- **`Walking` natif conservé** sur chaque corps, comme une variante de marche. Les cinq corps runtime hors homme adulte gardent ce clip.
- **Pas d’Animator Unity générique.** Six habitants, vue de gestion, clips en place. La fluidité vient d’une machine à quatre états, d’un blend 1D selon la vitesse réelle, d’un fondu à chaque changement, et d’une allure tirée une fois par trajet.
- **Clips en place seulement.** Root motion écarté de la lecture : `Limping_Walk`, `run_fast_5`, `Walk_Turn_*`, `Run_Turn_Right`. Hors ton de cette passe : `Archery_*`, `Weapon_Combo_2`, `Standard_Forward_Charge_inplace`.
- **Remplacé depuis :** chaque métier a son geste et son outil, voir [outils-glace-ressources.md](outils-glace-ressources.md). Au moment du sprint :
- **Aucun clip ne s’appelle coupe d’arbre.** Bois → `Attack`. Carotte → `Pull_Radish`. Baies et champignons → `Collect_Object`. Pierre, chasse, séchoir, construction : état Wait.
- **Couche IK après le clip, puis le regard.** Une passe corrective pose les mains sur l’outil. Elle ne remplace pas la machine de locomotion. `solveTwoBoneIk` fournit les positions ; le jeu convertit en rotations d’os. Pas de nouvelle dépendance npm.
- **Outils provisoires, lisibles en vue de gestion.** Bois : hache à deux mains, main droite sur le manche, main gauche en prise secondaire. Cueillette : panier, une main. Pierre, chasse, séchoir, construction : pas d’outil dans cette passe, faute de geste dédié. Enfants : pas d’outil. Les meshes restent provisoires : hache en primitives w3dts, panier repris de `r8-s4` à petite échelle, ou primitive si le prop de camp est trop lourd.
- **L’outil suit le poste, pas le stock.** Un travailleur affecté le porte en Locomote et en Work. Wait au camp, nuit, enfant, mort : pas d’outil. Aucun stock n’est simulé dans la main.

## Mapping des clips joués

> Allures à jour : [locomotion-sommeil-precipitations.md](locomotion-sommeil-precipitations.md).

Le catalogue complet, joués et hors lecture, est dans [catalogue-animations.md](catalogue-animations.md).

| Famille | Clips | Quand |
| ------- | ----- | ----- |
| Marche | `Walking` natif, `Casual_Walk`, `Proud_Strut` | locomotion, vitesse de marche |
| Marche féminine | aussi `Walking_Woman` | corps `corps-f-*` |
| Marche enfant | `Walking` natif, `Skip_Forward` | corps enfant |
| Marche blessée | `Injured_Walk` | santé sous 50, pas de course de confort |
| Course | `Running`, `Run_02`, `Run_03`, `run_fast_5_inplace` | locomotion, vitesse de course |
| Virage | `Idle_Turn_Left`, `Idle_Turn_Right` | pivot sur place, selon le signe du cap |
| Attente | `Idle_3`, `Idle_4`, `Idle_7`, `Idle_9`, `Long_Breathe_and_Look_Around`, `Short_Breathe_and_Look_Around` | Wait, enchaînées en fin de clip |
| Travail | `Attack`, `Collect_Object`, `Pull_Radish` | Work, à l’arrêt sur le gisement |

`Alert_Quick_Turn_Right` n’entre que si un retarget d’un seul côté ne casse pas la pose. Sinon seuls les deux `Idle_Turn_*` sont joués.

Les enfants ne travaillent pas. Les clips de travail sont quand même retargetés sur les six binds.

## Machine de locomotion

> **Remplacée le 2026-12-28.** États, foulée commune, fondus et allures : [locomotion-sommeil-precipitations.md](locomotion-sommeil-precipitations.md). La suite décrit la version du sprint.

Module pur [`src/mocup/blockout/inhabitantLocomotion.ts`](../../src/mocup/blockout/inhabitantLocomotion.ts). Pas de w3dts. Entrées : vitesse de nav, `translating`, écart de cap, action de travail, pace, santé, corps, fin de clip one-shot. Sortie : état, clip ou famille, poids de blend, fondu.

```mermaid
stateDiagram-v2
  [*] --> Wait
  Wait --> Turn: cap_ecart
  Wait --> Locomote: translating
  Wait --> Work: arrive_et_geste
  Turn --> Locomote: cap_aligne
  Turn --> Wait: plus_de_chemin
  Locomote --> Turn: pivot_sans_pas
  Locomote --> Wait: arrivee_sans_geste
  Locomote --> Work: arrivee_et_geste
  Work --> Locomote: nouveau_trajet
  Work --> Wait: fin_de_poste
```

- **Wait** — attentes enchaînées. Pas de geste de travail.
- **Turn** — `Idle_Turn_Left` / `Idle_Turn_Right`. One-shot, puis sortie dès que le cap est aligné.
- **Locomote** — blend 1D selon la vitesse réelle de l’agent.
- **Work** — clip de travail en boucle, seulement à l’arrêt sur le gisement.

Transitions fondues ~`0,22–0,28 s`, dans la famille de `WALK_BLEND_SECONDS`. Un virage one-shot peut se fondre plus court. Un changement d’état ou de clip ne saute pas à un poids de 1 en une frame.

## Blend tree 1D

`Blend1DMixer` ne mélange que deux clips. Le jeu ajoute un blend à trois seuils, sur l’évaluation de pistes déjà exportée :

- vitesse ~0 : idle courant ;
- vitesse de marche (~`1,3 m/s` à x1) : famille marche ;
- vitesse de course (x2 ≈ `2,6 m/s`, x4 ≈ `5,2 m/s`) : famille course.

Entre deux seuils, les poids somment à 1. Un changement x1 → x4 traverse donc marche puis course. La variante d’allure reste stable pendant un trajet. Le cycle des jambes n’est pas synchronisé d’une variante à l’autre : le fondu masque le changement.

La vitesse de nav reste `1,3 m/s` à x1. Chaque clip de marche ou de course joue à `vitesse au sol / (vitesse d’auteur × échelle du corps)`, pour que la foulée suive le déplacement. Les vitesses d’auteur viennent de la foulée mesurée sur les pieds, à l’échelle adulte.

Pause : machine et clips figés. x2 / x4 accélèrent déjà via `navAnimDelta`.

## Couche IK

Ordre d’une image : clip ou blend → regard tête / cou → IK des bras → outil parenté à la main.

```mermaid
flowchart LR
  Clip["clip ou blend"] --> Look["regard neck Head"]
  Look --> Ik["solveTwoBoneIk bras"]
  Ik --> Tool["outil dans la main"]
```

- Chaîne droite : `RightArm`, `RightForeArm`, `RightHand`. Chaîne gauche : `LeftArm`, `LeftForeArm`, `LeftHand`.
- Hache : hors Work, les deux bras restent ceux du clip. En Work `Attack`, la main droite suit la prise du clip ; la main gauche atteint la prise secondaire du manche. Les transforms monde sont rafraîchis entre l’épaule et l’avant-bras.
- Panier : parenté à la main droite. Les deux bras restent ceux du clip. L’IK ne vise pas un panier déjà tenu par la même main.
- Cible trop loin : `reached` faux, la main s’arrête à l’extension, sans casser le coude.
- Module : [`src/mocup/blockout/inhabitantIk.ts`](../../src/mocup/blockout/inhabitantIk.ts) pour la conversion positions → rotations, et [`src/mocup/blockout/inhabitantTools.ts`](../../src/mocup/blockout/inhabitantTools.ts) pour le mesh provisoire et le parentage. Le spawn mémorise les os de bras comme il mémorise déjà `neck` et `Head`.

## Vue et branchement

```mermaid
flowchart LR
  View["colonyView activity intent health"] --> Drive["InhabitantDrive"]
  Gait["vitesse cap translating"] --> Machine["inhabitantLocomotion"]
  Drive --> Machine
  Machine --> Pose["navPoseSystem blend et fondu"]
```

- [`PersonView`](../../src/gameView/colonyView.ts) ajoute `health`. Le corps reste celui de [`CAMP.inhabitants`](../../src/mocup/layout.ts).
- Choix de clip de travail et de familles : [`src/gameView/inhabitantClip.ts`](../../src/gameView/inhabitantClip.ts). Pas de nom de clip dans `src/game/`.
- [`InhabitantDrive`](../../src/mocup/navRuntime.ts) reçoit l’action utile. [`applyValleyPresentation.ts`](../../src/gameView/applyValleyPresentation.ts) fournit le `kind` de gisement via le lookup déjà branché dans [`colonySceneAdapter.ts`](../../src/mocup/scene/colonySceneAdapter.ts).
- [`parseSkinnedGlb`](../../src/mocup/blockout/skinnedGlb.ts) exige un mesh. Une lecture clips + nœuds charge la banque, sans upload GPU du Friendly.
- [`inhabitantModels.ts`](../../src/mocup/blockout/inhabitantModels.ts) charge la banque une fois, retargete vers chaque corps, assemble `Walking` natif + clips banque.
- [`navPoseSystem.ts`](../../src/mocup/navPoseSystem.ts) possède une instance de machine par habitant et applique blend + fondu.
- Après le regard, [`inhabitantIk.ts`](../../src/mocup/blockout/inhabitantIk.ts) pose les mains ; [`inhabitantTools.ts`](../../src/mocup/blockout/inhabitantTools.ts) montre ou cache l’outil du poste.
- [`modelPrefetch.ts`](../../src/mocup/blockout/modelPrefetch.ts) ajoute `/models/anim-banque.glb`.

`ValleyProject.ts` et `navRuntime.ts` restent des orchestrateurs.

## Hors passe

- Animator générique, layers, masks, root motion.
- Synchroniser le cycle de pas entre deux variantes de marche.
- Recaler la vitesse de nav sur la cadence réelle de chaque clip. La lecture des clips suit déjà la vitesse au sol.
- Changer les meshes d’habitants. Portage simulé de stocks.
- IK des pieds, IK des doigts, outils de pierre, chasse, séchoir et construction.
- Assets d’outils d’étape 5 : hache et panier restent provisoires.
- ICA est livré. TCH, déjà spécifié, reste son sprint.
- Assets d’habitants d’étape 5 : les six corps types restent la maquette.
