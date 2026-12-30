# Miel & Zaatar

Site de démonstration d'un restaurant fictif, libanais et pâtissier, à Yamoussoukro. React, TypeScript, Vite, Tailwind. Films 3D calculés dans Blender.

En ligne : https://miel-zaatar.vercel.app (mis à jour à chaque push sur `feat/site-miel-zaatar`).

- `npm install`, puis `npm run dev` pour travailler, `npm run build` pour publier `dist/`.
- Plats et prix : `src/constants/carte.json`. Chaque rubrique a sa page, `/carte/<id>` ; sa couleur et sa photo sont dans `src/constants/apparences.ts` (à compléter pour toute nouvelle rubrique). Nom, numéro WhatsApp (vide en démonstration), quartiers et tarifs de livraison : `src/constants/infos.ts`.
- L'hébergeur doit renvoyer `index.html` pour toutes les adresses (`/carte`, `/carte/pizzas`…) : c'est le rôle de `vercel.json`.
- Composants copiés de 21st.dev puis adaptés : `src/components/ui/`.
- Photos : Unsplash (licence gratuite), à remplacer par celles du restaurant dans `src/assets/`.

## Ouverture, carnet et atelier pizza

- L'ouverture joue deux films, qui avancent et reculent avec le défilement (et la réservation deux autres : `table`, qui se dresse, et `capacite`, qui s'agrandit de 1 à 12 personnes) calculés dans Blender (`public/film/`). L'ouverture et `table` sont des vidéos H.264 avec transparence, assemblées par `rendu-3d/video.sh` et lues par `src/utils/video.ts` ; `capacite` reste une suite d'images, pour s'arrêter à n'importe quelle taille. Passage au four : `src/constants/preparation.ts`. Scènes à modifier ou recalculer : `rendu-3d/` (mode d'emploi en tête de `rendu.sh`).
- Le carnet à feuilleter (`src/components/carnet/`) se met en page tout seul à partir de `carte.json`.
- L'atelier pizza (`src/components/pizza/`) lit les recettes dans le détail des pizzas de `carte.json`. Un nouvel ingrédient se déclare dans `src/constants/pizzas.ts`, avec ses deux images dans `src/assets/pizza/`.
- Aucun prix par ingrédient n'existe sur la carte : une composition libre part du prix de la pizza la plus proche et indique « suppléments à confirmer ».
- Film de la pizza, pizzas de la carte (`src/assets/pizza/entieres/`) et images de l'atelier : scènes `rendu-3d/pizza-realiste/` (`scene.py` pour le film, `atelier.py` pour les vues de dessus, puis `film-site.py` et `exporter.py` pour convertir). Matières entièrement calculées, sans photo. Une nouvelle pizza sans image entière est composée automatiquement ingrédient par ingrédient.
- Ancienne version de la pizza, gardée pour référence : matières (`rendu-3d/matieres.py`) tirées de photos CC0, libres d'usage commercial : fromage, Manjil Aryal (wordpress.org/photos/photo/872697a34d) ; croûte, Selja Bhalala (wordpress.org/photos/photo/4868692ef5).
- Gâteau à personnaliser : image `src/assets/gateau/` (scène `rendu-3d/mot.py`), message écrit par `src/utils/glacage.ts`.
- Photos des rubriques (`src/assets/plats/`) : 11 viennent du répertoire photo de WordPress (CC0), illustrations à remplacer par les photos du restaurant : 9506b12271, 2256b1fa2d, 8406b1b927, 1856aff5d2, 3276aff5cc, 9536a23129, 1996a70dcc, 6756a2051a, 3676aaa3bf, 1626aaceb0, 3096a5bde8 (`wordpress.org/photos/photo/<id>/`).
- Prix de la pizza composée : suppléments estimés dans `src/constants/pizzas.ts` (`supplement`), à remplacer par ceux du restaurant.
- Photos des plats (`src/assets/vignettes/`, 320 px, rondes) : le champ `photo` de chaque plat dans `src/constants/carte.json` donne le nom du fichier. Pour mettre la vraie photo d'un plat, déposez-la dans ce dossier et changez ce champ. Les plats très proches partagent une photo. Ce sont des illustrations, pas les plats du restaurant ; celles des pizzas sont générées à partir de leur recette.
  - Sources CC0, répertoire WordPress (`wordpress.org/photos/photo/<id>/`) : 1036aeaaa3, 1156ac4e93, 13269f6f1d, 1446b0d145, 1496a21709, 1526afdee2, 176a6feed1, 194697966c, 196aacf542, 2268ecb1fe, 2326a56862, 23365be979, 2456b2cd1d, 246aace829, 2476b09891, 2565441e36, 2596a11599, 2636a11d70, 2646a1d27f, 2846ae9912, 2996a25d96, 309651c2cf, 3463723dfd, 3576ab6738, 3596795c8a, 3646b04d90, 3756aceb80, 3756b325a3, 3956ac607c, 3956ac62f2, 3956adb90c, 4086b19652, 4176ae8a6b, 426b1226d4, 4306b24a6f, 4336b0fbfa, 4366a2a368, 4396b04da0, 4546b0325f, 4606abe58d, 4776a0753a, 48063723e3, 4996b12588, 5046ae4791, 52369a98bb, 5416a28fa9, 5636a2a51e, 5726a0bdde, 59369ce0a2, 6036b08d09, 6046a68463, 6066b122df, 63165729bf, 6446b00bf8, 646b195e00, 674632a8c9, 676b10fdf8, 7036b006d1, 70869e88d7, 7156af52c0, 7236ad2260, 7316225090, 75669665a3, 7576a9e770, 7666aec7b0, 766b19ab24, 7676b0fdcb, 7676b10622, 7696a70db4, 7736a28fbe, 7806afc053, 78669d4b81, 79069775d7, 7986a25dbc, 8216b122db, 8316a27355, 8436992157, 8536ae9644, 8666ae982e, 8736b014a2, 8766ac0f65, 9326b08d08, 9436b2e45d, 9466a0873f, 9466a142de, 9496a29131, 95268da9ca, 9856a565c7, 9866aace6b.
  - Sources CC0 ou domaine public, Wikimedia Commons : https://commons.wikimedia.org/wiki/File:Arab_Salad.jpg ; https://commons.wikimedia.org/wiki/File:Bottle_of_Water.jpg ; https://commons.wikimedia.org/wiki/File:Butterfly_chicken_with_roasted_vegetables_-_Massachusetts.jpg ; https://commons.wikimedia.org/wiki/File:Chicken_breast,_roasted_with_olive_oil_and_black_pepper,_on_peas_-_Massachusetts.jpg ; https://commons.wikimedia.org/wiki/File:Fattoush.jpg ; https://commons.wikimedia.org/wiki/File:Flatbread_with_chicken,_halloumi,_avocado,_sumac_veggies,_labneh_tahini,_and_tomato_sauce_-_San_Francisco,_CA.jpg ; https://commons.wikimedia.org/wiki/File:Ful_Medames.JPG ; https://commons.wikimedia.org/wiki/File:Labneh01.jpg ; https://commons.wikimedia.org/wiki/File:Lamb_Gyro_Souvlaki_Wrap_at_Skewers_on_Commercial.jpg ; https://commons.wikimedia.org/wiki/File:Pr%C3%A9paration_d%27un_tzatz%C3%ADki_maison_en_mars_2020_(006).jpg ; https://commons.wikimedia.org/wiki/File:Roasted_chicken_half,_Frauenstein.jpg ; https://commons.wikimedia.org/wiki/File:Tavern_Library_(Likotinarea)_-_tzatziki.jpg ; https://commons.wikimedia.org/wiki/File:Turkish_Coffee_-_Lavash_2023-12-13.jpg ; https://commons.wikimedia.org/wiki/File:Tzatz%C3%ADki_maison_en_mars_2020_(001).jpg.

## Atelier crêpe

- `components/crepe/` : l'atelier, au-dessus des crêpes de la carte. `constants/crepes.ts` : ingrédients et suppléments **estimés**, à valider par le restaurant.
- `rendu-3d/crepe/scene.py` : une seule scène, de la crêpe à plat à la boîte fermée. `rendu.sh` calcule les images, `exporter.py` les convertit vers `public/film/crepe/`.
- Chaque ingrédient est un calque transparent : la crêpe qui s'enroule est toujours celle que le client a composée.

## Ateliers burger, chawarma, salade, gaufre, manakish et glace, et emballages

- `components/atelier/` : un seul composant (`AtelierPile`) pour les six produits. Ingrédients, plats de la carte reconnus et ordre d'empilage : `constants/ateliers.ts` et `constants/ateliers-levant.ts` (chawarmas et salades). Les suppléments absents de la carte sont signalés **ESTIMÉ**, à valider par le restaurant.
- **Prix** (`prixDe` dans `utils/atelier.ts`) : un plat de la carte garde toujours son prix ; une recette modifiée part du plat le plus complet qu'elle contient, plus les suppléments.
- **Compositions supposées** (`suppose: true`) : la carte ne détaille ni le chawarma mixte, ni le fatouche, ni le taboulé, ni la gaufre et la crêpe spéciales. Le client en est averti sous le bouton. La « Coupe spéciale » n'a pas d'atelier, faute de composition.
- `components/emballage/` : la boîte est faite de deux couches d'images, derrière et devant ; le produit composé est dessiné entre les deux. Cadrages : `constants/emballages.ts`. Le chawarma n'a pas de boîte : son pain se replie sur sa garniture, puis le papier l'emballe (`enroule`). La salade part dans son bol, sous couvercle et bandeau ; la glace dans son pot, sous un dôme.
- `rendu-3d/ateliers/` : `scene.py` et `levant.py` (chawarmas, salades, frites), `rendu.sh` pour calculer, `exporter.py` pour convertir vers `src/assets/ateliers/` et `public/film/boites/`. Les images `lots/` découpent un ingrédient en trois poignées, qui tombent l'une après l'autre.

## Page d'une rubrique

- `/carte/<rubrique>?plat=<nom>#personnaliser` ouvre l'atelier avec les ingrédients de ce plat. `utils/personnaliser.ts` dit quels plats savent le faire ; le nom doit être écrit comme dans `carte.json`.
- `EnTeteRubrique` sert les photos des plats autour de celle de la rubrique ; `BarreRubriques` et `ChoixPlat` partagent `components/common/Rail.tsx` (défilement sans barre visible, flèches à la souris).

## Boissons, milkshakes et commande

- **Boissons** (`components/boisson/AtelierBoisson.tsx`) : chaque boisson de la carte est servie sous les yeux du client. Recettes, verres et couleurs dans `constants/boissons.ts` ; le nom d'un plat doit être écrit comme dans `carte.json`.
- **Milkshake** (`components/boisson/AtelierMilkshake.tsx`) : parfums, ajouts et dessus dans `constants/milkshakes.ts`. Un ajout ou un dessus autre que la chantilly fait passer au prix du « Milkshake spécial » : **estimation à confirmer par le restaurant**.
- **Emballage** (`utils/emporter.ts`, `components/boisson/EmporterVue.tsx`) : une boisson chaude part en gobelet carton avec couvercle noir, un jus en gobelet transparent avec couvercle et paille, un milkshake sous un dôme, le tout calé dans un support en kraft. Une boisson vendue fermée (`fermee` dans `constants/boissons.ts`) part en canette ou en bouteille, **sans logo de marque**.
- **Dessin** : `utils/liquide.ts` (niveau, vagues, filet, glaçons, vapeur), `utils/service.ts` (déroulé d'une boisson), `utils/milkshake.ts` (déroulé du milkshake). Aucune bibliothèque ajoutée.
- **Images** : `rendu-3d/boissons/`. `bash rendu-3d/boissons/rendu.sh <dossier absolu> [noms]` calcule les images dans Blender, puis `python rendu-3d/boissons/exporter.py <dossier>` les place dans `src/assets/boissons/`.
- **Commande** (`/commande`) : relecture, retrait annulable, idées selon le panier, mode de retrait, puis validation : WhatsApp s'ouvre et le reçu sort de l'imprimante. Modifier la commande retire le reçu, il faut la valider à nouveau. Reçu adapté de [Receipt Checkout](https://21st.dev/@whosmariiia/components/receipt-checkout). Le numéro WhatsApp se règle dans `constants/infos.ts`.
