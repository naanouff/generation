# Optimisation — étape 1.5

Passe intermédiaire, avant l’étape 2. La maquette DA est validée : on baisse son coût sans changer son look. C’est un correctif du livrable de l’étape 1, il ne relance pas la chaîne.

Sprint : [sprint-optimisation.md](sprint-optimisation.md). Suite, en 4K : [optimisation-4k.md](optimisation-4k.md). Captures de référence : [ingame/](ingame/README.md).

## Constat

Les 22 GLB de `public/models/` pèsent 88,5 Mo. Presque tout ce poids vient d’une texture PNG 2048 × 2048 par modèle. La géométrie reste légère : 400 à 5 000 triangles par modèle.

w3dts envoie chaque image en `rgba8unorm`, avec ses mipmaps (`TextureLoader.fromImageBitmap`). Une texture 2048 coûte donc environ 21 Mo de VRAM. Les 22 textures font environ 470 Mo, rien que pour l’albédo.

| Palier | VRAM par texture, mipmaps comprises |
| ------ | ----------------------------------- |
| 2048 | ≈ 21 Mo |
| 1024 | ≈ 5,6 Mo |
| 512 | ≈ 1,4 Mo |

Déjà en place, rien à reprendre :

- herbe, arbres, plantes et cailloux instanciés ;
- carte d’ombres 2048, trois cascades CSM ;
- heightfield 257 × 257.

Coûts secondaires repérés :

- les GLB se chargent en série dans `ValleyProject.initializeScene` ;
- à chaque image, le ciel et la lumière se recalculent (`applySkyHour`, `applyLighting`), et `panel.sync` écrit dans le DOM ;
- les cinq corps autres que l’homme adulte portent des clips d’animation que la maquette ne joue pas. Leur idle vient du retarget.

## Hors de portée

KTX2 / BC7 garderait les textures compressées en VRAM. w3dts sait les envoyer (`TextureLoader.fromCompressed`), et `GPUManager` demande `texture-compression-bc` depuis une version plus récente du moteur. Il reste à convertir les textures. Rangé dans [../idees.md](../idees.md).

## Décisions

- **Paliers de texture.**
  - 1024 : huttes `r8-h1`, `r8-h2`, `r8-h3`, foyer `r8-f1`, arbres `r8-v1` et `r8-v8`, source `r8-l4`, grotte `r8-l5`, six `corps-*`.
  - 512 : `r8-s2`, `r8-s4`, `r8-r1`, `r8-r2`, `r8-l3`, `r8-v2`, `r8-v4`, `r8-v5`, `r8-v6`, `r8-v7`.
  - Ajouté le 30 déc. 2026 : séchoir `r8-s5`, à 1024. Oublié jusque-là, il passe de 3,9 Mo à 128 Ko.
  - `tests/modelBudget.test.ts` tient la liste complète. Il échoue si un modèle de `public/models/` n’a pas de palier.
  - Un prop remonte à 1024 s’il devient flou au zoom camp.
- **Format :** WebP, extension glTF `EXT_texture_webp`.
- **Outil :** passe Blender ponctuelle, via le MCP Blender. Pas de nouvelle dépendance npm.
- **Sources :** les originaux 2048 restent dans [models/](models/README.md). `public/models/` reçoit les copies optimisées.
- **Clips :** les cinq corps autres que l’homme adulte ne gardent que `Walking`. L’homme adulte garde ses clips.

Estimation : environ 80 Mo de VRAM au lieu de 470, et quelques Mo à télécharger au lieu de 88,5.

## Méthode

```mermaid
flowchart LR
  mesure[MesureDepart]
  budget[TestBudget]
  webp[LectureWebP]
  blender[PasseBlender]
  charge[ChargementParallele]
  cpu[CoutParImage]
  sortie[MesureSortie]
  mesure --> budget --> webp --> blender --> charge --> cpu --> sortie
```

1. **Mesure de départ.** Même protocole que [herbe-perf.md](herbe-perf.md) : vue de gestion et zoom camp, jour. FPS, p95 de frame, draws, tas JS, octets transférés, temps jusqu’à la première image.
2. **Test de budget.** Il lit `public/models/*.glb` et vérifie :
   - texture au palier du modèle, en WebP ;
   - triangles et bornes identiques à la source, pour qu’une réexportation Blender n’abîme pas le mesh ;
   - clips attendus présents.
3. **Lecture WebP.** Les chargeurs `hutGlb` et `skinnedGlb` lisent aussi `EXT_texture_webp`, et rendent les octets avec leur type mime. L’envoi de texture, copié trois fois aujourd’hui, devient une seule fonction.
4. **Passe Blender.** Import de la source, réduction de l’image, export GLB WebP qualité 85 environ, retrait des clips inutiles.
5. **Chargement parallèle.** Tous les GLB partent ensemble au début de la scène. L’ordre de spawn ne change pas.
6. **Coût par image.** Le ciel et la lumière ne se recalculent que si l’heure a assez avancé. Le panneau n’écrit dans le DOM que si une valeur affichée change. Ce palier ne reste que si le profil montre un gain. Ici, le profil ne le montre pas : `MOP-6` est abandonné.
7. **Mesure de sortie.** Même protocole, plus des captures au zoom camp.

`MOP-6` est abandonné. Sur 45 s de profil, `applySkyHour` coûte 6,7 ms, `applyLighting` 4,7 ms, `panel.sync` 305 ms. Le coût CPU visible est le navmesh (`isClear`, environ 15 %). Quand le GPU est libre, le p95 reste à 10,1 ms, le plafond vsync. Recalculer le ciel ou le panneau moins souvent ne se voit pas.

## Mesures

Canvas 836 × 984, jour, Clair. Départ : 26 décembre 2026, avant la passe. Sortie : même jour, après les GLB WebP. Une remesure plus tard dans la journée tombe vers 50 FPS : un autre processus tenait alors environ 60 % du GPU. Cette remesure n’entre pas dans le tableau.

| Mesure | Départ | Sortie |
| ------ | ------ | ------ |
| Octets des GLB | 88,5 Mo, 101 Mo transférés, 25 requêtes | 3,96 Mo, 22 requêtes |
| VRAM textures, estimée | ≈ 470 Mo | ≈ 81 Mo |
| FPS, vue de gestion | 100 | 100 |
| p95 de frame, vue de gestion | 10,1 ms | 10,1 ms |
| FPS, zoom camp | 100 | 100 |
| p95 de frame, zoom camp | 10,1 ms | 10,1 ms |
| Draws, gestion / camp | 140 / 105 | 140 / 105 |
| Tas JS, gestion / camp | 90 Mo / 117 Mo | 117–184 Mo / 86–136 Mo |
| Dernier GLB reçu | — | 0,7 s |
| Temps jusqu’au compteur FPS | 5,0 s | ≈ 5 s |

Le téléchargement et la VRAM baissent nettement. Le temps jusqu’à la première image reste celui de la scène : herbe, navmesh, shaders. Le tas JS ne baisse pas.

## Critère de sortie

- Les captures de [ingame/](ingame/README.md) se reconnaissent : même camp, mêmes couleurs, textures nettes au zoom camp.
- Les habitants marchent et respirent comme avant.
- Le téléchargement et la VRAM des textures baissent nettement.
- Le chargement est plus court. Le p95 de frame ne monte pas.

## Écarté pour cette passe

- Toute modification du moteur w3dts.
- KTX2 / BC7, meshopt, Draco.
- Shaders et carte d’ombres, sauf si la mesure les désigne.
- Assets finaux, étape 2.
