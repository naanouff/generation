# Barre de construction et métiers

## Construire

La barre du bas range les ouvrages par catégorie, chacun avec son icône et son coût.

| Catégorie | Ouvrages |
| --- | --- |
| Logements | Feu de camp, hutte |
| Ateliers | Séchoir, puits, atelier de couture avec le savoir Peaux |
| Stockages | Entrepôt |
| Terres | Terre défrichée avec le savoir Pierre polie |

- La catégorie vient des contrats de l’ouvrage ([`buildCategories.ts`](../../src/gameView/buildCategories.ts)) : un nouvel ouvrage se range seul.
- Le puits stocke aussi de l’eau, mais on y travaille : c’est un atelier.
- Un ouvrage qui demande un savoir reste caché jusqu’à ce savoir, pour garder la surprise. Une catégorie vide ne s’affiche pas.
- La ressource qui manque s’affiche en rouge. L’infobulle dit pourquoi un ouvrage est grisé.

## Métiers

- Le panneau Métiers est à gauche, sous les habitants. Il est ouvert au départ ; bouton dans la barre du haut, ou touche `M`.
- Une pastille sur ce bouton compte les personnes sans métier.
- La fiche d’un atelier (puits, séchoir) permet aussi d’ajouter ou de retirer quelqu’un.
- Un métier est partagé : avec deux séchoirs, les deux fiches montrent la même équipe.
