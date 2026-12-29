# Variété d’abris

**Statut :** spécifié, code en attente  
**Étape :** 2 — maquette gameplay  
**Spécification :** [../etape-2.md](../etape-2.md)  
**Plan parent :** [camp-organique.md](camp-organique.md)  
**Sprint :** [sprint-variete-abris.md](sprint-variete-abris.md)  
**Placement et gisements :** [placement-gisements.md](placement-gisements.md)  
**Orientation des chantiers :** [orientation-chantier.md](orientation-chantier.md)  
**Sélection :** [selection.md](selection.md)  
**Dossier :** [README.md](README.md)

Les trois GLB de hutte `r8` existent déjà. Les deux abris de départ les utilisent. Toute hutte posée par le joueur, et les fantômes de hutte, chargent encore `r8-h2`. Cette passe donne à chaque hutte une silhouette du même camp, sans changer le coût, le logement, la pose ni la porte.

Nom de travail : `VAB`. Elle ne change aucune règle de saison, de coût ou de logement. Elle n’ajoute pas de décision de jeu : `MGP-6` reste ouvert.

## Constat dans le code actuel

1. **Deux huttes de départ distinctes.** [`spawnCampHuts`](../../src/mocup/blockout/hutModels.ts) pose `hutModelForShelter(0)` donc `r8-h1`, puis `hutModelForShelter(1)` donc `r8-h3`.
2. **Huttes dynamiques tamponnées.** [`dynamicStructures.ts`](../../src/mocup/scene/dynamicStructures.ts) ignore `hut:0` et `hut:1`, puis charge `hutModelForShelter(2)` donc `r8-h2` pour toute autre hutte.
3. **Fantômes tamponnés.** [`campGhost.ts`](../../src/mocup/blockout/campGhost.ts) spawn le fantôme de hutte avec `hutModelForShelter(2)`. Draft et `site` montrent donc toujours `r8-h2`.
4. **Instance sans variante.** [`StructureInstance`](../../src/game/model/campPreset.ts) porte `id`, `kind`, `position`, `yaw`, `state`. Rien ne dit quelle silhouette la hutte doit garder.
5. **Porte déjà calée sur `yaw`.** [`hutStay.ts`](../../src/gameView/hutStay.ts) fait rentrer et sortir par la porte selon l’orientation. La variante ne doit pas déplacer cette porte hors du `yaw`.

La DA déjà validée reste la cible : GLB `r8`, silhouettes fortes, même palier de détail.

## Décisions

- **Trois silhouettes, pas une nouvelle hutte.** `r8-h1`, `r8-h2` et `r8-h3` suffisent. Pas de Meshy, pas d’échelle variable, pas de props autour de l’abri.
- **Variante déterministe.** À la pose, l’instance reçoit une variante tirée de la graine de partie et de l’id. Une même partie relue, ou rejouée avec la même graine, garde les mêmes silhouettes.
- **Abris de départ inchangés.** `hut:0` reste `r8-h1`, `hut:1` reste `r8-h3`.
- **Fantôme aligné.** Draft et chantier `site` montrent la même variante que le bâtiment fini.
- **Pose joueur conservée.** Le joueur garde `yaw`. Pas d’orientation automatique vers le feu. L’emprise reste circulaire.
- **Pas de gproc dans cette passe.** Alterner trois GLB suffit. L’enveloppe procédurale est dans [camp-organique.md](camp-organique.md).
- **Isolation moteur préservée.** `src/game/` porte la variante (`r8-h1` | `r8-h2` | `r8-h3`), sans import `@naanouff/w3dts-*`. Le chargement GLB reste dans la présentation.

## Vue d’ensemble

```mermaid
flowchart LR
  Pose[PoseHutte]
  Variante[VarianteGraineEtId]
  Instance[StructureInstance]
  Fantome[FantomeDraftOuSite]
  Mesh[GLB r8]
  Pose --> Variante --> Instance
  Instance --> Fantome
  Instance --> Mesh
  Fantome --> Mesh
```

## 1. Simulation : variante stable

Dans `src/game/` :

- `StructureInstance` gagne un champ de variante, seulement pour `kind === 'hut'` ;
- à `startConstruction` d’une hutte, la variante est fixée une fois, à partir de `colony.seed` et de l’id ;
- `hut:0` et `hut:1` reçoivent explicitement `r8-h1` et `r8-h3` ;
- séchoir et entrepôt n’ont pas de variante ;
- une commande `build` ne laisse pas le joueur choisir la silhouette dans cette passe.

Le tirage ne doit pas consommer le générateur de la colonie d’une façon qui changerait un autre hasard déjà visible (chasse, coup de froid). Un hash de `seed` et d’id suffit.

## 2. Présentation : même mesh du fantôme au bâtiment

- [`hutModels.ts`](../../src/mocup/blockout/hutModels.ts) résout un id de variante vers l’URL `r8`.
- [`dynamicStructures.ts`](../../src/mocup/scene/dynamicStructures.ts) charge le GLB de la variante de l’instance.
- [`campGhost.ts`](../../src/mocup/blockout/campGhost.ts) montre cette même variante dès le draft, puis pendant le chantier.
- Le picking, les contours et la sélection lisent le modèle affiché, comme après le correctif de contours du 28 déc. 2026.
- La porte de nuit continue de suivre `yaw`.

Les trois GLB sont déjà dans le prefetch de [`modelPrefetch.ts`](../../src/mocup/blockout/modelPrefetch.ts).

## Hors passe

- Nouvelle hutte, variation d’échelle, props de seuil.
- Emprise non circulaire, orientation automatique.
- Enveloppe gproc, `MeshAsset`, graphe identité.
- Séchoir ou entrepôt à plusieurs silhouettes.
- Toute règle de logement, de coût ou de saison.

## Critère de sortie

- une hutte construite n’est plus toujours `r8-h2` ;
- le fantôme montre la même hutte que le bâtiment fini ;
- `hut:0` et `hut:1` ne changent pas ;
- la capture reste dans la DA `r8` ;
- `src/game/` reste sans w3dts ;
- tests, `pnpm check`, `pnpm build`, session `pnpm dev`.
