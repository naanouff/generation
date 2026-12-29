# Atelier — UI de relecture de la maquette

Le panneau d’atelier est posé. Il reste masquable, pour juger le look, le coût et les vues, puis retrouver la vallée à nu.

![Atelier ouvert, navmesh et waypoints](ingame/10-atelier-navmesh.jpg)

Ce panneau sert la relecture DA. La maquette reste sans HUD de jeu, sans boucle, sans UI de gestion de partie. HTML, CSS et TypeScript, sans React, comme [sprint-maquette-da.md](sprint-maquette-da.md).

Sprint : [sprint-atelier-ui.md](sprint-atelier-ui.md).  
Sol : [details-sol.md](details-sol.md).  
Herbe : [herbe-perf.md](herbe-perf.md).

Depuis le 28 déc. 2026, ce panneau s’appelle « Réglages » et vit dans la grille du HUD : [../gameplay/journal-partie.md](../gameplay/journal-partie.md).

## État actuel

Le panneau d’atelier est posé dans la maquette. `MUI-5` est validé.

- Lumière : Auto, Jour et Nuit, pause, curseur d’heure. Jour fige 11 h. Nuit fige 22 h.
- Herbe : visible, densité, draw distance, vent via `windStrength`.
- Debug : FPS, ms / frame, draw calls, lus depuis `engine.perfMonitor`.
- Debug : Navmesh, Vision, Waypoints, Emprise. Coupés au premier chargement. La surface bleue du camp, les cônes jaunes, les chemins orange restants et le cercle rose d’emprise se lisent au zoom camp.
- Caméra : vue de gestion, zoom camp, reset.
- Météo : Clair, Pluie, Brouillard, Neige.
- Rendu : ombres et HBAO.

```mermaid
flowchart LR
  panel[PanneauAtelier]
  settings[MockupSettings]
  project[ValleyProject]
  grass[GrassLodHandle]
  engine[EnginePerf]
  panel --> settings
  settings --> project
  project --> grass
  engine --> panel
```

## Ce que le plan garde

- Looks jour 11 h et nuit 22 h déjà acceptés.
- Cycle de skybox de huit minutes, soleil, ombres, feu et dégradé liés à l’heure.
- Champ d’herbe dense, couleur et longueur calées sur le sol, absent de la terre.
- LOD actuel : au zoom camp, les cases lointaines restent en couche légère.
- Vue de gestion : le tapis reste lisible sur toute la prairie visible, tant que la draw distance reste au maximum.
- w3dts uniquement. Pas de nouveau paquet. Pas de React.

## UX du panneau

Un bouton **Atelier** en haut à droite ouvre un panneau étroit, palette crème et terre du bouton actuel. **Masquer** retire panneau, FPS et bouton d’action. Un petit rappel reste pour rouvrir. La touche `H` fait de même.

Groupes :

- **Lumière** — modes Auto / Jour / Nuit ; pause du cycle ; curseur d’heure 0–24 ; lecture `11:00`.
- **Herbe** — visible ; densité 0–100 %, 100 % = champ actuel ; draw distance ; vent on / off.
- **Météo** — Clair, Pluie, Brouillard, Neige. Essais de relecture : atmosphère, précipitations, sol mouillé ou enneigé. Sous Pluie, des flaques apparaissent sur la terre nue : [flaques-pluie.md](flaques-pluie.md).
- **Rendu** — ombres ; HBAO.
- **Caméra** — Vue de gestion ; Zoom camp ; Reset, même pose que la vue de gestion.
- **Debug** — FPS, ms / frame, draw calls ; Navmesh ; Vision ; Waypoints ; Emprise.

Défauts au premier chargement : Auto, cycle en marche, heure 11, herbe visible à 100 %, draw distance ouverte, vent, météo claire, ombres et HBAO actifs, caméra de gestion, panneau ouvert, debug visible, navmesh, vision, waypoints et emprise masqués.

Persistance : `localStorage`, clé `tison.mocup.atelier`. Une entrée invalide revient aux défauts. La pose libre de caméra reste hors mémoire.

Draw distance : le maximum laisse la prairie entière, pour relire la vue de gestion. Baisser le curseur sert à mesurer le coût. La prairie lointaine peut alors s’éclaircir.

## Lumière

- **Auto** avance l’heure, comme aujourd’hui.
- **Jour** fige 11 h. **Nuit** fige 22 h. L’auteur peut juger les looks acceptés.
- Le curseur pose une heure et met le cycle en pause.
- Relancer Auto reprend depuis l’heure courante.

## Herbe

Les instances du champ actuel restent en mémoire. La densité éclaircit par hash, sans recollecter le heightfield. Les buffers GPU se repackent au relâchement du curseur.

- densité `1` garde le champ ;
- densité `0.5` garde environ la moitié, de façon stable ;
- densité `0` ou herbe masquée vide le champ ;
- le village, les chemins, les berges et l’eau restent sans brin.

Le vent passe par une propriété `windStrength` : `0.22` sur l’herbe, `0.34` sur les fleurs, `0.16` sur les buissons, `0.08` sur les arbres, `0` à l’arrêt.

## Rendu et caméra

Ombres : `renderer.shadowsEnabled`, et la passe `01_Shadows` si le graphe l’exige. Les cascades CSM restent en fit `frustum`.

HBAO : la chaîne de passes reste en place. L’intensité et le nombre de pas tombent à 0 quand l’effet est coupé, pour que le tonemap reçoive encore une couleur.

Caméra : réutiliser la pose de `configureCamera`. Zoom camp = `CAMERA.minDistance`, même foyer, mêmes angles. Reset = vue de gestion.

## Contrats testables

Chaque comportement commence par un test rouge, en anglais, sans GPU.

- Auto avance l’heure ; Jour et Nuit figent 11 h et 22 h ; le curseur pose une heure et met le cycle en pause.
- Densité 1 garde le champ ; 0.5 garde environ la moitié ; 0 vide le champ. Village, chemins et eau restent vides.
- Draw distance max : pas de coupe extra. Une distance courte coupe les cases trop loin.
- Vent off : force 0 ; on : herbe 0.22, fleurs 0.34, buissons 0.16, arbres 0.08.
- Presets caméra : distances et angles déjà bornés par `CAMERA`.
- Persist : aller-retour des réglages ; entrée cassée → défauts.
- FPS : formatage `60 FPS` / `16.7 ms`.
- Waypoints restants depuis l’agent jusqu’à l’arrivée ; cône de vision devant l’agent ; navmesh en un seul mesh bleu, relevé de 12 cm, avec ses bords ; cercle d’emprise du rayon de corps.

Hors TDD : placement du panneau, chaleur de la palette, lisibilité du rappel Masquer. Ces lectures se font dans le navigateur.

## Fichiers prévus

```text
src/mocup/mockupSettings.ts
src/mocup/atelierPanel.ts
src/mocup/frameDebug.ts
src/mocup/ValleyProject.ts
src/mocup/navDebug.ts
src/mocup/navRuntime.ts
src/mocup/blockout/grassField.ts
src/mocup/camera.ts
src/main.ts
index.html
src/style.css
public/shader-graphs/ValleyGrassPBR.json
tests/mockupSettings.test.ts
tests/navDebug.test.ts
tests/lighting.test.ts
tests/grassField.test.ts
tests/camera.test.ts
```

`ValleyProject` orchestre. Le panneau ne calcule ni l’heure, ni la densité, ni le FPS.

## Mesure de sortie

Ouvrir `pnpm dev`. Panneau ouvert, puis masqué.

La passe tient si :

- Auto, Jour, Nuit, pause et curseur d’heure se lisent tout de suite ;
- densité, draw distance, vent et masque d’herbe changent vraiment la prairie ;
- ombres et HBAO se coupent et se rallument ;
- les presets caméra retrouvent la vue de gestion et le zoom camp ;
- le FPS bouge avec le coût de frame ;
- Navmesh, Vision, Waypoints et Emprise s’affichent et se cachent chacun ;
- un rechargement restaure les réglages ;
- Masquer rend la vallée à nu, pour la relecture DA.

## Écarté pour cette passe

- vitesse du cycle ;
- isométrie orthographique ;
- assets finaux ;
- HUD de jeu, React ;
- package `@naanouff/w3dts-vegetation` ;
- graphe de passes dans le debug ;
- étape 2.
