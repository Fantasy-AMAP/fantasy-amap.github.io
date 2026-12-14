# Fantasy AIGC Team

We are a research team at Alibaba AMAP CV Lab working on generative worlds, embodied interaction, and digital humans. Our homepage brings together demos from ABot-World and other selected projects, a research library, and open roles.

[Team homepage](https://fantasy-amap.github.io/) · [Research and publications](profile/README.md) · [Join us](https://fantasy-amap.github.io/#join-us)

## Preview locally

The site uses static HTML, CSS, and JavaScript. From the repository root, use Python 3 to regenerate and serve the site.

```sh
python3 profile/generate.py
python3 profile/preview.py
```

Open [the local homepage](http://127.0.0.1:8766/). The preview server forwards requests for the public HLS films listed in the project data because OSS allows the deployed site’s origin. The published HTML points directly to OSS.

## Update the site

- Edit [`profile/content.json`](profile/content.json) for project descriptions, publications, links, covers, and demo media.
- Edit [`profile/static.json`](profile/static.json) for the homepage copy, featured projects, milestones, and recruiting information. Set the team illustration in `hero.artwork`. Each entry in `flagships.items` specifies the project ID, caption, film duration, chapter start times in seconds, and an optional cover.
- Edit [`profile/generate.py`](profile/generate.py), [`style.css`](style.css), and [`script.js`](script.js) for page structure, styling, and interactions, respectively. Site media lives in [`assets/`](assets/).

The opening illustration is AI-generated team artwork. Selected projects and the library share full-length films from `profile/content.json`. HLS loads on demand, with complete MP4s as fallbacks.

- [ABot-World-0.5](https://amap-cvlab.oss-cn-zhangjiakou.aliyuncs.com/github/abot-world-0-5/launch/en/master.m3u8) and [FantasyWorld](https://amap-cvlab.oss-cn-zhangjiakou.aliyuncs.com/github/fantasy-world-20261214/film/master.m3u8) use their project HLS streams.
- [FantasyTalking](https://amap-cvlab.oss-cn-zhangjiakou.aliyuncs.com/github/fantasy-talking/film/master.m3u8) is packaged from the [official full film](https://fantasy-amap.github.io/fantasy-talking/assets/fantasytalking.mp4). The 1080p video and stereo AAC track retain the original encodings. The 360p and 720p variants align to the same keyframes.

Keep each film’s `master.m3u8` URL stable and serve it with `Cache-Control: no-cache`. Upload new renditions to fresh paths, verify their segments and playlists, then publish the master last. Only immutable files with unique URLs should use long-lived caching. Keep older renditions available for active players.

After changing the content or generator, run `python3 profile/generate.py` and include the resulting changes to `index.html`, `index.zh.html`, and `profile/README.md` in the same commit.
