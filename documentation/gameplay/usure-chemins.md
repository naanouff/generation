# Usure des chemins par les habitants

**Statut :** spécifié  
**Étape :** 2 — maquette gameplay  
**Spécification :** [../etape-2.md](../etape-2.md)  
**Sprint :** [sprint-usure-chemins.md](sprint-usure-chemins.md)  
**Détails de sol :** [../mocup/details-sol.md](../mocup/details-sol.md)  
**Navmesh habitants :** [../mocup/navmesh-habitants.md](../mocup/navmesh-habitants.md)  
**Placement et gisements :** [placement-gisements.md](placement-gisements.md)  
**Dossier :** [README.md](README.md)

Les habitants marchent déjà dans la vallée, vers les postes, les chantiers et les gisements. La terre, elle, reste peinte d’après six polylignes figées. Cette passe relie le dessin de la terre aux trajets réellement empruntés : plus de rubans pré-tracés, une usure qui se dépose au passage, et l’herbe qui revient quand plus personne ne passe.

## Constat dans le code actuel

1. **Chemins peints figés, y compris vers une hutte absente.** [`PATHS`](../../src/mocup/layout.ts) décrit six polylignes du feu vers les huttes, les stocks et la rivière. La 3e hutte n’est pas là au départ de l’étape 2, et les chantiers `PLG` se posent librement : aucun de ces trajets ne suit le jeu.
2. **Trois peintures identiques, toutes statiques.** Le look live du shader [`valley_ground_functions.wgsl`](../../public/shaders/shared/valley_ground_functions.wgsl) (`valley_path_dist`), le jumeau CPU [`valleyGroundLook.ts`](../../src/mocup/blockout/valleyGroundLook.ts) et le contrat de tests [`groundColor.ts`](../../src/mocup/blockout/groundColor.ts) lisent les mêmes polylignes. L’herbe, le semis de prairie et les flaques en dépendent.
3. **Les agents n’écrivent pas le sol.** Le navmesh du camp couvre un disque de `30 m` (`CAMP_NAV_RADIUS`). [`grassTrample.ts`](../../src/mocup/blockout/grassTrample.ts) couche seulement les brins sous les pieds, le temps du passage. Aucune terre ne reste après.
4. **Le slot moteur est déjà là.** `w3dts-core` `0.0.38` réserve `pathMaskTexture` au binding fixe 8 des matériaux Shader Graph, avec une texture noire par défaut (usure nulle). Les graphes [`ValleyGroundPBR`](../../public/shader-graphs/ValleyGroundPBR.json) et [`ValleyGrassPBR`](../../public/shader-graphs/ValleyGrassPBR.json) ne l’utilisent pas encore.

La DA déjà validée reste la cible : chemins en taches d’usure plus sombres que le sol du camp, bords francs d’environ `10 cm`, pas de mesh de chemin, pas de splat map UltraTerrain.

## Décisions

- **Plus de rubans `PATHS` peints.** Au chargement, le camp garde sa clairière (feu, huttes, stocks, débarcadère). Aucun chemin n’est dessiné d’avance. La terre d’usage vient de cette clairière, puis s’étale là où les habitants marchent.
- **L’usure s’accumule et recule.** Chaque passage dépose de la terre. Un trajet très emprunté devient terre nue. Si plus personne ne passe, l’usure recule ; sous le seuil d’herbe, les brins reviennent. Un sentier abandonné s’efface.
- **Même disque que le navmesh.** La carte d’usure couvre `[-30, 30]`, au pas `0,5 m`. Hors de ce disque, l’usure reste nulle.
- **Pause et vitesse.** La pause fige le dépôt et le recul. x2 et x4 accélèrent les deux, comme la marche, pour suivre l’horloge de jeu (`60 s` réelles par jour à x1).
- **Look conservé.** L’usure reprend le look actuel des chemins : taches, élargissement près du feu, terre plus sombre, creux de normale. Toujours un seul mesh de vallée, masques au pixel.
- **Isolation moteur préservée.** `src/game/` reste pur, déterministe et sans import `@naanouff/w3dts-*`. L’usure est un look de vallée, pas une règle de simulation.

## Vue d’ensemble

```mermaid
flowchart LR
  agents[HabitantsVisibles]
  field[CarteUsureCPU]
  tex[pathMaskTexture]
  look[valley_ground_look]
  grass[ChunksHerbe]
  agents --> field
  field --> tex
  tex --> look
  field --> grass
```

## 1. Carte d’usure

Nouveau module `src/mocup/blockout/groundWear.ts` :

- grille `0,5 m` sur le disque navmesh ;
- dépôt le long du segment parcouru par chaque habitant visible, rayon ~`0,70 m`, saturé à `1` ;
- recul linéaire hors pause, assez lent pour qu’un trajet de travail tienne la journée de jeu, et qu’un sentier abandonné s’efface en quelques jours de jeu ;
- échantillon bilinéaire pour le jumeau CPU du sol.

Un système nav, après la pose et à côté de `createGrassTrampleSystem`, tamponne les agents visibles, recule la carte, et n’envoie la texture GPU / ne réécrit les chunks d’herbe que si un seuil utile a bougé. Les habitants cachés (hutte la nuit) n’écrivent pas.

## 2. Peinture du sol

- Retirer `valley_path_dist` et `PATHS` des trois peintures.
- Ajouter `pathMaskTexture` (`texture_2d`) aux graphes `ValleyGroundPBR` et `ValleyGrassPBR`.
- Échantillonner en UV monde, passer le scalaire à `valley_ground_look` et `valley_ground_normal`.
- [`sampleValleyGroundLook`](../../src/mocup/blockout/valleyGroundLook.ts), [`valleyGroundBlocksGrass`](../../src/mocup/blockout/valleyGroundLook.ts) et [`valleyGroundHoldsPuddle`](../../src/mocup/blockout/valleyGroundLook.ts) lisent la même carte.
- Brancher les deux matériaux dans [`materials.ts`](../../src/mocup/blockout/materials.ts). Upload `rgba8unorm` linéaire, pas sRGB.

`PATHS` peut rester dans `layout.ts` tant qu’un appelant le lit ; dès que plus aucun code de peinture, de flaque ou de test ne s’en sert, le retirer.

## 3. Herbe, semis, flaques

- [`grassField.ts`](../../src/mocup/blockout/grassField.ts) réécrit seulement les chunks `10 m` touchés quand l’usure franchit le seuil d’herbe : retrait des brins, puis retour si l’usure recule.
- Le semis de prairie (`meadowScatter.ts`) suit le même masque, par lots déjà instanciés.
- Les flaques restent posées au spawn sur la terre nue du village et des berges. [`rainPuddles.ts`](../../src/mocup/blockout/rainPuddles.ts) ne sème plus sur `PATHS`. Un chemin usé devient terre nue, donc éligible si un site y tombe plus tard. Le respawn dynamique des douze flaques sur les nouveaux sentiers reste hors de cette passe.

## Hors passe

- Coût de marche, préférence d’itinéraire ou navmesh modifié par l’usure.
- Chemins dessinés par le joueur.
- Respawn live des flaques sur les nouveaux sentiers.
- Usure hors du disque navmesh `30 m`.
