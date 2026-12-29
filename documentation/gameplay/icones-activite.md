# Icônes d’activité au-dessus des habitants

**Statut :** livré  
**Étape :** 2 — maquette gameplay  
**Spécification :** [../etape-2.md](../etape-2.md)  
**Sprint :** [sprint-icones-activite.md](sprint-icones-activite.md)  
**Sélection :** [selection.md](selection.md)  
**Modèle de données :** [modele-donnees.md](modele-donnees.md)  
**Dossier :** [README.md](README.md)

Le jour, un travailleur visible porte l’icône Lucide de son poste, teintée de la couleur déjà lue au sol. Le survol ou la sélection ouvre une mini-fiche : nom et action en cours. Les ressources transportées et la capacité individuelle restent hors de cette passe : la simulation ne les porte pas encore.

## État livré

1. **Plus de prisme 3D.** `src/mocup/blockout/activityMarks.ts` a disparu. Les pastilles sont du DOM ancré dans `#hud-agent-marks`.
2. **Icône et couleur.** [`src/gameView/activityMarks.ts`](../../src/gameView/activityMarks.ts) rend, pour un job, l’icône Lucide et la couleur. `idle`, `sleep` et `hidden` n’ont pas d’icône. Les marques au sol des postes ([`selectionMark.ts`](../../src/mocup/scene/selectionMark.ts)) lisent la même table.
3. **Une seule source de libellés.** [`src/gameView/jobLabels.ts`](../../src/gameView/jobLabels.ts) porte `JOB_ICONS` et `JOB_LABELS`. [`icons.ts`](../../src/hud/icons.ts) enregistre `mountain`.
4. **Action peinte.** [`src/gameView/agentMarks.ts`](../../src/gameView/agentMarks.ts) liste les pastilles et écrit le texte d’action depuis `activity` et `intent`.
5. **Ancre de tête.** [`src/mocup/scene/agentMarkAnchor.ts`](../../src/mocup/scene/agentMarkAnchor.ts) projette la tête selon `transform.scale`. Un enfant ancre plus bas qu’un adulte.
6. **Aucun stock n’est porté.** [`Person`](../../src/game/colony.ts) a un `job`. La récolte crédite le camp tout de suite.

## Décisions

- **Passe de lisibilité d’étape 2.** Les graphismes provisoires restent acceptés. Aucun chiffre de [`src/game/balance.ts`](../../src/game/balance.ts) ne bouge. `src/game/` reste hors w3dts.
- **Plus de prisme 3D.** Les pastilles sont du DOM ancré, même famille que `#hud-draft-actions`. Le rendu 3D de la vallée reste w3dts ; l’icône n’est pas un mesh.
- **Un travailleur visible porte l’icône de son `activity`.** La teinte de fond reprend la couleur de poste déjà lue par les marques au sol.
- **Pas d’icône** pour un inactif, un dormeur, un mort, ou un habitant caché dans sa hutte.
- **Survol ou sélection d’un habitant visible : une mini-fiche.** Contenu de cette passe : nom, et action en cours. L’action lit `activity` et `intent`. Les jauges de faim, froid et santé restent dans `#hud-inspect`.
- **Inactif ou visible la nuit près du feu :** pas d’icône permanente ; la mini-fiche s’ouvre quand même au survol ou à la sélection.
- **Les pastilles laissent passer le pointeur** (`pointer-events: none`). Le clic reste celui de la sélection `SEL`.
- **Hauteur d’ancrage : tête réelle.** `transform.scale` de l’âge, plus un décalage fixe.
- **Une mini-fiche à la fois.** La sélection d’un habitant l’emporte ; sinon le survol d’un habitant.
- **Icônes et libellés de poste : une seule source.** `JOB_ICONS` et `JOB_LABELS` vivent dans `jobLabels.ts`. `mountain` est dans le registre Lucide.
- **Peinture hors de `ValleyProject`.** La projection reste dans la scène ; la peinture vit dans [`src/hud/agentMarksHud.ts`](../../src/hud/agentMarksHud.ts).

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

[`src/gameView/agentMarks.ts`](../../src/gameView/agentMarks.ts) :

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

[`src/mocup/scene/agentMarkAnchor.ts`](../../src/mocup/scene/agentMarkAnchor.ts) :

- point monde : position de l’habitant, plus une hauteur de tête égale à une constante adulte multipliée par `transform.scale[1]` ;
- [`projectWorldToScreen`](../../src/mocup/scene/valleyPick.ts) vers le canvas, puis décalage du rectangle canvas, comme l’ancre du brouillon ;
- hors champ, derrière la caméra, ou habitant invisible : pastille masquée.

Un enfant ancre plus bas qu’un adulte.

## 3. HUD

- [`index.html`](../../index.html) : `#hud-agent-marks`, calque fixe au-dessus du canvas, sous les panneaux HUD.
- [`src/hud/agentMarksHud.ts`](../../src/hud/agentMarksHud.ts) : pastille icône teintée, ou mini-fiche nom + action. `pointer-events: none`. Repositionnement chaque image ; reconstruction du DOM seulement si icône, texte ou fiche ouverte change.
- [`src/main.ts`](../../src/main.ts) : après `followColony`, projeter les ancres et peindre, comme `projectDraftAnchor`.
- [`src/gameView/jobLabels.ts`](../../src/gameView/jobLabels.ts) porte les icônes et libellés de poste. `Mountain` est enregistré sous `mountain` dans [`icons.ts`](../../src/hud/icons.ts).

## 4. Retrait des prismes

Les pastilles DOM suivent les travailleurs. `spawnActivityMarks` / `syncActivityMarks` ont quitté [`valleyWorldBuilder.ts`](../../src/mocup/scene/valleyWorldBuilder.ts), [`colonySceneAdapter.ts`](../../src/mocup/scene/colonySceneAdapter.ts) et [`ValleyProject.ts`](../../src/mocup/ValleyProject.ts). `src/mocup/blockout/activityMarks.ts` est supprimé.

## Hors passe

- Portage, capacité individuelle, stocks en main. Idée P1, étape 2, ouverte.
- Jauges de besoins sur la mini-fiche.
- Icônes sur les bâtiments, les postes ou les gisements.
- Assets d’icônes d’étape 5 : Lucide suffit à la maquette.
- Collision de pastilles qui se chevauchent au camp serré : vu en session, hors règle de cette passe.
