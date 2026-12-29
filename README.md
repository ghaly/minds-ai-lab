# Site web de MINDS-AI Lab

Site statique (Astro), en français, anglais et arabe (de droite à gauche). Pas de base de données : tout le contenu est dans le dossier `src/data/`.

## Lancer le site sur votre ordinateur

Prérequis : [Node.js](https://nodejs.org) version 22.23 ou plus récente.

```bash
npm install
npm run dev
```

Ouvrez ensuite http://localhost:4321. Le site se recharge tout seul quand vous modifiez un fichier.

Pour produire la version finale (dossier `dist/`) : `npm run build`, puis `npm run preview` pour la vérifier.

## Mettre en ligne sur GitHub Pages

1. Créez un dépôt GitHub et envoyez-y ce dossier (branche `main`).
2. Dans le dépôt : **Settings → Pages → Source : GitHub Actions**.
3. Chaque modification envoyée sur `main` met le site à jour automatiquement en 1 à 2 minutes (onglet **Actions** pour suivre).

L'adresse sera `https://<compte>.github.io/<nom-du-depot>/`. Un domaine personnalisé se configure dans la même page **Settings → Pages**.

## Espace d'administration

L'adresse `/admin/` du site mène à [Pages CMS](https://app.pagescms.org/github/ghaly/minds-ai-lab), qui permet de modifier le contenu avec des formulaires, sans toucher au code. Chaque enregistrement est envoyé sur `main` et met le site à jour en 1 à 2 minutes.

**Première mise en service** (une seule fois, par le propriétaire du dépôt) :

1. Connectez-vous à https://app.pagescms.org avec GitHub.
2. Installez l'application GitHub de Pages CMS en choisissant **Only select repositories**, puis seulement ce dépôt.
3. Ouvrez le projet et vérifiez que les rubriques s'affichent (Équipe, Publications, Actualités…).

**Inviter quelqu'un** : dans Pages CMS, **Collaborators → Invite collaborator**, puis son adresse e-mail. Un compte GitHub n'est pas nécessaire. Les personnes invitées modifient le contenu et les images, pas le code. Retirez leur accès au même endroit quand elles quittent le laboratoire.

À savoir :

- Le dépôt est public : tout ce qui est enregistré est visible, même supprimé ensuite. N'y mettez aucune information confidentielle.
- Les formulaires sont décrits dans `.pages.yml`. Si vous ajoutez un champ dans `src/data/`, ajoutez-le aussi dans ce fichier, sinon il serait effacé au prochain enregistrement (`npm test` le signale).
- Les commentaires des fichiers `src/data/*.yaml` disparaissent au premier enregistrement ; les explications restent dans ce README et dans les formulaires.
- Avec un nom de domaine, changez aussi `settings.site.url` dans `.pages.yml`.

## Où se trouve quoi

| Fichier | Contenu |
|---|---|
| `src/data/site.yaml` | nom, université, phrase de mission, chiffres clés (affichés dès qu'ils sont remplis), contact |
| `src/data/themes.yaml` | axes de recherche (le champ `icon` choisit l’icône) |
| `src/data/team.yaml` | membres |
| `src/data/projects.yaml` | projets |
| `src/data/publications.bib` | publications (BibTeX) |
| `src/data/news.yaml` | actualités |
| `src/data/datasets.yaml` | jeux de données et outils |
| `src/data/openings.yaml` | offres de stage, thèse, postdoc |
| `.pages.yml` | formulaires de l'espace d'administration |
| `src/styles/theme.css` | **toutes les couleurs** du site |
| `src/i18n/ui.ts` | textes fixes (menus, boutons) en FR / EN / AR |
| `public/logo.svg`, `public/favicon.png` | symbole du logo (en-tête, onglet du navigateur) |
| `public/images/logo-full.webp`, `public/og-image.png` | logo complet, image de partage sur les réseaux |
| `public/images/team/` | photos des membres |

Les textes traduisibles s'écrivent ainsi : `fr: "…"`, `en: "…"`, `ar: "…"`. Si une langue manque, le français s'affiche.

Dans les fichiers YAML, l'indentation compte : utilisez des espaces (jamais de tabulations) et gardez l'alignement de l'exemple. Mettez les textes entre guillemets.

## Ajouter un membre

1. Placez sa photo (carrée, environ 400×400 px, en JPG) dans `public/images/team/`, par exemple `amina-k.jpg`.
2. Dans `src/data/team.yaml`, ajoutez à la fin :

```yaml
- name: "Prénom Nom"
  role: phd            # head, permanent, postdoc, engineer, phd ou alumni
  title:
    fr: "Doctorante (2025–)"
    en: "PhD student (2025–)"
    ar: "طالبة دكتوراه (2025–)"
  photo: "amina-k.jpg"
  themes: [frugal-ai]     # identifiants de themes.yaml
  email: ""
  links:
    scholar: "https://scholar.google.com/citations?user=..."
    orcid: ""
    website: ""
```

Quand quelqu'un quitte le laboratoire, remplacez son `role` par `alumni` plutôt que de le supprimer.

## Ajouter une publication

1. Exportez l'entrée en BibTeX depuis Google Scholar (bouton « Citer » → BibTeX), HAL, DBLP ou Zotero.
2. Collez-la dans `src/data/publications.bib`.
3. Facultatif : ajoutez `theme = {frugal-ai}` pour la rattacher à un axe, et `pdf = {…}` ou `code = {…}` pour des liens.

```bibtex
@inproceedings{nom2026titre,
  title     = {Titre de l'article},
  author    = {Nom, Prénom and Autre, Prénom},
  booktitle = {Nom de la conférence},
  year      = {2026},
  doi       = {10.xxxx/xxxxx},
  theme     = {frugal-ai}
}
```

La liste est triée automatiquement par année. Les 5 plus récentes apparaissent sur l'accueil.

## Ajouter une actualité

Dans `src/data/news.yaml`, ajoutez une entrée (l'ordre n'a pas d'importance, le site trie par date) :

```yaml
- slug: soutenance-amina-2027      # unique, sans espace ni accent : devient l'adresse de la page
  date: "2027-03-15"
  title:
    fr: "Soutenance de thèse d'Amina K."
    en: "PhD defence of Amina K."
    ar: "مناقشة أطروحة أمينة ك."
  summary:
    fr: "Une phrase qui résume l'actualité."
    en: "One sentence summarising the news."
    ar: "جملة تلخّص الخبر."
  body:
    fr: |
      Premier paragraphe.

      Deuxième paragraphe.
```

Image facultative : placez-la dans `public/images/news/` et ajoutez `image: "photo.jpg"` et `image_alt: { fr: "Description de l'image" }`.

Les 3 actualités les plus récentes apparaissent sur l'accueil.

## Changer les couleurs ou le logo

- Couleurs : modifiez uniquement `src/styles/theme.css`. Vérifiez le contraste texte/fond (au moins 4,5:1) sur https://webaim.org/resources/contrastchecker/.
- Logo : remplacez `public/logo.svg` (symbole carré, fond transparent), `public/favicon.png` (64×64) et `public/og-image.png` (1200×630) en gardant les mêmes noms de fichiers.

## Informations à confirmer

Toute information non validée est écrite `[à confirmer]` dans les fichiers et n'apparaît pas sur le site : la mention est retirée du texte, et les fiches ou coordonnées qui la contiennent sont masquées. Pour retrouver ce qui reste à compléter :

```bash
grep -rn "à confirmer" src public
```

## Vérifications

```bash
npm run check   # types et composants
npm test        # construit le site puis vérifie contenu, liens et sécurité
npm audit       # failles connues dans les dépendances
```

Ces vérifications sont aussi faites automatiquement avant chaque publication.

Si un fichier de `src/data/` contient une erreur (axe inconnu, photo absente, date impossible, lien incomplet, accolade oubliée…), le site n'est pas publié et un message en français indique le fichier et l'entrée à corriger. La version en ligne reste intacte.

Une offre dont la date limite est passée disparaît à la publication suivante. Pour l'enlever sans rien modifier : onglet **Actions → Déployer sur GitHub Pages → Run workflow**.

La politique de sécurité (scripts, images et polices du site uniquement) est dans `astro.config.mjs` : pour intégrer un service extérieur (carte, vidéo), il faudra l'y autoriser.
