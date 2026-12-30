# Outils, gestes, glace et vraies ressources

**Statut :** livré, à relire en jeu  
**Étape :** 2 — maquette gameplay  
**Spécification :** [../etape-2.md](../etape-2.md)  
**Gisements :** [placement-gisements.md](placement-gisements.md)  
**Clips :** [banque-animation.md](banque-animation.md)  
**Dossier :** [README.md](README.md)

Six remarques de parties jouées : les bâtisseurs ne bougeaient pas, les outils étaient des formes simples, la rivière coulait en hiver, une partie des arbres et des pierres n’était que du décor, les flaques faisaient pauvre, et les chemins s’effaçaient trop vite.

## Un geste et un outil par métier

| Métier | Geste | Outil |
| --- | --- | --- |
| Bois | `coupe_arbre_hache` | hache de pierre, à deux mains |
| Pierre | `Heavy_Hammer_Swing` | pic en bois de cerf, à deux mains |
| Construction | `Attack` | maillet, à deux mains |
| Eau | `Collect_Object` | jarre |
| Cueillette | `Collect_Object`, `Pull_Radish` pour les carottes | panier |
| Séchage | `Collect_Object` | aucun |
| Chasse | `Archery_Shot` au moment de tirer | arc |

- Les outils sont dans `r8-o1-outils.glb`, écrit par `scripts/build-tool-models.py`. La hache polie, le grattoir et la canne à pêche sont de l’auteur, chacun dans son fichier. Origine à la prise, manche vers +Y, tranchant vers +Z. Les prises sont dans [`toolModels.ts`](../../src/mocup/blockout/toolModels.ts).
- Les deux gestes de frappe viennent du personnage `caveman_adult_male.glb`. `scripts/extract-anim-banque.mjs` les range dans `anim-metiers.glb`. Ils ne bouclaient pas : [`workClips.ts`](../../src/mocup/blockout/workClips.ts) ramène la dernière pose à la première et recentre le bassin.

## Plus de décor qui ressemble à une ressource

Tout arbre, buisson et rocher de la vallée se récolte. Restent en décor : herbe, fleurs, petits cailloux, plantes de berge, source et grotte.

- Les 23 arbres de l’autre rive sont de vrais gisements. S’y ajoutent des buissons à baies, des affleurements et des blocs, dont les trois gros blocs des coudes de la rivière.
- Un buisson porte 4 baies au lieu de 8 : il y en a deux fois plus, le total de fruits change peu.
- Les gisements neufs restent hors du cœur du camp, pour ne pas gêner les chantiers.
- **Gué.** Un haut-fond de galets (`RIVER_FORD`) relie les deux rives. Ailleurs, l’eau arrête toujours les habitants.
- Un travailleur épuise la rive du camp avant de traverser. « Cibler en priorité » l’envoie en face tout de suite.

Équilibre, sur 40 graines par profil de joueur simulé : 40 victoires sur 40 pour sept profils, 38 pour celui qui ne fait que chasser. Ces chiffres n’ont pas bougé.

## Rivière gelée

Du premier au dernier jour de l’hiver, la rivière est prise : glace pâle, fissures, neige soufflée sur les bords. L’eau ne bouge plus, les nénuphars disparaissent, la source ne gicle plus. Toute la rivière se traverse alors à pied.

Puiser l’eau ne change pas en hiver. C’est un choix de jeu encore ouvert, consigné dans [../idees.md](../idees.md).

## Flaques

Bords lisses, liseré de terre mouillée, ronds sous les gouttes, reflet du ciel, et quelques grandes flaques parmi les petites. Elles se remplissent en 25 s de pluie et sèchent en 40 s. La neige les recouvre d’un coup.

## Chemins

Un chemin plein s’effaçait en trois jours. Plus la terre est tassée, plus elle tient : un chemin bien marqué dure environ trois semaines, une trace légère un à deux jours. Voir [usure-chemins.md](usure-chemins.md).
