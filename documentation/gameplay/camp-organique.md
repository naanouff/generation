# Camp organique, procédural sous DA

**Statut :** spécifié, code en attente  
**Étape :** 2 — maquette gameplay  
**Date :** 2026-12-28  
**Cadrage :** [../cadrage.md](../cadrage.md)  
**Roadmap :** [../roadmap.md](../roadmap.md)  
**Spécification :** [../etape-2.md](../etape-2.md)  
**Passe suivante :** [variete-abris.md](variete-abris.md), sprint [sprint-variete-abris.md](sprint-variete-abris.md)  
**Dossier :** [README.md](README.md)

Foundation assemble un camp organique avec un moteur maison (Hurricane), un kit de pièces, et des habitants qui posent eux-mêmes l’habitat dans une zone peinte. Tison retient une tranche plus étroite : look de huttes distinctes, implantation hors grille, chemins nés des trajets, joueur qui pose encore chaque chantier. Le procédural plus large — champs, reboisement, palissades, végétation de saison — reste un horizon, sous la DA actuelle.

## Verdict

Oui, pour la tranche retenue.

Déjà livré :

- placement libre et rotation, [`PLG`](placement-gisements.md) et [`OCH`](orientation-chantier.md) ;
- trois GLB de hutte `r8` ;
- chemins nés des trajets, [`TCH`](usure-chemins.md).

Encore tamponné : toute hutte construite par le joueur, et les fantômes de hutte, chargent uniquement `r8-h2`.

Hors de cette voie, à cette étape : morphing de mesh entre voisins, zones résidentielles, outil monuments. `MGP-6` reste ouvert : la saison tient, la rejouabilité ne donne pas encore envie de relancer, y compris après `BAN`. Une passe de look ne remplace pas une décision de jeu.

## Décisions

- Look : chaque abri a une silhouette distincte, le camp n’est pas tamponné.
- Plan : bâtiments hors grille, implantés de biais. Livré.
- Chemins : la terre suit les pas. Livré par `TCH`.
- Pose joueur conservée, comme Banished. Pas de bascule Foundation (peindre une zone, la colonie construit).
- Plus tard : champs, zones de reboisement, palissades, murets et murs procéduraux, calés sur le terrain.
- Plus tard : végétation et ressources procédurales, évolutives avec météo et saisons, sans perdre l’instancing GPU.
- Tout procédural conserve le niveau de qualité de la DA actuelle.

## Ce que Foundation fait, et ce que Tison retient

```mermaid
flowchart TB
  subgraph foundation [Foundation]
    Paint[PeindreUneZone]
    AutoPlace[HabitantsPosentFondations]
    Morph[MeshQuiSeDeforme]
    PathsF[RuesNeesDesTrajets]
    Monuments[OutilMonuments]
  end
  subgraph tisonNow [DejaDansTison]
    Place[JoueurPoseXYZYaw]
    FreeYaw[PlanHorsGrille]
    PathsT[UsureTCH]
  end
  subgraph tisonNext [PasseVAB]
    Variants[TroisGLBDeHutte]
  end
  subgraph tisonLater [Horizon]
    Draw[ChampsReboisementMurs]
    Season[VegetationSaisonsMeteo]
  end
  Paint -.-> AutoPlace
  Morph -.-> Monuments
  Place --> FreeYaw
  FreeYaw --> PathsT
  Place --> Variants
  Draw --> Season
  PathsF --> PathsT
```

Retenu pour la passe `VAB` :

- **Look.** Chaque hutte se lit comme un abri du même camp, silhouette déjà validée (`r8-h1`, `r8-h2`, `r8-h3`).
- **Plan.** Le joueur pose où il veut, de biais. Livré.
- **Chemins.** La terre d’usage suit les pas. Livré.
- **Pose joueur.** Hutte, séchoir et entrepôt restent des chantiers posés.

Hors tranche, rangé dans [../idees.md](../idees.md) :

- zone d’habitat peinte, fondations posées par les habitants ;
- morphing de volume entre deux voisins ;
- kit modulaire de pièces, assemblage unique à chaque pose ;
- outil monuments ;
- habitat qui change d’aspect avec la densité ou le rang.

Ces idées n’entrent pas dans l’étape 2. Un kit de pièces, s’il revient, attend le blocking d’étape 4 ou les assets d’étape 5.

## État actuel du camp

`PLG`, `PFB`, `OCH`, `TCH`, `ICA` et `BAN` sont livrés. [`StructureInstance`](../../src/game/model/campPreset.ts) porte `position` et `yaw`. [`validateStructurePlacement`](../../src/game/systems/placement.ts) valide rive, pente, rivière, emprise circulaire et seuil de porte.

Le look des huttes tamponne encore :

- les deux huttes de départ utilisent `r8-h1` et `r8-h3` via [`hutModelForShelter`](../../src/mocup/blockout/hutModels.ts) ;
- toute hutte dynamique charge `hutModelForShelter(2)` donc `r8-h2` — [`dynamicStructures.ts`](../../src/mocup/scene/dynamicStructures.ts) ;
- les fantômes de hutte, draft et site, chargent aussi `r8-h2` — [`campGhost.ts`](../../src/mocup/blockout/campGhost.ts) ;
- le séchoir et l’entrepôt restent un GLB chacun.

Les chemins ne sont plus des polylignes `PATHS`. [`groundWear.ts`](../../src/mocup/blockout/groundWear.ts) dépose la terre sous les pas.

Les gisements et la forêt vivent déjà en lots GPU. Un feuillu d’hiver, un buisson nu, des champignons d’automne changent de lot ou de visibilité. L’herbe, elle, ne suit pas encore la saison.

`src/game/` n’importe pas `@naanouff/w3dts-*`. Tout rendu 3D passe par w3dts.

## Pourquoi c’est tenable dans w3dts

- Un GLB de hutte pèse environ 900 tris. Alterner trois meshes déjà en cache ne change pas le budget B.
- w3dts charge, pose, tourne et instancie. Le helper [`draftHelper.ts`](../../src/mocup/blockout/draftHelper.ts) montre qu’un mesh procédural simple tient dans le moteur.
- Le parseur GLB du projet lit en général une primitive. Un assemblage modulaire Hurricane n’existe pas, et n’est pas requis pour `VAB`.
- `w3dts-core` `0.0.38` sait cacher un `geometry-graph`, mais Tison n’exécute aucun graphe de géométrie aujourd’hui. L’exécution vit dans `@naanouff/w3dts-gproc` `0.2.9`, absent de `package.json`.
- La simulation peut porter une variante stable sur l’instance, sans import moteur.
- Les chemins organiques sont déjà un masque de sol, pas un mesh de rue.
- Un GLB existant ne devient pas un générateur. Il devient une pièce d’auteur dans un graphe `gproc`.

Contraintes :

- étape 2 encore ouverte, critère = envie de relancer ;
- TDD, `src/game/` isolé, pas d’autre moteur 3D ;
- tout procédural garde la DA actuelle, l’instancing GPU, et la pose joueur.

## Transformer un GLB existant en graphe procédural

Un GLB `r8` n’est pas un graphe. On ne le convertit pas en nœuds qui redessinent la hutte, l’arbre ou le buisson. On l’enveloppe : le mesh d’auteur reste la source de vérité visuelle ; le graphe choisit, pose, disperse, change de saison.

`VAB` n’a pas besoin de cette enveloppe. Alterner trois GLB suffit. L’enveloppe sert les horizons : palissades, champs, reboisement, saisons, sans perdre la DA.

### Ce que le dépôt fait aujourd’hui

[`parseHutGlb`](../../src/mocup/blockout/hutGlb.ts) lit `meshes[0].primitives[0]`, applique la rotation du nœud, garde UV et texture WebP, puis [`spawnMesh`](../../src/mocup/blockout/spawn.ts) crée un `Mesh` w3dts. La source de rivière est l’exception : [`parseRiverSourceGlb`](../../src/mocup/blockout/hutGlb.ts) sépare jardin et eau, avec rotation et translation du nœud d’eau. Les gisements et la forêt passent déjà par `InstancedMeshComponent`. Aucun fichier `geometry-graph` n’existe dans `public/`.

### Ce que w3dts fournit, hors dépendance actuelle

Paquet : `@naanouff/w3dts-gproc` `0.2.9`, aligné sur `w3dts-core` `0.0.38`. Il reste dans l’écosystème w3dts. `@naanouff/w3dts-vegetation` s’appuie dessus pour des générateurs d’arbres ; ces générateurs ne remplacent pas les GLB `r8` tant que leur capture ne tient pas la DA.

Pièces utiles :

- `loadGlbToGeometrySet(url | ArrayBuffer)` → `GeometrySet` (positions, normales, UV, faces). Il concatène **tous** les meshes et primitives. Il n’applique **pas** la rotation du nœud glTF. Il lit les buffers, pas les images (`loadImages: false`). L’albédo WebP reste chargé comme aujourd’hui, puis posé sur le `Material`.
- `meshToGeometrySet(mesh)` : reconstruit un `GeometrySet` depuis un `Mesh` w3dts stride 20, donc depuis les buffers déjà produits par le parseur Tison.
- Nœud `MeshAsset` : propriété `collection` / `assetId`, sorties `geometry` et `instances`. Il résout `ExecutionContext.meshAssets` ou `getMeshAsset`.
- `GProcComponent.meshAssets` et `meshInputBindings` : la présentation précharge les pièces, le graphe ne fetch pas tout seul. `meshInputBindings` pointe une clé d’asset vers un nom de mesh moteur déjà enregistré.
- `GProcExecutor.execute` / `executeGProcInWorker` → `geometrySetToEngineMesh` (`GPROC_VERTEX_STRIDE = 20`, comme le moteur) → `Mesh` w3dts. S’il y a un domaine Instance, le résultat porte `instanceData` et un mesh prototype.
- `createGProcSystem` recuit quand `isDirty`. `bootstrapGProcRuntime` enregistre les nœuds.
- Nœuds d’horizon déjà présents : `Switch` / `IndexSwitch`, `TransformGeometry`, `InstanceOnPoints`, `DistributePointsOnFaces`, `PrimitivePolyline`, `CurveToMesh`, `JoinGeometry`.
- `metadata.assets` du graphe liste les clés GLB attendues.
- `metadata.meshLod` : s’il n’est pas `false`, gproc injecte un MeshLOD avant `GroupOutput`. Pour le cook identité, le mettre à `false`.

Les habitants skinnés (`corps-*.glb`, banque d’animation) restent hors de ce pipeline. gproc ne porte pas le squelette.

### Pipeline, GLB par GLB

```mermaid
flowchart LR
  Glb["GLB r8 public/models"]
  Load["parseHutGlb Mesh puis meshToGeometrySet"]
  Asset["meshAssets assetKey"]
  Graph["Graphe MeshAsset"]
  Cook["GProcExecutor"]
  Mesh["Mesh w3dts plus Material actuel"]
  Scene["SceneNode ou InstancedMesh"]
  Glb --> Load --> Asset --> Graph --> Cook --> Mesh --> Scene
```

1. **Garder le GLB.** Les fichiers de [`public/models/`](../../public/models/) restent la source. On ne les remesh pas, on ne les régénère pas.
2. **Obtenir un GeometrySet identique à la maquette.** Deux charges, une seule vérité visuelle :
   - **Voie DA, recommandée pour le spike.** Partir des buffers déjà produits par [`parseHutGlb`](../../src/mocup/blockout/hutGlb.ts) (rotation de nœud, UV, min/max), construire le `Mesh` comme aujourd’hui, puis `meshToGeometrySet(mesh)`. La texture WebP reste sur le `Material` actuel, via [`uploadGlbTexture`](../../src/mocup/blockout/uploadGlbTexture.ts).
   - **Voie gproc brute.** `loadGlbToGeometrySet('/models/r8-h1-hutte-gauche.glb', { fromCoordinateSystem: 'engine_y_up' })`. Cette voie n’est identité que si le GLB n’a qu’une primitive, sans rotation de nœud utile. Sinon elle diverge de la maquette : primitives fusionnées, axes non tournés.
3. **Une pièce = un MeshAsset.** Hutte, séchoir, arbre : une clé. Source de rivière : deux clés, `r8-l4-garden` et `r8-l4-water`, chacune avec son matériau. Ne pas concaténer jardin et eau.
4. **Enregistrer la pièce.** `meshAssets['r8-h1'] = geometrySet`. Même clé dans `metadata.assets` et dans la propriété `collection` du nœud `MeshAsset`.
5. **Graphe identité.** Un nœud `MeshAsset` → `GroupOutput` (socket `geometry`). `metadata.meshLod: false`. Paramètres vides. Échelle et pose restent celles de [`hutPlacement`](../../src/mocup/blockout/hutModels.ts) (`HUT_WORLD_HEIGHT`, `HUT_GROUND_SINK`), hors graphe.
6. **Relecture DA.** Capture à côté de la hutte actuelle. Si la silhouette, la texture, l’orientation ou l’enfoncement bougent, l’enveloppe n’est pas bonne. `loadGlbToGeometrySet` n’entre en production qu’après avoir égalé cette capture.
7. **Seulement ensuite, le graphe fait quelque chose.** Exemples :
   - hutte : `IndexSwitch` entre `r8-h1` `r8-h2` `r8-h3`, graine = variante déjà prévue par `VAB` ;
   - feuillu : `Switch` saison entre `r8-v1` et `r8-v12` ;
   - buisson : `Switch` baies / nu entre `r8-v9` et `r8-v2` ;
   - champ ou reboisement : `DistributePointsOnFaces` sur le polygone drapé, puis `InstanceOnPoints` du GLB de plant ou d’arbre ;
   - palissade : `PrimitivePolyline` suivant le tracé, hauteurs lues sur le heightfield côté hôte, puis `InstanceOnPoints` d’un pieu. Un pieu `r8` dédié n’existe pas encore : il faudra un GLB d’auteur au même palier DA, pas un cylindre gris.
8. **Rendu.** Une pièce unique (hutte, séchoir) : `Mesh` + matériau actuel. Une famille répétée (plants, pieux, arbres) : garder `InstancedMeshComponent`, prototype = GeometrySet cuit, matrices = instances du graphe. Jamais un `SceneNode` par brin.
9. **Simulation.** `src/game/` ne connaît que l’id d’asset, la variante, la saison, le contour. Le cook gproc reste dans la présentation w3dts.

### Premier graphe identité, forme

```json
{
  "id": "hut-r8-h1",
  "version": 1,
  "nodes": [
    {
      "id": "hut",
      "type": "MeshAsset",
      "position": { "x": 0, "y": 0 },
      "inputs": [],
      "outputs": [
        { "id": "geometry", "name": "geometry", "type": "geometry" },
        { "id": "instances", "name": "instances", "type": "geometry" }
      ],
      "properties": { "collection": "r8-h1" }
    },
    {
      "id": "out",
      "type": "GroupOutput",
      "position": { "x": 240, "y": 0 },
      "inputs": [{ "id": "geometry", "name": "geometry", "type": "geometry" }],
      "outputs": [],
      "properties": {}
    }
  ],
  "links": [
    {
      "id": "hut-out",
      "fromNodeId": "hut",
      "fromSocketId": "geometry",
      "toNodeId": "out",
      "toSocketId": "geometry"
    }
  ],
  "metadata": {
    "assets": { "r8-h1": "/models/r8-h1-hutte-gauche.glb" },
    "meshLod": false
  }
}
```

`GroupOutput` lit le socket `geometry`. Ce JSON dit l’intention : une pièce d’auteur, aucune déformation, pas de LOD automatique.

### Ce que l’enveloppe s’interdit

- Recréer une hutte avec `PrimitiveCube`, bruit, ou booléens Manifold.
- Remplacer `r8-v1` par un arbre généré `w3dts-vegetation` sans relecture DA.
- Déformer le mesh d’une hutte pour coller au voisin.
- Prendre `loadGlbToGeometrySet` pour un équivalent de `parseHutGlb` : il fusionne les primitives et ignore la rotation de nœud.
- Laisser MeshLOD s’injecter sur un cook identité.
- Cuire le graphe à chaque image. Un changement de saison ou de variante marque `isDirty`, comme aujourd’hui un swap de lot.
- Faire porter le chargement GLB par `src/game/`.

### Ordre par rapport à VAB

1. `VAB` : choisir parmi les trois GLB, sans gproc.
2. Spike d’enveloppe : une hutte, graphe identité, capture DA.
3. Puis seulement graphes de saison, scatter et polyligne, famille par famille.

Le spike n’entre pas dans l’étape 2 tant que `MGP-6` demande d’abord une décision de jeu. Il se prépare ici pour que « procédural » veuille dire : GLB `r8` + graphe w3dts, dans le même look. Pas d’ajout de `@naanouff/w3dts-gproc` tant que le spike d’enveloppe n’est pas demandé.

## Passe VAB — variété d’abris

Le détail est dans [variete-abris.md](variete-abris.md). Elle ne change aucune règle de saison, de coût ou de logement.

1. **Variante déterministe.** À la pose d’une hutte, l’instance reçoit `r8-h1`, `r8-h2` ou `r8-h3`, tirée de la graine et de l’id. Une même partie relue garde les mêmes silhouettes. `hut:0` reste `r8-h1`, `hut:1` reste `r8-h3`.
2. **Fantômes alignés.** Draft et `site` montrent la même variante que le bâtiment fini.
3. **Présentation.** [`dynamicStructures.ts`](../../src/mocup/scene/dynamicStructures.ts), [`campGhost.ts`](../../src/mocup/blockout/campGhost.ts) et le picking de sélection lisent la variante. La porte de nuit continue de suivre `yaw` ([`hutStay.ts`](../../src/gameView/hutStay.ts)).
4. **Chemins.** Ne pas recoder `TCH`.

Hors `VAB` : nouvelle hutte Meshy, variation d’échelle, props autour de chaque abri, emprise non circulaire, orientation automatique vers le feu. Le joueur garde `yaw`. Trois silhouettes suffisent à la saison d’étape 2.

## Ordre recommandé

1. Plan consigné. Sprint `VAB` prêt. Code `VAB` seulement si l’auteur le demande.
2. Si l’auteur le demande, implémenter `VAB` en TDD.
3. Rejouer une saison. Si la boucle reste contemplative, le prochain levier reste le gameplay (`MGP-6`).
4. Spike d’enveloppe gproc : un GLB `r8` en graphe identité, capture DA.
5. Plus tard seulement : dessin procédural de champs, reboisement, palissades, murets et murs ; végétation et ressources qui suivent saisons et météo, via `MeshAsset` + scatter / switch / polyline. Chaque passe se relit contre la DA actuelle.

## Horizon : dessin procédural calé sur le terrain

Le joueur dessine un champ, une zone de reboisement, une palissade, un muret ou un mur. La forme générée suit le relief.

C’est réaliste, et plus proche du dépôt que le morphing de huttes : heightfield, usure `TCH`, instancing d’arbres et de pierres, helper procédural de pose.

- **Champs.** Contour côté simulation. Terre cultivée peinte sur le heightfield. Plants = GLB d’auteur passés en `MeshAsset`, dispersés par `DistributePointsOnFaces` + `InstanceOnPoints`. Pente, eau et bâtiments refusent ou éclaircissent.
- **Reboisement.** Même geste de zone, déjà préparé par l’idée de déboisement dessiné et `selectHarvestTarget`. Jeunes arbres = GLB `r8` (ou palier d’auteur suivant) instanciés sur le relief, hors berges et hors camp.
- **Palissades, murets, murs.** Polyligne `gproc`. Pieux, pierres ou pans = `MeshAsset` instanciés, chaque pièce sur `sampleValleyHeight`, raccord simple aux angles. Le navmesh traite le tracé comme obstacle.

La simulation reste dans `src/game/` : contour ou polyligne, type, état. w3dts drape, sème et instancie.

Les champs appartiennent à la sédentarisation, déjà nommée dans le cadrage. La zone de déboisement est une idée d’étape 2 reportée. Palissade néolithique, muret puis mur de cité suivent la courbe des ères. Rien de cela n’entre dans `VAB`.

## Horizon : végétation et ressources, saisons et météo

La végétation et les ressources évoluent avec la météo et les saisons, sans perdre l’instancing GPU.

Déjà en place, encore partiel :

- gisements rive camp en lots [`InstancedMeshComponent`](../../src/mocup/scene/resourceNodeScene.ts) ;
- swap de lot selon `remaining` et la saison ;
- forêt décorative qui échange le mesh du même lot dans [`valleyTrees.ts`](../../src/mocup/blockout/valleyTrees.ts) ;
- recharge saisonnière dans [`refreshSeasonalNodes`](../../src/game/systems/harvesting.ts) ;
- vent sur arbres, buissons et herbe ; neige sur le sol.

Manque : herbe selon la saison ; look sous pluie, gel ou neige ; pousse d’un champ ou d’un reboisement.

Règles plus tard :

- **Simulation.** Saison, `remaining`, croissance dans `Colony`. Aucun import w3dts.
- **Présentation.** Un état visuel = un lot GPU. On change `mesh`, `material`, `instanceCount` et le buffer. Jamais un `SceneNode` par brin, buisson ou épi.
- **Saison.** `Switch` gproc entre deux `MeshAsset` `r8` (été / hiver, baies / nu), ou uniforme de matériau, comme le vent actuel.
- **Météo.** Uniforms proches de `weatherSnow` et du vent, sur feuillage et herbe.
- **Croissance.** Même lot ; échelle ou mesh de palier ; le compte d’instances suit la simulation.
- **Budget.** Même contrainte que [herbe-perf.md](../mocup/herbe-perf.md). Un swap de saison ne recrée pas les buffers à chaque image.

Une zone dessinée ne tient que si les plants qu’elle sème restent instanciés et suivent l’année.

## Contrainte DA, pour tout procédural

Le procédural conserve le niveau de qualité de la DA actuelle.

Cible déjà validée, [cadrage.md](../cadrage.md) :

- 3D colorée, simplifiée, lisible ;
- budget B lissé des [planches runtime](../mocup/illustrations/runtime/README.md) ;
- GLB `r8`, silhouettes fortes, palette vive, sol en taches, herbe dense, vue de gestion ;
- captures : [mocup/ingame/](../mocup/ingame/README.md).

Conséquences :

- `VAB` réutilise `r8-h1` `r8-h2` `r8-h3`.
- Un graphe gproc commence par un `MeshAsset` de ces mêmes GLB. Le cook identité doit être indiscernable de la maquette.
- Un champ, un reboisement, une palissade ou un mur procédural se lit comme la maquette : formes claires, couleurs franches, pose sur le relief, bords organiques.
- Un changement de saison ou de météo reste dans la même famille. Le feuillu d’hiver `r8-v12` est déjà ce palier.
- Si la capture ne se reconnaît plus à côté de la maquette DA, la passe n’est pas bonne, même si le système tourne.
- D’ici l’étape 5, le procédural d’étape 2 ou 4 ne justifie pas un look plus pauvre que la vallée actuelle.
