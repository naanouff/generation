# Sprint — Atelier UI (`MUI`)

**Statut :** validé  
**Date :** 2026-12-25  
**Branche :** `feature/etape-1-atelier-ui`  
**Étape :** 1

Plan : [atelier-ui.md](atelier-ui.md).  
Spécification : [../etape-1.md](../etape-1.md).  
Dossier des maquettes : [README.md](README.md).  
Sprint blockout : [sprint-maquette-da.md](sprint-maquette-da.md).  
Herbe : [sprint-herbe-perf.md](sprint-herbe-perf.md).

En cas de divergence : [../etape-1.md](../etape-1.md) > [atelier-ui.md](atelier-ui.md) > ce sprint > le code.

## Objectif

Donner à l’auteur un panneau d’atelier masquable, pour relire lumière, herbe, rendu, caméra et coût de frame. La vallée reste visible à nu dès que le panneau est masqué.

Critère de sortie : l’auteur règle la maquette sans quitter le navigateur, puis cache l’atelier pour juger le lieu. `MDA-9` et `MDS-3` sont validés.

## Socle

La maquette w3dts existe. `pnpm dev` l’ouvre. Pas de nouveau paquet. Pas de React.

`engine.perfMonitor` est déjà dans `@naanouff/w3dts-core` `0.0.38`. `InstancedMeshComponent` porte déjà `cullDistance`. Les presets caméra sont déjà dans `CAMERA`.

Fichiers prévus :

```text
src/mocup/mockupSettings.ts
src/mocup/atelierPanel.ts
src/mocup/frameDebug.ts
src/mocup/ValleyProject.ts
src/mocup/blockout/grassField.ts
src/mocup/camera.ts
src/main.ts
index.html
src/style.css
public/shader-graphs/ValleyGrassPBR.json
tests/mockupSettings.test.ts
tests/lighting.test.ts
tests/grassField.test.ts
tests/camera.test.ts
```

## TDD

Chaque palier commence par un test qui échoue, en anglais.

- Auto avance l’heure ; Jour et Nuit figent 11 h et 22 h ;
- le curseur pose une heure et met le cycle en pause ;
- densité 1 garde le champ, 0.5 en garde environ la moitié, 0 le vide ;
- le village, un chemin et la rivière restent sans instance après éclaircie ;
- draw distance max : pas de coupe extra ; une distance courte coupe les cases trop loin ;
- vent off : force 0 ; on : 0.22 ;
- les presets caméra restent dans les bornes de `CAMERA` ;
- persist : aller-retour, entrée cassée → défauts ;
- FPS : `60 FPS` et `16.7 ms`.

Hors TDD : placement du panneau, palette, lisibilité du rappel Masquer. Ces lectures se font dans le navigateur.

Pas de test GPU.

## Tickets

| Id | Titre | Dépend | Statut |
| -- | ----- | ------ | ------ |
| **MUI-0** | Consigne plan, sprint, index | — | ✅ |
| **MUI-1** | Contrats testés : lumière, herbe, caméra, persist, FPS | MUI-0 | ✅ |
| **MUI-2** | Runtime lumière, ombres, HBAO, presets caméra | MUI-1 | ✅ |
| **MUI-3** | Herbe : visibilité, densité, draw distance, vent | MUI-1 | ✅ |
| **MUI-4** | Panneau masquable, overlay FPS, persist, bouton actuel remplacé | MUI-2, MUI-3 | ✅ |
| **MUI-5** | Relecture navigateur | MUI-4 | ✅ |

## Détail

### MUI-0 — Consigne

- [x] Plan d’atelier
- [x] Ce sprint
- [x] Index documentation, maquettes, journal, idées

### MUI-1 — Contrats

- [x] Modes Auto / Jour / Nuit, pause, heure.
- [x] Densité, draw distance, vent.
- [x] Presets caméra.
- [x] Persist et format FPS.

### MUI-2 — Lumière, rendu, caméra

- [x] Auto avance l’heure. Jour et Nuit figent 11 h et 22 h.
- [x] Le curseur pose l’heure et met le cycle en pause.
- [x] Ombres on / off.
- [x] HBAO on / off, chaîne de passes gardée, tonemap alimenté.
- [x] Vue de gestion, zoom camp, reset.

### MUI-3 — Herbe

- [x] Champ visible ou masqué.
- [x] Densité par hash, instances max gardées en mémoire.
- [x] Draw distance, maximum = prairie entière en vue de gestion.
- [x] Vent via `windStrength`.
- [x] LOD actuel inchangé.

### MUI-4 — Panneau

- [x] Bouton Atelier, panneau crème / terre, groupes Lumière, Herbe, Rendu, Caméra, Debug.
- [x] Overlay FPS, ms / frame, draw calls.
- [x] Masquer et touche `H` : vallée à nu, rappel pour rouvrir.
- [x] Persist `tison.mocup.atelier`.
- [x] Bouton Jour / Nuit actuel remplacé.
- [x] WebGPU manquant : panneau masqué avec le canvas.

### MUI-5 — Relecture

Ouvrir la maquette, panneau ouvert puis masqué. Jour, nuit, auto, vue large puis zoom camp.

La passe tient si :

- lumière, herbe, rendu et caméra se règlent sans quitter le navigateur ;
- le FPS suit le coût de frame ;
- un rechargement restaure les réglages ;
- Masquer rend la vallée à nu.

L’auteur a validé `MUI-5`. `MDS-3`, `MHP-5` et `MDA-9` sont aussi validés.

Plus tard, sur la branche navmesh habitants, l’atelier reçoit trois cases Debug : Navmesh, Vision, Waypoints. Elles restent coupées au premier chargement. Ticket `NMH-7`.

## Hors sprint

- Vitesse du cycle.
- Isométrie orthographique.
- Fleurs, assets finaux.
- HUD de jeu, React.
- Package `@naanouff/w3dts-vegetation`.
- Graphe de passes dans le debug.
- Étape 2.

## Ordre d’exécution

1. MUI-1, contrats.
2. MUI-2 et MUI-3, runtime.
3. MUI-4, panneau.
4. MUI-5, relecture.

On s’arrête à MUI-5. Pas d’étape 2 dans ce sprint.
