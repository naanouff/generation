# Mettre à jour le moteur w3dts

## Marche à suivre

1. Changer les versions dans `package.json`, et celle de `w3dts-core` dans `pnpm-workspace.yaml`.
2. Installer avec la version de pnpm qui a créé `node_modules` : `npx pnpm@10.26.1 install`.
3. Reprendre les shaders du moteur, sauf les quatre que nous avons retouchés :

   ```
   npx w3dts-shaders sync public/shaders --overwrite=all --keep=graph_templates/graph_vertex.vert.wgsl,graph_templates/pbr_master_node.wgsl,skybox/procedural_skybox_realtime.wgsl,post-processing/hbao_apply.frag.wgsl
   ```

4. Fusionner à la main les changements du moteur dans ces quatre fichiers.
5. Lancer `pnpm check` et `pnpm test`, puis comparer l’image le jour, la nuit et sous la pluie.

`public/shaders/.w3dts-shaders.json` garde la trace de la version reprise. Il se commite avec les shaders.

## Shaders retouchés

| Fichier | Notre retouche |
| --- | --- |
| `graph_templates/graph_vertex.vert.wgsl` | La place d’un point se calcule depuis la caméra. Depuis le centre du monde, un visage détaillé se couvrait de taches dès 400 m. |
| `graph_templates/pbr_master_node.wgsl` | L’herbe garde sa normale vers le ciel sur ses deux faces. Les textures des effets inutilisés ne sont pas lues : [optimisation-4k.md](optimisation-4k.md). |
| `skybox/procedural_skybox_realtime.wgsl` | Ciel, étoiles et nuages de Tison. L’assombrissement de nuit du moteur est laissé de côté : nos couleurs suivent déjà l’heure. |
| `post-processing/hbao_apply.frag.wgsl` | Un commentaire seulement. Le jeu ne s’en sert plus : les trois shaders `valley_ao*.frag.wgsl` remplacent ceux du moteur. |

## Lumière ambiante

Le moteur calcule la lumière ambiante à partir du ciel. Jusqu’à la version 0.0.38, il le faisait une seule fois, au chargement, donc de jour. Depuis, il la recalcule au fil de l’heure.

Nous la gardons à midi (`AMBIENT_SKY`, dans `src/mocup/scene/valleyEnvironment.ts`). Ce ciel ne se voit pas : il n’éclaire que les matériaux. Sa teinte est réglée pour retrouver l’image d’avant, à 4 niveaux près sur 255.

`iblIntensity` ne règle que les reflets, pas cette lumière : l’augmenter la nuit rend surtout l’eau métallique.

## Branchements au moteur

- Fonctions WGSL de la vallée : une ligne dans `src/mocup/blockout/shaderFunctions.ts`. Un test vérifie qu’elles existent et que les graphes n’en appellent pas d’autres.
- Poses des habitants et des animaux : `player.source`.
- Regard, pause et vitesse des habitants : `scheduler.wrapSystem`.
