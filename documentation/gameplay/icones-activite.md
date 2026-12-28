# Icônes d’activité au-dessus des habitants

**Statut :** spécifié  
**Étape :** 2 — maquette gameplay  
**Spécification :** [../etape-2.md](../etape-2.md)  
**Sprint :** [sprint-icones-activite.md](sprint-icones-activite.md)  
**Sélection :** [selection.md](selection.md)  
**Modèle de données :** [modele-donnees.md](modele-donnees.md)  
**Dossier :** [README.md](README.md)

Le jour, un travailleur porte un prisme de couleur au-dessus de la tête. Cette couleur dit le poste, à condition de connaître la table. Cette passe remplace ce prisme par l’icône Lucide déjà utilisée dans le HUD, et ouvre une mini-fiche au survol ou à la sélection : nom et action en cours. Les ressources transportées et la capacité individuelle restent hors de cette passe : la simulation ne les porte pas encore.

## Constat dans le code actuel

1. **Le repère est un prisme 3D, pas une icône.** [`src/mocup/blockout/activityMarks.ts`](../../src/mocup/blockout/activityMarks.ts) pose une boîte ~`0,42 × 0,78 × 0,42 m` à `Y + 2,35`, sans rotation vers la caméra. L’échelle ignore l’âge : un enfant (`0,72`) et un adolescent (`0,9`) gardent la même hauteur qu’un adulte.
2. **Seule la couleur est encodée.** [`src/gameView/activityMarks.ts`](../../src/gameView/activityMarks.ts) mappe `gathering`, `hunting`, `wood`, `stone`, `drying` et `building` vers six RGB. `idle`, `sleep` et `hidden` renvoient `null`. Les marques au sol des postes ([`selectionMark.ts`](../../src/mocup/scene/selectionMark.ts)) lisent la même table.
3. **Les icônes de poste existent déjà dans le HUD.** [`gameHud.ts`](../../src/hud/gameHud.ts) et [`inspectHud.ts`](../../src/hud/inspectHud.ts) recopient `JOB_ICONS` / `JOB_LABELS` : `leaf`, `crosshair`, `axe`, `mountain`, `wind`, `hammer`. `mountain` n’est pas dans le registre [`icons.ts`](../../src/hud/icons.ts), donc l’icône pierre du HUD ne se peint pas.
4. **L’action est déjà projetée, jamais peinte.** [`colonyView.ts`](../../src/gameView/colonyView.ts) dérive `PersonView.activity` et `intent` (`post`, `node`, `site`, `fire`, `hut`, `wander`). [`selection.ts`](../../src/gameView/selection.ts) pose `activity` sur la fiche habitant ; [`inspectHud.ts`](../../src/hud/inspectHud.ts) affiche le poste, pas l’activité.
5. **Aucun stock n’est porté.** [`Person`](../../src/game/colony.ts) a un `job`. La récolte crédite le camp tout de suite. « Stocks physiquement portés par les marcheurs » reste hors passe [`MOD`](modele-donnees.md).
6. **L’ancre écran existe déjà pour le chantier.** [`projectWorldToScreen`](../../src/mocup/scene/valleyPick.ts) et [`projectDraftAnchor`](../../src/mocup/ValleyProject.ts) positionnent `#hud-draft-actions`. Aucune pastille n’est encore ancrée sur un habitant.

## Décisions

- **Passe de lisibilité d’étape 2.** Les graphismes provisoires restent acceptés. Aucun chiffre de [`src/game/balance.ts`](../../src/game/balance.ts) ne bouge. `src/game/` reste hors w3dts.
- **Plus de prisme 3D.** Les pastilles sont du DOM ancré, même famille que `#hud-draft-actions`. Le rendu 3D de la vallée reste w3dts ; l’icône n’est pas un mesh.
- **Un travailleur visible porte l’icône de son `activity`.** La teinte de fond reprend la couleur de poste déjà lue par les marques au sol.
- **Pas d’icône** pour un inactif, un dormeur, un mort, ou un habitant caché dans sa hutte.
- **Survol ou sélection d’un habitant visible : une mini-fiche.** Contenu de cette passe : nom, et action en cours. L’action lit `activity` et `intent`. Les jauges de faim, froid et santé restent dans `#hud-inspect`.
- **Inactif ou visible la nuit près du feu :** pas d’icône permanente ; la mini-fiche s’ouvre quand même au survol ou à la sélection.
- **Les pastilles laissent passer le pointeur** (`pointer-events: none`). Le clic reste celui de la sélection `SEL`.
- **Hauteur d’ancrage : tête réelle.** `transform.scale` de l’âge, plus un décalage fixe. Plus de `Y + 2,35` unique.
- **Une mini-fiche à la fois.** La sélection d’un habitant l’emporte ; sinon le survol d’un habitant.
- **Icônes et libellés de poste : une seule source.** Ce troisième usage extrait `JOB_ICONS` et `JOB_LABELS`. `mountain` entre dans le registre Lucide.
- **Peinture hors de `ValleyProject`.** Le fichier a déjà ~411 lignes. La projection reste dans la scène ; la peinture vit dans un module HUD dédié. [`gameHud.ts`](../../src/hud/gameHud.ts) (~424 lignes) n’enfle pas.

## Vue d’ensemble

```mermaid
flowchart LR
  Colony["Colony.person.job"] --> View["colonyView activity et intent"]
  View --> Chip["Pastille icone DOM"]
  Hover["Survol ou selection"] --> Card["Mini-fiche nom et action"]
  View --> Card
  Scene["Transform habitant"] --> Project["projectWorldToScreen"]
  Project --> Chip
  Project --> Card
```

## 1. Vue pure

[`src/gameView/activityMarks.ts`](../../src/gameView/activityMarks.ts) rend, pour un job, l’icône Lucide, la couleur de poste, et la visibilité. `idle`, `sleep` et `hidden` n’ont pas d’icône. Les marques au sol des postes continuent de lire la couleur.

Nouveau [`src/gameView/agentMarks.ts`](../../src/gameView/agentMarks.ts) :

- liste les pastilles à peindre : un travailleur visible → icône ;
- ouvre au plus une mini-fiche : sélection si la cible est un habitant visible, sinon survol d’un habitant visible ;
- écrit le texte d’action.

Lecture de l’action, depuis `activity` et `intent` :

| Cas | Nom d’action | Précision |
| --- | ------------ | --------- |
| Cueillette, bois ou pierre vers un gisement | Cueillette / Bois / Pierre | vers le gisement |
| Construction vers un chantier | Construction | vers le chantier |
| Chasse, séchoir, ou poste sans cible | nom du poste | au poste |
| Inactif | Camp | au camp |
| Sommeil visible, près du feu | Nuit | près du feu |

Les libellés restent de la vue. Le DOM ne choisit ni gisement ni chantier.

## 2. Ancre écran

Helper de projection, à côté de [`valleyPick.ts`](../../src/mocup/scene/valleyPick.ts) ou en méthode courte sur `ValleyProject` :

- point monde : position de l’habitant, plus une hauteur de tête égale à une constante adulte multipliée par `transform.scale[1]` ;
- [`projectWorldToScreen`](../../src/mocup/scene/valleyPick.ts) vers le canvas, puis décalage du rectangle canvas, comme l’ancre du brouillon ;
- hors champ, derrière la caméra, ou habitant invisible : pastille masquée.

Un enfant ancre plus bas qu’un adulte.

## 3. HUD

- [`index.html`](../../index.html) : `#hud-agent-marks`, calque fixe au-dessus du canvas, sous les panneaux HUD.
- Nouveau [`src/hud/agentMarksHud.ts`](../../src/hud/agentMarksHud.ts) : pastille icône teintée, ou mini-fiche nom + action. `pointer-events: none`. Repositionnement chaque image ; reconstruction du DOM seulement si icône, texte ou fiche ouverte change.
- [`src/main.ts`](../../src/main.ts) : après `followColony`, projeter les ancres et peindre, comme `projectDraftAnchor`.
- Extraire les icônes et libellés de poste. Enregistrer `Mountain` sous `mountain` dans [`icons.ts`](../../src/hud/icons.ts).

## 4. Retrait des prismes

Dès que les pastilles DOM suivent les travailleurs, retirer `spawnActivityMarks` / `syncActivityMarks` de [`valleyWorldBuilder.ts`](../../src/mocup/scene/valleyWorldBuilder.ts), [`colonySceneAdapter.ts`](../../src/mocup/scene/colonySceneAdapter.ts) et [`ValleyProject.ts`](../../src/mocup/ValleyProject.ts), puis supprimer [`src/mocup/blockout/activityMarks.ts`](../../src/mocup/blockout/activityMarks.ts).

## Hors passe

- Portage, capacité individuelle, stocks en main. Idée P1, étape 2, ouverte.
- Jauges de besoins sur la mini-fiche.
- Icônes sur les bâtiments, les postes ou les gisements.
- Assets d’icônes d’étape 5 : Lucide suffit à la maquette.
- Collision de pastilles qui se chevauchent au camp serré : à juger en session, hors règle de cette passe.
