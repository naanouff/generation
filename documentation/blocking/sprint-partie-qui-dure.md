# Sprint — La partie qui dure (`PQD`)

**Statut :** ouvert, `PQD-0` livré, `PQD-1` à suivre  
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
| `PQD-1` Calendrier | Année et saison calculées à un seul endroit, pour les règles et pour l’image. Première année inchangée, puis 24 jours par an | Aucun autre fichier ne compare un jour à une date de saison |
| `PQD-2` Années qui continuent | Le printemps ouvre l’année suivante. Cueillette de printemps, baies et nids qui reviennent, vieux arbres qui meurent chaque année, coup de froid retiré chaque hiver | Trois années passent, l’hiver reste dangereux, le printemps nourrit |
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
| Coup de froid | Un par hiver, 3 jours la première année, 2 ensuite |
| Naissances | Une au plus par couple et par printemps. 2 adultes, 15 rations et une place libre, comme aujourd’hui |
| Enfant, adolescent, adulte | 2, 1 et 7 années jouées |
| Ancien | Travaille comme un adolescent, meurt après 2 à 4 années jouées |
| Échec | Moins de 2 survivants, comme aujourd’hui |

Awa et Tor commencent adultes, dans leur première année d’adulte.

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
- **Peu de place à bâtir.** Le nombre de huttes n’est pas limité, mais la clairière l’est. Vérifier qu’un camp de sept habitants s’y loge. `maxHuts` n’est lu nulle part dans `src/` : à retirer.
- **Journal trop long.** Trois années triplent les lignes. Mesurer la taille enregistrée avant d’ajouter une limite.
- **Corps créés en cours de partie.** Le chargement d’un modèle peut figer une image. Précharger les six corps, comme aujourd’hui.

## Hors sprint

Arbre des technologies, passage d’ère, accueil, départs, vêtements, maladies, pêche, défrichage, crise à deux options. Ils viennent aux lots 2 à 4.
