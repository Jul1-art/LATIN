# LATIN — Pour la vie

Application React de découverte des treize citations latines, du film d’introduction et de la présence du latin au quotidien.

## Parcours

- **Accueil animé** — Le titre et le portrait apparaissent dès l’ouverture. Le casque et l’icône audio permettent de lancer ou de couper la musique.
- **Treize citations** — La recherche accepte le latin, la traduction ou l’auteur, avec ou sans accents. Trois filtres regroupent les textes par thème, *Vivre*, *Oser* et *Penser*.
- **Lecture** — Chaque citation réunit une traduction, une attribution et un exemple. Les flèches du clavier et le balayage tactile permettent de passer de l’une à l’autre.
- **Le latin au quotidien** — Huit exemples relient marques, littérature et expressions courantes. Les boucles vidéo muettes se lancent quand elles entrent à l’écran.
- **Film de 2 min 07 s** — Le lecteur choisit la version verticale ou horizontale à l’ouverture. Il propose des chapitres et des vitesses de 0,75× à 1,5×.
- **Sources et crédits** — Les références des images, de la musique et des polices sont accessibles depuis le pied de page et le lecteur vidéo.

## Développement

Le projet utilise React, TypeScript, Vite et GSAP.

```sh
npm install
npm run dev
```

Ouvrir [le site local](http://127.0.0.1:3000/LATIN/) avec le serveur Vite en marche. Une ouverture directe d’`index.html` par double-clic utilise `file://`, qui ne peut pas charger le point d’entrée TypeScript.
