# LATIN — Pour la vie

Application React de découverte des treize citations latines, du film d’introduction et de la présence du latin au quotidien.

## Fonctionnalités

- **Exploration des citations** : 13 citations numérotées en chiffres romains (I à XIII), classées par thèmes (*Vivre*, *Oser*, *Penser*) avec recherche insensible aux accents.
- **Lecteur de citation** : Modal immersif affichant le texte latin, la traduction française, l’attribution d’auteur, la copie vers le presse-papiers et la navigation séquentielle.
- **Film de 2 min 07 s**. Treize citations et une séquence sur le latin au quotidien. Le lecteur propose des chapitres et des vitesses de 0,75× à 1,5×.
- **Le latin au quotidien** : 8 découvertes modernes (Audi, Expecto Patronum, Acer, etc., ASICS, locutions courantes).
- **Crédits et sources** : Inventaire documenté des ressources visuelles et musicales (NASA, ESO, MDN, CC0).
- **Statistiques** : Tableau de bord des visites uniques.

## Développement

Projet propulsé par React, TypeScript et Vite :

```sh
npm install
npm run dev
```

Ouvrir [le site local](http://127.0.0.1:3000/LATIN/) avec le serveur Vite en marche. Une ouverture directe d’`index.html` par double-clic utilise `file://`, qui ne peut pas charger le point d’entrée TypeScript.
