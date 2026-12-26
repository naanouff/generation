# Contribuer — Tison

Même socle que les dépôts produits w3dts : gitflow, tests, TDD, YAGNI, SOLID, DRY, KISS.

Le cap du jeu reste le [cadrage](documentation/cadrage.md). L’ordre de travail reste la [roadmap](documentation/roadmap.md).

## Branches

| Branche | Rôle |
| -------- | ---- |
| `main` | Production / releases uniquement |
| `develop` | Intégration, branche active par défaut |
| `feature/*` | Nouvelle fonctionnalité, doc, règles → PR vers `develop` |
| `fix/*` | Correctif → PR vers `develop` |

Vers `develop`, seuls `feature/*` et `fix/*` sont autorisés. Les préfixes `docs/`, `chore/`, `ci/`, `refactor/`, `hotfix/` sont interdits, même pour un changement uniquement documentaire.

Release : uniquement `develop` → `main`.

Hotfix urgent : PR vers `main`, puis merge de suivi dans `develop`.

## Protections

`main` et `develop` sont protégées : pull request obligatoire, pas de force-push, pas de suppression. Les branches de tête de PR sont supprimées au merge.

CI : [`.github/workflows/branch-policy.yml`](.github/workflows/branch-policy.yml) et [`.github/workflows/restore-develop.yml`](.github/workflows/restore-develop.yml).

## Principes

| Principe | Application |
| -------- | ----------- |
| **TDD** | Tout comportement nouveau ou corrigé commence par un test qui échoue. |
| **YAGNI** | Pas de couche, flag, moteur ou asset sans besoin de l’étape en cours. |
| **SOLID** | Une responsabilité par module. Étendre plutôt que gonfler un switch central. |
| **DRY** | Une règle de jeu a une seule source. |
| **KISS** | La solution la plus simple qui rend la session amusante. |

YAGNI l’emporte sur une abstraction sans second cas réel. Une idée hors de l’étape courante se consigne dans [documentation/idees.md](documentation/idees.md), elle ne se code pas.

## Tests

Dès qu’il y a de la logique :

1. Rouge — un test nomme le comportement attendu.
2. Vert — le minimum de code pour le faire passer.
3. Refactor — DRY, YAGNI, SOLID, KISS, tests toujours verts.

Les tests assertent le contrat, pas l’implémentation privée. Un bugfix commence par un test qui reproduit le bug.

Hors scope unitaire : documentation seule, maquette DA sans logique, assets sans comportement.

## Documentation

- Racine : `README.md` et `CONTRIBUTING.md`.
- Tout le reste vit dans [`documentation/`](documentation/README.md).
- Chaque échange de cadrage, règle ou idée se consigne : [journal](documentation/journal.md), [idées](documentation/idees.md).
- On priorise les idées. On ne saute pas les étapes de la roadmap.
- Les captures ingame montrent le canvas w3dts. Les illustrations Gemini restent la cible peinte, pas le runtime.

## Moteur

Tout rendu 3D passe par **w3dts**. Voir [cadrage](documentation/cadrage.md) et la règle Cursor `w3dts-engine-only`.
