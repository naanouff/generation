# Sprint — La partie qui dure (`PQD`)

**Statut :** ouvert, `PQD-0` à `PQD-2` livrés, `PQD-3` à suivre  
**Date :** 2026-12-29  
**Branche :** `feature/etape-4-blocking`  
**Étape :** 4, lot 1

Spécification : [../etape-4.md](../etape-4.md).  
Systèmes : [../gdd/systemes-par-ere.md](../gdd/systemes-par-ere.md) — `SO-10`, `SO-11`, `SO-12`, `SO-22`, `SN-10`, `SN-11`, `SN-12`.

En cas de divergence : [../gdd/gdd.md](../gdd/gdd.md) > [../etape-4.md](../etape-4.md) > ce sprint > le code.

## Objectif

Le printemps n’arrête plus la partie. Le camp vit plusieurs années, des enfants naissent et grandissent, et la partie se reprend après avoir fermé le navigateur.

Critère de sortie :

- on joue trois années d’affilée sans écran de fin ;
- on ferme l’onglet, on reprend : même jour, mêmes gens, même suite ;
- un enfant né au camp est devenu adulte et travaille ;
- la première saison se joue comme avant, jour pour jour ;
- toute la suite Vitest, `pnpm check` et `pnpm build` passent.

## Paliers

Dans cet ordre. Chaque palier laisse le jeu jouable.

| Palier | Contenu | Fini quand |
| ------ | ------- | ---------- |
| `PQD-0` Sauvegarde, **livré** | Une partie enregistrée à chaque fin de jour et à la fermeture. Numéro de format. Journal compris. Reprendre ou Nouvelle partie au lancement | Une partie rechargée donne la même suite qu’une partie jamais fermée |
| `PQD-1` Calendrier, **livré** | Année et saison calculées à un seul endroit, pour les règles et pour l’image. Première année inchangée, puis 24 jours par an | Aucun autre fichier ne compare un jour à une date de saison |
| `PQD-2` Années qui continuent, **livré** | Le printemps ouvre l’année suivante. Cueillette de printemps, baies et nids qui reviennent, vieux arbres qui meurent chaque année, coup de froid retiré chaque hiver | Trois années passent, l’hiver reste dangereux, le printemps nourrit |
| `PQD-3` Naissances et âges | Un enfant entre au camp au printemps. Il grandit, travaille, vieillit, meurt | Un enfant du camp prend un poste |
| `PQD-4` Corps à l’écran | Un corps apparaît à la naissance et change avec l’âge. Fin de la liste fixe du chargement | Sept habitants sont visibles, chacun à son âge |
| `PQD-5` Lignée | Parents connus, descendance d’Awa et Tor sur la fiche. Pas d’enfant entre parents proches | La fiche d’un enfant nomme ses parents |
| `PQD-6` Compte de la vallée | Arbres coupés et repoussés, bêtes tuées et revenues, comptés dès le premier jour. Rien à l’écran, une ligne au journal en fin d’année | Le compte survit à une sauvegarde |
| `PQD-7` Fin racontée | Famine ou lignée éteinte : un court texte dit ce qui s’est passé, avec les noms | Aucune fin n’affiche « gagné » au printemps |
| `PQD-8` Partie de l’auteur | Trois années jouées, notes au journal | L’auteur a envie d’une quatrième |

**À côté, `PQD-F` Essai de foule.** 40, puis 300 silhouettes qui marchent, dans une page de test. Relever images par seconde, mémoire et temps de calcul des trajets. Aucun code de jeu n’en dépend.

## Chiffres de départ

Année et âges **figés** ; le reste en **proposition**. À mettre dans `src/game/balance.ts`. L’étape 6 les règle.

| Règle | Valeur |
| ----- | ------ |
| Première année | 5 jours de fin d’été, 10 d’automne, 10 d’hiver, comme la maquette |
| Années suivantes | Printemps, été, automne, hiver : 6 jours chacun |
| Cueillette de printemps | 2 par jour, entre l’hiver (0) et l’automne (3) |
| Coup de froid | Un par hiver, 3 jours la première année, 2 ensuite. Il tombe entre le 2e et le 5e jour des hivers suivants |
| Feu de printemps | 2 bois par jour, comme l’automne |
| Naissances | Une au plus par couple et par printemps. 2 adultes, 15 rations et une place libre, comme aujourd’hui |
| Enfant, adolescent, adulte | 2, 1 et 7 années jouées |
| Ancien | Travaille comme un adolescent, meurt après 2 à 4 années jouées |
| Échec | Moins de 2 survivants, comme aujourd’hui |

Awa et Tor commencent adultes, dans leur première année d’adulte.

## Années : ce qui est livré

- [`clock.ts`](../../src/game/clock.ts) est le seul fichier qui traduit un jour en année et en saison. `seasonLook.ts`, le coup de froid et la mort des arbres le lisent.
- Première année inchangée : même état chaque jour, sur 10 graines jouées avant et après.
- Une année s’ouvre au printemps. Le coup de froid de l’hiver à venir est tiré ce jour-là, et la question se repose.
- Au printemps : carottes et nids. En été : baies. En automne : baies et champignons.
- Le dégel suit les jours de la partie. Il ne se joue plus tout seul en 14 secondes.
- L’écran dit la saison et l’année : « Printemps, an 2 ».
- L’écran « gagné » du printemps est retiré. Reste à `PQD-7` : raconter les fins.
- Le format de sauvegarde reste à 1 : une partie de la première année se poursuit.

**Simulation, 40 graines, cinq années, un joueur qui couvre les besoins :** aucune partie perdue.

| Fin de l’hiver | Vivres | Bois | Santé la plus basse |
| -------------- | ------ | ---- | ------------------- |
| An 1 | 3,8 | 2,9 | 36 |
| An 2 | 11,3 | 25 | 71 |
| An 3 | 16,6 | 25 | 100 |
| An 5 | 22,1 | 26 | 100 |

**À surveiller.** Sur 20 graines, un camp qui ne fait rien de tout l’automne et de l’hiver est perdu à chaque fois. S’il ne s’arrête que l’hiver, il survit toujours. À deux, un hiver de 6 jours pèse donc moins que le premier. Les enfants mangeront ce surplus : à rejuger après `PQD-3`, avant de toucher aux chiffres.

## Sauvegarde

- Une seule partie enregistrée, dans le navigateur. Une nouvelle partie demande confirmation avant de l’effacer.
- Le fichier porte un numéro de format. Un format plus ancien est converti, ou refusé avec un message clair. Il n’est jamais lu de travers.
- La lecture vérifie ce qu’elle reçoit. Une sauvegarde abîmée n’empêche pas de lancer une nouvelle partie.
- La partie reprend en pause, comme au départ.
- L’usure des chemins n’est pas enregistrée : elle se refait en marchant.
- Exporter une partie dans un fichier : plus tard.
- Une partie finie s’efface d’elle-même. Son journal reste lisible.
- Si le navigateur refuse d’écrire, une alerte le dit dans le journal.
- À la reprise, chacun repart du camp et rejoint sa place quand le temps reprend. La place exacte n’est pas enregistrée.

Code : `src/gameView/savedGame.ts`, `src/hud/resumeChoice.ts`. **Tant que le format ne change pas, `SAVE_FORMAT` reste à 1.** Un palier qui ajoute un champ à l’état l’augmente, et décide de convertir ou de refuser.

## TDD

Chaque palier commence par un test qui échoue, en anglais.

- a saved and restored colony steps to the same state as the original ;
- a save from an unknown format is refused, and a new game still starts ;
- the first year keeps its current season for every day from 1 to 25 ;
- spring follows winter, and the year counter goes up once per year ;
- gathering yields food in spring, and berry bushes refill each year ;
- each winter draws its own cold snap day, and the same seed replays them ;
- some old trees die in every year, not only the first ;
- a spring birth adds a living child with two known parents ;
- a child becomes an adolescent, then an adult who can take a job ;
- siblings never have a child together ;
- the valley tally counts felled trees and game from day one ;
- a colony below two survivors is lost, and spring never ends the game.

Hors TDD : corps à l’écran et image des saisons, contrôlés dans `pnpm dev`.

## Risques

- **Famine de la deuxième année.** Un enfant mange sans travailler. Simuler plusieurs graines avant de jouer.
- **Peu de place à bâtir.** Le nombre de huttes n’est pas limité, mais la clairière l’est. Vérifier qu’un camp de sept habitants s’y loge.
- **Journal trop long.** Mesuré sans les ordres du joueur : environ 21 Ko par année jouée, 128 Ko après cinq ans. Le navigateur accepte d’ordinaire quelques Mo. Pas de limite pour l’instant.
- **Corps créés en cours de partie.** Le chargement d’un modèle peut figer une image. Précharger les six corps, comme aujourd’hui.

## Hors sprint

Arbre des technologies, passage d’ère, accueil, départs, vêtements, maladies, pêche, défrichage, crise à deux options. Ils viennent aux lots 2 à 4.
