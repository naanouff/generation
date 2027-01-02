# Sprint — Studio de cut scenes (`STU`)

**Statut :** ouvert, tout est livré sauf `STU-7`  
**Date :** 2026-12-30  
**Branche :** `feature/etape-4-blocking`  
**Outil :** hors des six étapes, au service des cut scenes

Plan : [studio.md](studio.md). Storyboard joué : [gdd/storyboard.md](gdd/storyboard.md), l’intro.

**Figé** = décidé avec l’auteur. **Proposition** = à trancher en se servant de l’outil.

## Pourquoi maintenant

L’intro a ses dix croquis, avec le cadrage, la caméra, les déplacements et le jeu. Pour la tourner dans le moteur, il faut un outil qui montre le plan pendant qu’on le règle.

**Fini quand** (figé) : l’intro entière se joue en temps réel dans le studio, plan par plan, avec la caméra, Awa et Tor. La séquence s’enregistre dans le dépôt.

## Paliers

| Palier | Contenu | Taille | État |
| ------ | ------- | ------ | ---- |
| `STU-1` Socle | Page `studio.html` hors du build, dépendances de dev, cadre `EditorDock` | Petit | Livré |
| `STU-2` Modèle de séquence | Types, lecture et écriture du JSON, évaluateur, édition, annuler | Moyen | Livré |
| `STU-3` Lecture | La vallée sans partie, la caméra du plan, la timeline, le croquis | Moyen | Livré |
| `STU-4` Caméra | Vue libre, « Poser une clé ici », inspecteur, trajectoire et frustum, enregistrement | Moyen | Livré |
| `STU-5` Acteurs | Awa et Tor, clés posées au sol, clip, objet porté, marche entre deux clés | Moyen | Livré |
| `STU-6` Décors | Registre des décors, la Combe, cinq décors de montagne en blocking, ambiance par plan | Moyen | Livré |
| `STU-8` Décor à composer | Ajouter, déplacer, tourner, supprimer des modèles 3D ; pose en pause juste, sélection stable, avertissement avant de quitter | Moyen | Livré |
| `STU-9` Trident et bibliothèque | Trident sur les modèles, suivi du terrain, panneaux Ressources et Décor repris de w3dts studio | Moyen | Livré |
| `STU-10` Directeur photo | Étalonnage, effets, profondeur de champ, cadrage et guides de composition, par plan | Moyen | Livré |
| `STU-11` Sons | Musiques, ambiances et bruitages posés sur la timeline, joués avec l’image | Moyen | Livré |
| `STU-12` Répliques | Une piste « Voix » : les lèvres et le sous-titre suivent, la musique s’efface | Moyen | Livré |
| `STU-13` Passages et titre | Fondus entre les plans, titre animé du jeu | Moyen | Livré |
| `STU-14` Export | Film MP4 en 4K à 60 images par seconde avec le son, photo PNG | Moyen | Livré |
| `STU-7` Gizmos | Déplacer une clé de caméra ou d’acteur au trident, déjà en place pour les modèles | Petit | À faire |

```mermaid
flowchart LR
  S1["STU-1<br/>Socle"] --> S3["STU-3<br/>Lecture"]
  S2["STU-2<br/>Modèle"] --> S3
  S3 --> S4["STU-4<br/>Caméra"]
  S3 --> S5["STU-5<br/>Acteurs"]
  S3 --> S6["STU-6<br/>Décors"]
  S4 --> S7["STU-7<br/>Gizmos"]
  S5 --> S7
```

## `STU-1` Socle

**Figé.** Le studio est une seconde page, `studio.html`. `pnpm studio` l’ouvre. Le build ne contient que `index.html`. React, Dockview, lucide-react et les deux paquets editor de w3dts sont des dépendances de développement.

**Test.** `builds only the game page` : la seule entrée du build est `index.html`.

## `STU-2` Modèle de séquence

**Figé.** Le modèle vit dans `src/cinematic/`, sans w3dts. Une séquence a un numéro de version, un format (`fullscreen` ou `pip`) et des plans. Chaque plan porte sa durée, son décor, son ambiance, son croquis, ses clés de caméra et les clés de chaque acteur. Les temps sont relatifs au plan : la coupe entre deux plans est franche par construction.

**Proposition.**

| Règle | Choix |
| ----- | ----- |
| Interpolation | `linear`, `smooth` (adoucie), `spline` (Catmull-Rom). Elle se lit sur la clé de départ du segment |
| Avant la première clé, après la dernière | La clé la plus proche tient |
| Orientation d’un acteur | Par le plus court chemin |
| Acteur qui se déplace entre deux clés | Il joue la marche. Immobile, il joue le clip de sa clé |
| Annuler | Une pile de 100 états |

## `STU-3` Lecture

**Figé.** La Vue démarre la vallée sans partie : ni HUD, ni simulation, ni habitants du camp. La caméra du plan se pose à chaque image. La timeline montre les plans en blocs et une tête de lecture. On peut lire, mettre en pause, déplacer la tête et boucler sur le plan courant.

**Proposition.** Un cadre pointillé montre le format. En `pip`, la vue est réduite au quart de l’écran, dans un coin.

## `STU-4` Caméra

**Figé.** En vue libre, la caméra se manie comme en jeu, à la souris et au clavier. « Poser une clé ici » enregistre l’œil, la cible et la focale de la vue libre, au temps de la tête de lecture. L’inspecteur modifie la clé sélectionnée. La trajectoire de la caméra du plan et son frustum (`buildCameraFrustumLineSegments`) se dessinent en vue libre.

**Enregistrement.** Un plugin Vite, actif seulement en dev, lit et écrit `cinematics/<id>.sequence.json`. L’identifiant ne prend que des minuscules, des chiffres et des tirets. Le fichier est validé avant d’être écrit. `Ctrl+S` enregistre.

## `STU-5` Acteurs

**Figé.** Awa porte `corps-f-adulte`, Tor `corps-h-adulte`. Un clic au sol, en mode « Poser Awa » ou « Poser Tor », place une clé de l’acteur au temps de la tête de lecture. L’inspecteur règle l’orientation, le clip et l’objet porté : rien, le panier ou la hache.

## `STU-6` Décors

**Figé.** Chaque plan nomme son décor. Un registre relie le nom à son adaptateur, sans switch central. La Combe est la vallée elle-même. Les décors de montagne sont des îlots en blocking, loin de la vallée, dans le même monde : ce sont un sol et des modèles `r8` existants.

| Décor | Plans | Contenu |
| ----- | ----- | ------- |
| `mountain-camp` | 1, 3 | Sol enneigé, six huttes, sapins, blocs |
| `hut-interior` | 2 | Sol sombre, parois de hutte, foyer |
| `torrent-slope` | 4 | Pente, rochers, sapins |
| `forest-dusk` | 5 | Arbres, un gros bloc |
| `path` | 6 | Un chemin de terre, des cailloux |
| `combe` | 7 à 10 | La vallée |

C’est la liste du 30 décembre. Depuis, les plans 7 et 8 ont leur propre décor : [liste à jour](studio.md#6-décors-de-lintro-en-blocking).

**Ambiance par plan.** L’heure du ciel, la météo et la saison se posent à l’entrée du plan.

## `STU-7` Gizmos

**Proposition.** Une clé sélectionnée se déplace au `TranslationGizmo` de `w3dts-editor`. `GizmoOverlayPass` est dans le graphe de rendu du studio depuis `STU-9`.

## `STU-8` Décor à composer

**Figé.** L’auteur compose la scène dans le studio : il ajoute, déplace et supprime des modèles 3D. Demandé le 2026-12-31, et passé avant `STU-7`.

**Proposition.**

| Règle | Choix |
| ----- | ----- |
| Où vivent les modèles | Dans la séquence, par décor. Au premier changement, le décor d’origine y est copié en entier |
| Portée | Tous les plans du décor, ou un seul |
| Geste | On glisse le modèle au sol, sans gizmo |
| Annuler | Un glisser compte pour une seule étape |
| Modèle retiré | Il reste chargé, caché, jusqu’à la fermeture : l’annuler le rend aussitôt |

**Pose des acteurs.** Elle se calcule depuis le temps du plan : même image en lecture, en pause ou en reculant. Un acteur qui se déplace garde l’allure de sa clé si c’en est une, comme la course, sinon il marche.

## `STU-9` Trident et bibliothèque

**Figé.** L’auteur demande le trident dans la vue, un mode qui déplace à la surface du terrain, une bibliothèque inspirée du panneau Ressources de w3dts studio, et un panneau Décor inspiré de Hierarchy.

**Proposition.**

| Règle | Choix |
| ----- | ----- |
| Suivre le terrain | Allumé au départ. La hauteur au-dessus du sol est gardée ; éteint, c’est l’altitude |
| Trident | Celui du moteur. Il dit de combien on tire, et la séquence place le modèle |
| Vignettes | Dessinées à l’ouverture par un petit WebGL à part, sans fichier à maintenir |
| Import | Copie dans `public/models/`, en dev seulement, sans jamais écraser |
| Masquer | Pour travailler seulement, rien n’est enregistré |

## `STU-10` Directeur photo

**Figé.** L’auteur demande un panneau pour contrôler les effets, la colorimétrie de l’image finale, la composition des plans et la profondeur.

**Proposition.**

| Règle | Choix |
| ----- | ----- |
| Portée | Une image par plan, fixe pendant le plan |
| Rendu | Deux passes ajoutées au graphe du studio seulement : le jeu garde son image |
| Profondeur | Le flou du jeu, piloté par la mise au point des clés ou par un acteur suivi |
| Cadrage | Pose une clé de caméra ordinaire, que l’inspecteur règle ensuite |
| Guides et image brute | Pour travailler seulement, rien n’est enregistré |

Reste à trancher : faire varier l’image pendant un plan, par des clés.

## `STU-11` et `STU-12` Sons et répliques

**Figé.** L’auteur demande de poser musiques et bruitages, puis le mixage et les deux phrases de Tor.

**Proposition.**

| Règle | Choix |
| ----- | ----- |
| Où vit un son | Dans le plan où il commence. Il peut déborder sur les suivants |
| Pistes | Voix, Musique, Ambiance, Bruitages |
| Pendant une réplique | Musique et ambiance baissent de 6 dB |
| Sous-titre | Il reste 1,6 s après la voix |
| Sons de la banque achetée | Hors de Git, refaits par un script |

## `STU-13` Passages et titre

**Figé.** L’auteur demande des transitions et du temps pour le titre. L’animation du logo est la sienne.

**Proposition.** Un passage appartient au plan qui arrive. Le fondu enchaîné garde la dernière image du plan d’avant, immobile. Le titre se dessine avec des morceaux préparés d’avance : il ne coûte rien de mesurable en 4K.

## `STU-14` Export

**Figé.** Un film avec son audio, en 4K et à 60 images par seconde au plus.

**Proposition.**

| Règle | Choix |
| ----- | ----- |
| Méthode | Image par image, à l’heure du film : aucune image perdue, même sur une machine lente |
| Format | MP4 seulement : H.264 par la carte graphique, son AAC. Le WebM passerait par le processeur, bien plus lent |
| Écriture | Par le studio lui-même, sans paquet de plus, dans `exports/`, hors de Git |
| Mesure | L’intro entière, 91 s en 4K 60 : 4 min 38 s et 644 Mo |

## Bilan du 2026-12-30

`STU-1` à `STU-6` sont livrés. L’intro se joue en entier, ses 73 secondes et ses dix plans, avec un premier jet de caméra et d’acteurs. Il reste à la tourner pour de bon dans l’outil, plan par plan, contre les croquis.

Le code est rangé ainsi :

- le modèle pur vit dans `src/cinematic/` : séquence, évaluation, édition, historique, lecture, ambiance et décors ;
- la scène w3dts vit dans `src/cinematic/stage/` : `CinematicProject`, îlots, acteurs et caméra ;
- l’interface React vit dans `src/studio/` : dock, panneaux, raccourcis et client du plugin.

61 tests couvrent le modèle, le plugin d’enregistrement, l’entrée du build et la séquence de l’intro.

Ce que le studio ne faisait pas encore à cette date :

- **Neige sur les îlots.** Corrigé depuis : la pluie et la neige suivent le décor du plan.
- **Mise au point.** Elle n’avait pas d’effet à l’image. Corrigé avec `STU-10`.
- **Eau du torrent.** Faite depuis : bassins, chutes et embruns.
- **Gizmos.** Une clé se règle à l’inspecteur ou se repose à la souris, pas encore au gizmo (`STU-7`).
- **Index de la sélection.** Changer le temps d’une clé pouvait sélectionner sa voisine. Corrigé avec `STU-8`.

## Hors du sprint

Le lecteur dans le jeu et les autres séquences. Consignés dans les [idées](idees.md).
