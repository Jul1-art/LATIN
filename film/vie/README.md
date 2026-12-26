# Le latin. Pour la vie.

Le buste de la couverture ouvre le film sur la question « Le latin, une langue morte ? ». Après la Rome de Piranèse, le montage passe du dé de César à une empreinte sur la Lune. À 1 min 08 s, une nageuse introduit la citation de Juvénal qui mène à ASICS. Audi, « et cetera » et « a priori » prolongent la séquence du quotidien. Les étoiles et la Terre ferment le film à 2 min 07 s.

[`edit.py`](edit.py) fixe les 21 chapitres et reprend les treize citations de [chapters.json](../chapters.json). [scenes.py](scenes.py) compose les plans dans chaque orientation. Les sources visuelles et leurs empreintes SHA-256 figurent dans [source-files.json](../source-files.json).

La partition originale de [score.py](score.py) fait passer un motif de quatre notes du piano et de la harpe aux cordes et aux cors. Les échantillons de VSCO 2 Community Edition, sous licence CC0, sont sélectionnés dans [samples.py](samples.py). Les deux versions partagent la même piste stéréo à 48 kHz.

## Refaire les deux versions

Depuis la racine du dépôt, utiliser Python 3.11, OpenGL 3.3 et une installation de FFmpeg qui fournit `ffprobe` et `libx264`. La préparation télécharge les médias dans `film/sources/` et les instruments dans `film/render/vie/vsco/`.

```powershell
python -m pip install -r film/vie/requirements.txt
python film/vie/render.py prepare
python film/vie/score.py
python film/vie/render.py render
python film/vie/render.py encode --cpu
python film/vie/render.py mux
python film/vie/verify.py
```

Par défaut, `render` utilise NVENC pour les plans intermédiaires. Sans NVENC, lancer `python film/vie/render.py render --cpu`. OpenGL reste nécessaire à la composition. L’étape `encode --cpu` utilise x264 en deux passes pour les fichiers finaux.

Pour contrôler quelques images, `python film/vie/review.py 4 9 53 119` crée une planche dans `film/render/vie/proof.jpg`. Ajouter `--portrait` pour la version verticale. Après une modification isolée, `render.py render --only reply` recalcule le plan de réponse. Relancer ensuite l’encodage, l’assemblage et la vérification.

## Intégrer les fichiers au site

Le contrôle décode les deux films en entier, compare le son et vérifie les chapitres, les 7 620 images par version et la taille de chaque MP4. Après validation, copier les deux films, leurs affiches et le fichier de chapitres ensemble.

```powershell
Copy-Item -Path film/render/vie/latin-intro*.mp4, film/render/vie/latin-intro*-poster.webp -Destination public/assets/
Copy-Item -Path film/render/vie/chapters.json -Destination public/film/
python film/vie/verify.py --published
npm.cmd run build
```

## Préparer les versions de lecture

Après avoir publié de nouveaux masters, créer les versions HD et légères avec FFmpeg et ffprobe disponibles sur le PATH. Le script conserve les deux masters 4K et produit les quatre MP4 dans `public/assets/`.

```powershell
python film/vie/encode_web.py
python film/vie/encode_web.py --verify-only
```

Les versions `latin-intro-web.mp4` et `latin-intro-mobile-web.mp4` utilisent une image de 1920 × 1080 ou 1080 × 1920. Les versions `latin-intro-lite.mp4` et `latin-intro-mobile-lite.mp4` utilisent une image de 1280 × 720 ou 720 × 1280. Les quatre versions partagent la même piste AAC stéréo à 128 kbit/s et gardent la durée de 127 secondes.

L’encodage H.264 à 30 images par seconde utilise un débit vidéo maximal cible de 3 Mbit/s en HD et 1,4 Mbit/s pour les versions légères. L’index MP4 précède les images, et les images clés sont espacées d’au plus deux secondes avec une image clé au début de chaque chapitre. Le script vérifie les métadonnées, les chapitres et le décodage complet avant de publier les fichiers. Le rapport de contrôle est enregistré dans `film/render/vie/web/verified.json`.

Pour le montage actuel, les fichiers de lecture ont les tailles suivantes, contre environ 95 Mo par master.

| Orientation | HD | Légère |
| --- | --- | --- |
| Paysage | 41,26 Mo | 18,53 Mo |
| Portrait | 40,72 Mo | 17,97 Mo |
