# Sprint — L’arbre et le passage (`ARB`)

**Statut :** ouvert, `ARB-0` et `ARB-1` livrés  
**Date :** 2026-12-29  
**Branche :** `feature/etape-4-blocking`  
**Étape :** 4, lot 2

Spécification : [../etape-4.md](../etape-4.md).  
Systèmes : [../gdd/systemes-par-ere.md](../gdd/systemes-par-ere.md) — `SO-13`, `SO-14`, `SO-15`, `SN-09`, `SN-20`.

## Pourquoi maintenant

L’auteur a joué cinq années ([sprint-partie-qui-dure.md](sprint-partie-qui-dure.md#partie-de-lauteur)). La gestion des activités lui plaît. Il manque de la **récompense** pour continuer. L’arbre du GDD y répond : un savoir s’ouvre par le travail.

## Paliers

| Palier | Contenu | État |
| ------ | ------- | ---- |
| `ARB-0` Savoirs par le travail | Travail compté, ouverture, effet, panneau avec jauges, carte à l’ouverture. Deux nœuds : Pierre polie, Peaux | **Livré** |
| `ARB-1` Bilan de l’année | Une carte au printemps : années tenues, récolte et record, naissances ou ce qui a manqué | **Livré** |
| `ARB-2` Palier de l’ère | 4 habitants tenus une année, montrés à l’écran, repris s’ils retombent | À faire |
| `ARB-3` Recettes en plusieurs étapes | `SN-20` | À faire |
| `ARB-4` Description unique de la vallée | `SO-13` | À faire |

L’ordre de `ARB-2` à `ARB-4` est une **proposition**.

## Savoirs : ce qui est livré

Chiffres en **proposition**, dans [`balance.ts`](../../src/game/balance.ts).

| Nœud | S’ouvre quand | Effet |
| ---- | ------------- | ----- |
| Pierre polie | 120 bois coupés et 20 pierres taillées | 25 % de bois et de pierre en plus par journée |
| Peaux | 12 peaux gardées. Lièvre, biche et sanglier en donnent une, le canard aucune | 5 °C de plus quand il fait froid, sans jamais donner chaud |

- Règles : [`knowledge.ts`](../../src/game/systems/knowledge.ts). Panneau **Savoirs**, touche `K`.
- Quand tout est ouvert, le panneau dit que la suite n’est pas encore dans cette version. Rien à l’écran ne doit faire attendre ce qui n’existe pas.
- Pêche, Chien et Champ et grenier n’y figurent pas : ils demandent le lot 3.
- Les peaux sont une première forme des vêtements (`SN-16`) : pas de tenue par personne, et rien ne se voit sur les corps.
- `SAVE_FORMAT` passe à 5. Une partie plus ancienne garde le mérite du travail déjà fait, lu dans son journal. Chaque bête tuée y compte alors pour une peau.

**Simulation, 12 graines, huit années.** Pierre polie s’ouvre en l’an 2. Peaux s’ouvre entre l’an 2 et l’an 6, selon la part de chasse.

## Bilan de l’année : ce qui est livré

- La carte paraît au premier jour du printemps, sans arrêter le temps. Elle reste jusqu’à « Continuer ».
- Sans naissance, elle dit pourquoi : vivres, place ou couple. Le journal le dit aussi.
- Code : [`news.ts`](../../src/gameView/news.ts).

Contrôlé dans le jeu avec une sauvegarde préparée : deux savoirs ouverts, jauges en cours, bilan de l’an 3, entrepôt debout.
