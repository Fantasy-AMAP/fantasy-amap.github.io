# Fantasy AIGC Team

We are a research team at Alibaba AMAP CV Lab working on generative worlds, embodied interaction, and digital humans. Our homepage brings together demos from ABot-World and other selected projects, a research library, and open roles.

[Team homepage](https://fantasy-amap.github.io/) · [Research and publications](profile/README.md) · [Join us](https://fantasy-amap.github.io/#join-us)

## Preview locally

The site uses static HTML, CSS, and JavaScript. From the repository root, use Python 3 to regenerate and serve the site.

```sh
python3 profile/generate.py
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [localhost:8000](http://127.0.0.1:8000/).

## Update the site

- Edit [`profile/content.json`](profile/content.json) for project descriptions, publications, links, covers, and demo media.
- Edit [`profile/static.json`](profile/static.json) for the homepage copy, featured projects, milestones, and recruiting information. The latest-release video and its poster are set under `hero.feature`.
- Edit [`profile/generate.py`](profile/generate.py), [`style.css`](style.css), and [`script.js`](script.js) for page structure, styling, and interactions, respectively. Site media lives in [`assets/`](assets/).

After changing the content or generator, run `python3 profile/generate.py` and include the resulting changes to `index.html`, `index.zh.html`, and `profile/README.md` in the same commit.
