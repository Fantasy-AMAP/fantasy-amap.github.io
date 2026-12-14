"""Build the English homepage, legacy redirect, and organization README."""

import argparse
import html
import json
import re
import struct
from collections import Counter
from pathlib import Path
from urllib.parse import quote, unquote, urljoin, urlsplit


ROOT = Path(__file__).resolve().parent.parent
SITE_URL = "https://fantasy-amap.github.io/"
TEAM = "Fantasy AIGC Team"
BRAND = "assets/brand/"
POSTER_SIZE = (1600, 900)
JPEG_SOF = {0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF}
REPO_PATTERN = r"[\w.-]+/[\w.-]+"


def escape(value):
    return html.escape(str(value), quote=True)


def link_url(link):
    value = (link.get("url") or link.get("href") or "").strip()
    if not value or value == "#" or re.search(r"[\x00-\x20\\]", value):
        return ""
    parts = urlsplit(value)
    if parts.scheme:
        return value if parts.scheme in ("http", "https", "mailto", "tel") else ""
    return "" if value.startswith("//") else value


def valid_links(links):
    result = []
    for link in links:
        url = link_url(link)
        label = link.get("label", "")
        if not url or link.get("coming_soon") or link.get("status") == "coming_soon":
            continue
        if re.search(r"\bcomm?ing\s+soon\b", label, re.IGNORECASE):
            continue
        item = {"url": url, "label": label, "kind": link.get("kind", ""), "primary": bool(link.get("primary"))}
        repo = link.get("repo") or ""
        parts = urlsplit(url)
        if not repo and item["kind"] == "github" and parts.scheme == "https" and parts.netloc.lower() == "github.com":
            repo = parts.path.strip("/")
        if re.fullmatch(REPO_PATTERN, repo, re.ASCII):
            item["repo"] = repo
        result.append(item)
    return result


def canonical_url(project):
    links = project["links"]
    return next(
        (link["url"] for link in links if link["kind"] == "project"),
        next((link["url"] for link in links if link["primary"]), links[0]["url"] if links else ""),
    )


def jpeg_dimensions(file):
    file.seek(2)
    while True:
        marker = file.read(1)
        if marker != b"\xff":
            return None
        while marker == b"\xff":
            marker = file.read(1)
        if not marker or marker[0] in (0xD9, 0xDA):
            return None
        if marker[0] in (0x01, *range(0xD0, 0xD8)):
            continue
        length = struct.unpack(">H", file.read(2))[0]
        if length < 2:
            return None
        if marker[0] in JPEG_SOF:
            height, width = struct.unpack(">HH", file.read(5)[1:])
            return width, height
        file.seek(length - 2, 1)


def webp_dimensions(file):
    file.seek(12)
    while chunk := file.read(8):
        name, length = struct.unpack("<4sI", chunk)
        if name == b"VP8X" and length >= 10:
            data = file.read(10)
            return int.from_bytes(data[4:7], "little") + 1, int.from_bytes(data[7:10], "little") + 1
        if name == b"VP8L" and length >= 5:
            signature, bits = struct.unpack("<BI", file.read(5))
            if signature == 0x2F:
                return (bits & 0x3FFF) + 1, ((bits >> 14) & 0x3FFF) + 1
        elif name == b"VP8 " and length >= 10:
            data = file.read(10)
            if data[3:6] == b"\x9d\x01\x2a":
                width, height = struct.unpack("<HH", data[6:10])
                return width & 0x3FFF, height & 0x3FFF
        else:
            file.seek(length + (length % 2), 1)
            continue
        return None
    return None


def svg_dimensions(file):
    file.seek(0)
    root = re.search(rb"<svg\b[^>]*>", file.read(16384))
    if not root:
        return None
    attrs = dict(re.findall(rb"""\s([\w:-]+)\s*=\s*['"]([^'"]*)['"]""", root[0]))

    def pixels(name):
        match = re.fullmatch(rb"(\d+(?:\.\d+)?|\.\d+)(?:px)?", attrs.get(name, b"").strip())
        return float(match[1]) if match else 0

    width, height = pixels(b"width"), pixels(b"height")
    view_box = re.split(rb"[\s,]+", attrs.get(b"viewBox", b"").strip())
    if len(view_box) == 4:
        intrinsic_width, intrinsic_height = map(float, view_box[2:])
        if intrinsic_width > 0 and intrinsic_height > 0:
            if not (width or height):
                width, height = intrinsic_width, intrinsic_height
            elif not width:
                width = height * intrinsic_width / intrinsic_height
            elif not height:
                height = width * intrinsic_height / intrinsic_width
    return round(width), round(height)


def image_dimensions(root, src, fallback):
    url = urlsplit(src)
    if url.scheme or url.netloc or not url.path:
        return fallback
    path = root / unquote(url.path).lstrip("/")
    try:
        with path.open("rb") as file:
            header = file.read(24)
            dimensions = None
            if header.startswith(b"\x89PNG\r\n\x1a\n") and header[12:16] == b"IHDR":
                dimensions = struct.unpack(">II", header[16:24])
            elif header.startswith(b"\xff\xd8"):
                dimensions = jpeg_dimensions(file)
            elif header[:4] == b"RIFF" and header[8:12] == b"WEBP":
                dimensions = webp_dimensions(file)
            elif path.suffix.lower() == ".svg":
                dimensions = svg_dimensions(file)
    except (OSError, struct.error, ValueError, OverflowError):
        return fallback
    return dimensions if dimensions and min(dimensions) > 0 else fallback


def image(root, src, alt, fallback=POSTER_SIZE, *, css="", attrs="", eager=False):
    width, height = image_dimensions(root, src, fallback)
    class_attr = f' class="{css}"' if css else ""
    loading = "" if eager else ' loading="lazy"'
    return (
        f'<img{class_attr} src="{escape(src)}" alt="{escape(alt)}" '
        f'width="{width}" height="{height}"{loading} decoding="async"{attrs}>'
    )


def heading_lines(data, default="", stem="heading"):
    for prefix in dict.fromkeys((stem, "heading", "title")):
        first = data.get(f"{prefix}_line1")
        if first:
            return [part for part in (first, data.get(f"{prefix}_line2")) if part]
    return str(data.get(stem) or data.get("heading") or data.get("title") or default).splitlines()


def heading(tag, lines, attrs=""):
    return f"<{tag}{attrs}>{escape(' '.join(lines))}</{tag}>"


def anchor(link, css="", *, attrs="", arrow=""):
    url = link_url(link)
    if not url:
        return ""
    class_attr = f' class="{css}"' if css else ""
    repo = link.get("repo")
    stars = ""
    if repo:
        attrs += f' data-github-repo="{escape(repo)}"'
        stars = '<span class="star-wrap" hidden> · <span class="star-count"></span></span>'
    label = escape(link["label"])
    cue = f' <span aria-hidden="true">{arrow}</span>' if arrow and not label.endswith(arrow) else ""
    return f'<a{class_attr} href="{escape(url)}"{attrs}>{label}{cue}{stars}</a>'


def render_header(root, nav, cta, join):
    mark = image(root, BRAND + "fantasy-logo-color.svg", "", (512, 512), eager=True)
    nav_links = "\n      ".join(anchor(link) for link in nav)
    mobile_links = nav_links + "\n      " + anchor(cta, "menu-github")
    return f"""<header class="site-header">
  <div class="wrap header-row">
    <a class="site-brand" href="#top" aria-label="{escape(TEAM)}">{mark}<span>Fantasy AIGC <span>Team</span></span></a>
    <nav class="primary-nav" aria-label="Main navigation">
      {nav_links}
    </nav>
    <div class="header-actions">
      <a class="header-github" href="{escape(link_url(cta))}" aria-label="{escape(cta['label'])}">
        <img src="{BRAND}github.svg" width="21" height="21" alt=""><span>{escape(cta['label'])}</span>
      </a>
      {anchor(join, 'button join-link', arrow='↓')}
      <button type="button" class="nav-toggle" data-nav-toggle aria-expanded="false" aria-controls="mobile-nav" aria-label="Menu">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
      </button>
    </div>
  </div>
  <nav class="wrap nav-drawer" id="mobile-nav" data-nav-drawer aria-label="Mobile navigation" hidden>{mobile_links}</nav>
  <noscript><nav class="wrap static-nav" aria-label="Mobile navigation">{mobile_links}</nav></noscript>
</header>"""


PLAY_ICON = '<svg viewBox="0 0 20 20" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M5 3.6a1 1 0 0 1 1.5-.86l11 6.4a1 1 0 0 1 0 1.72l-11 6.4A1 1 0 0 1 5 16.4Z"/></svg>'


def render_hero(root, hero, organization):
    artwork = image(root, hero['artwork'], "", eager=True, attrs=' fetchpriority="high"')
    return f"""<section id="top" class="hero" aria-labelledby="hero-title">
  <div class="hero-art">{artwork}</div>
  <div class="wrap hero-intro">
    <p class="affiliation">{escape(organization)}</p>
    <h1 id="hero-title">{escape(hero['heading'])}</h1>
    <p class="hero-description">{escape(hero['intro'])}</p>
    <div class="hero-actions">
      {anchor(hero['cta'], 'button primary', arrow='↓')}
      <a class="button" href="#flagships" data-watch-demos>{PLAY_ICON}{escape(hero['watch'])}</a>
    </div>
  </div>
</section>"""


def render_vision(root, vision, projects):
    pillars = []
    for pillar in vision["pillars"]:
        axis = pillar["filter"]
        names = [project["title"] for project in projects if project["axis"] == axis]
        titles = "   /   ".join(escape(name) for name in names)
        artwork = image(root, pillar["image"], "")
        pillars.append(f"""<li>
        <a class="pillar-row" href="#research" data-axis-jump="{escape(axis)}">
          {artwork}
          <h3>{escape(pillar["name"])}</h3>
          <p>{escape(pillar["summary"])}</p>
          <span class="pillar-count">{len(names)} projects <span aria-hidden="true">↓</span></span>
          <span class="pillar-titles" aria-hidden="true"><span>{titles}</span><span>{titles}</span></span>
        </a>
      </li>""")
    rows = "\n      ".join(pillars)
    statement = " ".join(f"<span>{escape(word)}</span>" for word in vision["statement"].split())
    return f"""<section id="vision" class="chapter wrap" aria-labelledby="vision-title">
  <div class="vision-intro">
    <h2 id="vision-title">{escape(vision['heading'])}</h2>
    <p class="vision-statement">{statement}</p>
  </div>
  <ul class="vision-pillars">
    {rows}
  </ul>
</section>"""


def render_flagships(root, flagships, projects):
    by_id = {project["id"]: project for project in projects}
    entries = []
    for item in flagships["items"]:
        project = by_id[item["project_id"]]
        title = escape(project["title"])
        if project["media_type"] != "hls" or not project["video_url"].endswith(".m3u8"):
            raise ValueError(f"Selected project {title} needs a full HLS film")
        thumbnail = image(root, item.get("thumbnail", project["poster"]), "")
        duration = escape(item["duration"])
        scenes = escape(json.dumps(item["scenes"]))
        project_url = escape(canonical_url(project))
        entries.append(f"""<article class="selected-project">
        <a class="project-visual" href="{project_url}" aria-label="Watch {title} film, {duration}" aria-haspopup="dialog"
           data-demo="{escape(project['id'])}" data-description="{escape(item['summary'])}" data-scenes="{scenes}">
          {thumbnail}
          <span class="release-status">{escape(item.get('status', project['venue']))}</span>
          <span class="play-icon">{PLAY_ICON} {duration}</span>
        </a>
        <h3><a href="{project_url}">{title}<span aria-hidden="true">↗</span></a></h3>
        <p class="meta">{escape(item['caption'])}</p>
      </article>""")
    wall = "\n      ".join(entries)
    return f"""<section id="flagships" class="gallery wrap" aria-labelledby="flagships-title">
  <div class="section-head">
    <h2 id="flagships-title">{escape(flagships['heading'])}</h2>
    <div class="gallery-controls" hidden>
      <button class="circle previous" aria-label="Previous projects" aria-controls="selected-projects"></button>
      <button class="circle next" aria-label="Next projects" aria-controls="selected-projects"></button>
    </div>
  </div>
  <div class="selected-projects" id="selected-projects">
      {wall}
  </div>
  <dialog class="demo-viewer" aria-labelledby="demo-title">
    <div class="viewer-heading">
      <div class="film-info" aria-live="polite">
        <h3 id="demo-title"></h3>
        <p class="meta film-venue"></p>
      </div>
      <select class="film-quality" aria-label="Video quality" hidden></select>
      <button type="button" class="circle close" aria-label="Close film">×</button>
    </div>
    <video aria-labelledby="demo-title" controls playsinline preload="none"></video>
    <p class="film-status meta" role="status" hidden></p>
    <div class="scene-list" role="group" aria-label="Film chapters"></div>
    <p class="demo-description"></p>
    <div class="viewer-actions">
      <a class="text-link" data-demo-link>Project page ↗</a>
      <div>
        <button class="circle previous" aria-label="Previous film"></button>
        <button class="circle next" aria-label="Next film"></button>
      </div>
    </div>
  </dialog>
</section>"""


def render_stage(root, project):
    still = image(root, project["cover"], project["cover_alt"], css="stage-poster", attrs=" data-stage-poster")
    note = project.get("highlight_note") or ""
    highlight = anchor({"label": note, "href": project.get("highlight_url")}, "text-link") or escape(note)
    note_hidden = "" if note else " hidden"
    watch = escape(canonical_url(project))
    links = "\n        ".join(anchor(link, "button" if link["primary"] else "text-link") for link in project["links"])
    return f"""<div class="research-stage-col">
  <div class="stage-panel" id="research-stage" data-stage tabindex="-1" role="region" aria-labelledby="stage-title">
    <div class="stage-media">
      <video class="stage-video" data-stage-video preload="none" playsinline poster="{escape(project['poster'])}" tabindex="-1" aria-hidden="true" aria-label="{escape(project['title'])} demo" hidden></video>
      {still}
      <div class="stage-embed" data-stage-embed hidden></div>
    </div>
    <div class="stage-body">
      <div class="stage-heading">
        <div>
          <h3 id="stage-title" data-stage-title>{escape(project['title'])}</h3>
          <span class="meta stage-venue" data-stage-venue>{escape(project['venue'])}</span>
        </div>
        <button type="button" class="button primary stage-play" data-stage-play hidden>
          <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 2v12l10-6z"/></svg>
          <span>Play demo</span>
        </button>
        <a class="button stage-play" data-stage-watch href="{watch}">Watch on project site <span aria-hidden="true">↗</span></a>
      </div>
      <p class="meta" data-preview-notice role="status" hidden>Playing a silent copy with English subtitles. <a class="text-link" href="{watch}">Watch with audio on the project site ↗</a></p>
      <p class="stage-intro" data-stage-intro>{escape(project['intro'])}</p>
      <p class="stage-error" data-stage-error role="status" hidden>The demo could not play here. <a class="text-link" href="{watch}">Open the project site</a></p>
      <div class="stage-links" data-stage-links>
        {links}
      </div>
      <p class="meta stage-highlight" data-stage-highlight{note_hidden}>{highlight}</p>
    </div>
  </div>
</div>"""


def render_research(root, research, projects, counts):
    tabs = "\n".join(
        f'<button type="button" data-filter-btn="{escape(item["id"])}" aria-pressed="{str(item["id"] == "all").lower()}" aria-controls="family-index project-picker">{escape(item["label"])} ({counts[item["id"]]})</button>'
        for item in research["filters"]
    )
    index_items = []
    archive_items = []
    for position, project in enumerate(projects):
        selected = position == 0
        index_items.append(f"""<li class="project-option" role="option" data-project-item data-project-id="{escape(project['id'])}" data-axis="{escape(project['axis'])}" aria-selected="{str(selected).lower()}" tabindex="{0 if selected else -1}">
          <span class="project-name">{escape(project['title'])}</span><span class="meta">{escape(project['venue'])}</span>
        </li>""")
        archive_link = anchor({"label": project["title"], "href": canonical_url(project)})
        archive_items.append(f"<li>{archive_link or escape(project['title'])}</li>")
    index_markup = "\n        ".join(index_items)
    archive_markup = "\n          ".join(archive_items)
    return f"""<section id="research" class="chapter" aria-labelledby="research-title">
  <div class="wrap">
    <div class="research-workbench">
      <div class="research-head">
        {heading('h2', heading_lines(research), ' id="research-title"')}
        <div class="filter-tabs" role="group" aria-label="Filter projects by research axis">{tabs}</div>
        <p class="sr-only" aria-live="polite" data-filter-status>{len(projects)} projects</p>
      </div>
      <div class="research-list-wrap">
        <select class="project-picker" id="project-picker" aria-label="Choose a research project"></select>
        <ul class="project-index" id="family-index" role="listbox" aria-label="Research projects">
        {index_markup}
        </ul>
        <noscript><ul class="archive-list" aria-label="Project links">
          {archive_markup}
        </ul></noscript>
      </div>
      {render_stage(root, projects[0])}
    </div>
  </div>
</section>"""


def date_markup(value):
    months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()
    match = re.fullmatch(r"([A-Z][a-z]{2}) (\d{4})", value)
    stamp = value if re.fullmatch(r"\d{4}(?:-\d{2}(?:-\d{2})?)?", value) else ""
    if match and match[1] in months:
        stamp = f"{match[2]}-{months.index(match[1]) + 1:02d}"
    if stamp:
        return f'<time class="meta" datetime="{stamp}">{escape(value)}</time>'
    return f'<span class="meta">{escape(value)}</span>'


def render_milestones(root, milestones):
    rows = []
    for item in milestones["items"]:
        description = item.get("detail") or ""
        detail = f'<p class="milestone-detail">{escape(description)}</p>' if description else ""
        url = link_url(item)
        link = anchor({"label": item["title"], "href": url}, "milestone-link text-link", arrow="→" if url.startswith("#") else "↗")
        rows.append(f"""<li class="milestone-row">
        {date_markup(item['date'])}
        <div>{link}{detail}</div>
      </li>""")
    recent, archive = ("\n      ".join(group) for group in (rows[:6], rows[6:]))
    return f"""<section id="milestones" class="chapter milestones" aria-labelledby="milestones-title">
  <div class="wrap grid-12 milestones-grid">
    {heading('h2', heading_lines(milestones), ' id="milestones-title"')}
    <div class="milestones-table">
      <ol class="milestones-list" aria-label="Recent updates">
        {recent}
      </ol>
      <details class="milestones-archive">
        <summary>Earlier updates</summary>
        <ol class="milestones-list" aria-label="Earlier updates">
        {archive}
        </ol>
      </details>
    </div>
  </div>
</section>"""


def render_closing(cta):
    links = "\n".join(
        anchor(link, "text-link", arrow="↗" if link.get("external") else "")
        for link in cta.get("secondary_links", []) if link_url(link)
    )
    actions = f'\n      <div class="closing-links">{links}</div>' if links else ""
    return f"""<section id="join-us" class="chapter closing" aria-labelledby="closing-title">
  <div class="wrap closing-content">
    <div class="closing-copy">
      {heading('h2', heading_lines(cta), ' id="closing-title"')}
      <p>{escape(cta['body'])}</p>
      {anchor(cta['button'], 'button primary')}{actions}
    </div>
  </div>
</section>"""


def render_footer(root, footer):
    visitor_map = footer["visitor_map"]
    lockup = image(root, BRAND + "fantasy-lockup-dark.svg", TEAM, css="footer-lockup")
    portals = "\n".join(
        f"<li>{anchor(link)}</li>" for link in footer["portals"] if link_url(link)
    )
    columns = []
    for column in footer["columns"]:
        links = "\n".join(f"<li>{anchor(link)}</li>" for link in column["links"] if link_url(link))
        columns.append(f'<div><p>{escape(column["title"])}</p><ul>{links}</ul></div>')
    columns_markup = "\n".join(columns)
    back = footer.get("back_to_top") or "Back to top"
    if isinstance(back, str):
        back = {"label": back, "href": "#top"}
    return f"""<footer class="site-footer">
  <div class="wrap">
    <div class="footer-main">
      <div class="footer-platforms">
        <p>Open source</p>
        <ul class="footer-portals">{portals}</ul>
      </div>
      <nav class="footer-columns" aria-label="Footer navigation">{columns_markup}</nav>
    </div>
    {lockup}
    <div class="footer-bottom meta">
      <p>{escape(footer['legal'])}<a class="visitor-map" href="{escape(visitor_map['url'])}"
          data-counter="{escape(visitor_map['counter'])}" title="Visitor Map" aria-label="Visitor Map" target="_blank" rel="noreferrer">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.5" ry="10"/><path d="M2 12h20"/>
          </svg>
        </a>
      </p>
      {anchor(back, 'text-link', arrow='↑')}
    </div>
  </div>
</footer>"""


def render_home(root, static, projects):
    site = static["site"]
    title = escape(site.get("title") or TEAM)
    description = escape(site["description"])
    url = site.get("url") or site.get("canonical_url") or SITE_URL
    share_image = escape(urljoin(url, site.get("og_image") or static["hero"]["artwork"]))
    counts = Counter(project["axis"] for project in projects)
    counts["all"] = len(projects)
    sections = "\n".join((
        render_hero(root, static["hero"], site["organization"]),
        render_flagships(root, static["flagships"], projects),
        render_vision(root, static["vision"], projects),
        render_research(root, static["research"], projects, counts),
        render_milestones(root, static["milestones"]),
        render_closing(static["cta"]),
    ))
    data = json.dumps(projects, ensure_ascii=False).replace("</", r"<\/")
    return f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#090910">
  <title>{title}</title>
  <meta name="description" content="{description}">
  <link rel="canonical" href="{escape(url)}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="{title}">
  <meta property="og:description" content="{description}">
  <meta property="og:url" content="{escape(url)}">
  <meta property="og:image" content="{share_image}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="{title}">
  <meta name="twitter:description" content="{description}">
  <meta name="twitter:image" content="{share_image}">
  <link rel="icon" href="{BRAND}favicon.svg" type="image/svg+xml">
  <link rel="icon" href="{BRAND}favicon-32.png" sizes="32x32" type="image/png">
  <link rel="apple-touch-icon" href="{BRAND}apple-touch-icon-180.png" sizes="180x180">
  <link rel="preload" href="assets/fonts/manrope.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="assets/fonts/cabinet-grotesk.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="style.css?v=20261214-2">
  <script>document.documentElement.classList.add('js')</script>
  <script src="assets/vendor/gsap.min.js" defer></script>
  <script src="assets/vendor/ScrollTrigger.min.js" defer></script>
  <script src="script.js?v=20261214-2" defer></script>
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>
{render_header(root, static['nav'], static['nav_cta'], static['hero']['join'])}
<main id="main" tabindex="-1">
{sections}
</main>
{render_footer(root, static['footer'])}
<script id="family-projects-data" type="application/json">{data}</script>
</body>
</html>
"""


REDIRECT = """<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="refresh" content="0; url=./">
  <link rel="canonical" href="./">
  <link rel="stylesheet" href="style.css?v=20261214-2">
  <title>Fantasy AIGC Team</title>
</head>
<body class="redirect-page">
  <main class="wrap"><a class="button" href="./">Fantasy AIGC Team homepage</a></main>
</body>
</html>
"""


def markdown_text(value):
    return re.sub(r"([\\\x60*_{}\[\]<>!])", r"\\\1", value)


def markdown_link(label, url):
    label = markdown_text(label)
    return f"[{label}](<{quote(url, safe=':/?&=%#@+;,$~[]!()*-')}>)" if url else label


def render_readme(static, projects):
    site = static["site"]
    website = site.get("url") or site.get("canonical_url") or SITE_URL
    vision = static["vision"]
    cta = static["cta"]
    lines = [
        f"# {markdown_text(site.get('title') or TEAM)}", "",
        markdown_text(site["description"]), "",
        markdown_link("Team website", website), "",
        "## Join Us", "", markdown_text(cta["body"]), "",
    ]
    contacts = [
        markdown_link(link["label"], url)
        for link in cta.get("secondary_links", []) if (url := link_url(link))
    ]
    if contacts:
        lines.extend((" · ".join(contacts), ""))
    lines.extend([
        "## Research vision", "", markdown_text(vision["statement"]), "",
    ])
    for pillar in vision["pillars"]:
        works = pillar.get("works") or ""
        if isinstance(works, list):
            works = ", ".join(works)
        row = f"- **{markdown_text(pillar['name'])}** · {markdown_text(pillar['summary'])}"
        lines.append(f"{row} ({markdown_text(works)})" if works else row)
    lines.extend(("", "## Research milestones", ""))
    for item in static["milestones"]["items"]:
        url = link_url(item)
        lines.append(f"- **{markdown_text(item['date'])}** · {markdown_link(item['title'], urljoin(website, url) if url.startswith('#') else url)}")
        if item.get("detail"):
            lines.append(f"  {markdown_text(item['detail'])}")
    lines.extend(("", "## Fantasy AIGC Family", ""))
    for project in projects:
        lines.extend((
            f"### {markdown_text(project['title'])}", "",
            f"**{markdown_text(project['venue'])}** · {markdown_text(project['axis_label'])}", "",
        ))
        lines.extend((markdown_text(project["intro"]), ""))
        if project["links"]:
            lines.extend((" · ".join(markdown_link(link["label"], link["url"]) for link in project["links"]), ""))
        if project.get("highlight_note"):
            lines.extend((markdown_link(project["highlight_note"], project.get("highlight_url")), ""))
    return "\n".join(lines)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=ROOT, help="Directory containing profile data and assets")
    root = parser.parse_args().root.resolve()
    profile = root / "profile"
    static = json.loads((profile / "static.json").read_text(encoding="utf-8"))
    projects = json.loads((profile / "content.json").read_text(encoding="utf-8"))
    for project in projects:
        project["links"] = valid_links(project["links"])
        project.setdefault("cover", project["poster"])
        project.setdefault("cover_alt", project["poster_alt"])
        project["cover_size"] = image_dimensions(root, project["cover"], POSTER_SIZE)
    outputs = (
        (root / "index.html", render_home(root, static, projects)),
        (root / "index.zh.html", REDIRECT),
        (profile / "README.md", render_readme(static, projects)),
    )
    for path, content in outputs:
        path.write_text(content, encoding="utf-8")


if __name__ == "__main__":
    main()
