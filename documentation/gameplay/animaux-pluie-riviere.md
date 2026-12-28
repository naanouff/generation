# Animaux, pluie et rivière

Livré le 2026-12-28, à relire en jeu. Suite de [chasse-aliments-statistiques.md](chasse-aliments-statistiques.md) et de [saisons-vegetation.md](saisons-vegetation.md).

## Animaux

Quatre modèles animés de l’auteur remplacent les assemblages provisoires : lièvre, biche, sanglier, canard.

- La bête suit son vrai mouvement : elle accélère, tourne, marche ou court selon sa vitesse. Les pattes avancent au rythme du sol parcouru.
- Deux promenades par jour, des haltes pour manger, une nuit couchée.
- Trois canards vivent sur la rivière. Ils nagent, et se posent sur la glace en hiver. Ils se chassent comme le reste.
- Équilibre vérifié sur 40 parties simulées : 40 gagnées.

Les originaux 2048 sont dans `documentation/mocup/models/`, les copies 512 dans `public/models/`. `scripts/prepare-wildlife-models.py` produit les unes à partir des autres.

## Pluie

- Chaque goutte éclate là où elle tombe : sol, arbres, rochers, tas de bois et de vivres, bâtiments.
- Les flaques forment une seule nappe découpée dans le terrain. Aucune ne flotte ni ne s’enfonce sur une pente.
- Le niveau monte tant qu’il pleut : les flaques voisines se rejoignent. Il redescend ensuite. Tout s’arrête en pause.

## Rivière

- **Tracé.** Une seule courbe, `riverCourse.ts`, sert au lit, aux berges, à l’eau et aux chemins des habitants. Les coudes ont disparu. Les deux shaders portent la même courbe, un test vérifie l’accord.
- **Rides.** Un bruit lisse remplace l’ancien, qui dessinait des carrés. Les petites rides s’effacent au loin, avant de tomber sous la taille d’un pixel.
- **Reflet.** L’eau reflète le ciel du moment : dégradé, soleil, lune, nuages. Peu de reflet vu d’en haut, beaucoup au ras de l’eau.
- **Ce qui flotte.** Des ronds autour des canards au repos, un sillage en V derrière ceux qui nagent. Les nénuphars ouvrent un sillage vers l’aval.
- Écume aux berges, au gué et derrière les rochers. Ronds de pluie. Rien de tout cela sur la glace.

## Limites

- Seul le ciel se reflète. Ni les arbres, ni les berges, ni les étoiles.
- Le ciel de l’eau est recalculé dans `valley_water_functions.wgsl`. Changer le ciel dans `procedural_skybox_realtime.wgsl` oblige à changer les deux.
- Onze places pour ce qui flotte : huit nénuphars, trois canards.
