(() => {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = window.matchMedia('(width > 980px)');

  function scrollToElement(element) {
    element.scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  }

  function setupNavigation() {
    const header = document.querySelector('.site-header');
    function updateHeader() {
      header.classList.toggle('scrolled', window.scrollY > 30);
    }
    updateHeader();
    window.addEventListener('scroll', updateHeader, { passive: true });
    const toggle = document.querySelector('[data-nav-toggle]');
    const drawer = document.querySelector('[data-nav-drawer]');
    if (!toggle || !drawer) return;

    function setOpen(open) {
      drawer.hidden = !open;
      drawer.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
    }

    toggle.addEventListener('click', () => setOpen(drawer.hidden));
    drawer.addEventListener('click', event => {
      if (event.target.closest('a')) setOpen(false);
    });
    document.addEventListener('click', event => {
      if (!drawer.hidden && !drawer.contains(event.target) && !toggle.contains(event.target)) setOpen(false);
    });
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || drawer.hidden) return;
      setOpen(false);
      toggle.focus();
    });
    desktop.addEventListener('change', () => {
      if (desktop.matches) setOpen(false);
    });
  }

  function createStarHydrator() {
    const cache = new Map();
    const pending = new Map();
    const ttl = 30 * 60 * 1000;
    const abbreviated = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
    const exact = new Intl.NumberFormat('en-US');

    async function requestStars(repo) {
      try {
        const path = repo.split('/').map(encodeURIComponent).join('/');
        const response = await fetch('https://api.github.com/repos/' + path);
        if (!response.ok) return null;
        const { stargazers_count: count } = await response.json();
        return Number.isSafeInteger(count) && count >= 0 ? count : null;
      } catch {
        return null;
      }
    }

    async function getStars(repo) {
      const key = repo.toLowerCase();
      const storageKey = 'fantasy:github-stars:' + key;
      const cached = cache.get(key);
      if (cached?.expires > Date.now()) return cached.count;

      try {
        const stored = JSON.parse(sessionStorage.getItem(storageKey));
        if (stored?.expires > Date.now() && Number.isSafeInteger(stored.count) && stored.count >= 0) {
          cache.set(key, stored);
          return stored.count;
        }
      } catch {
        // The in-memory cache also works when session storage is unavailable.
      }

      if (!pending.has(key)) {
        const request = requestStars(repo).then(count => {
          const value = { count, expires: Date.now() + ttl };
          cache.set(key, value);
          if (count !== null) {
            try {
              sessionStorage.setItem(storageKey, JSON.stringify(value));
            } catch {
              // The result is already cached for this page.
            }
          }
          return count;
        });
        pending.set(key, request.finally(() => pending.delete(key)));
      }
      return pending.get(key);
    }

    async function hydrate(link) {
      const repo = link.dataset.githubRepo;
      const wrap = link.querySelector('.star-wrap');
      const countLabel = wrap?.querySelector('.star-count');
      if (!countLabel || !repo || !/^[\w.-]+\/[\w.-]+$/.test(repo)) return;
      const count = await getStars(repo);
      if (!link.isConnected) return;
      observer?.unobserve(link);
      wrap.hidden = count === null;
      if (count === null) return;
      const label = count >= 1000 ? abbreviated.format(count).toLowerCase() : String(count);
      countLabel.textContent = label + (count === 1 ? ' star' : ' stars');
      countLabel.title = count >= 1000 ? exact.format(count) + ' stars' : '';
    }

    const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        hydrate(entry.target);
      }
    }) : null;

    function observeStars(root, observe = true) {
      for (const link of root.querySelectorAll('[data-github-repo]')) {
        observer?.unobserve(link);
        if (!observe) continue;
        if (observer) observer.observe(link);
        else hydrate(link);
      }
    }

    window.addEventListener('pageshow', event => {
      if (event.persisted) observeStars(document);
    });

    return observeStars;
  }

  function youtubeId(value) {
    const url = new URL(value, document.baseURI);
    const hostname = url.hostname.replace(/^www\./, '');
    const [, first, second] = url.pathname.split('/');
    let id = '';
    if (hostname === 'youtu.be') id = first;
    if (hostname === 'youtube.com' || hostname === 'youtube-nocookie.com' || hostname === 'm.youtube.com') {
      id = first === 'embed' ? second : url.searchParams.get('v');
    }
    return /^[\w-]{11}$/.test(id || '') ? id : null;
  }

  function createVideoPlayer(video, quality) {
    let active = null;
    let stream;

    quality?.addEventListener('change', () => {
      if (stream) stream.currentLevel = Number(quality.value);
    });

    function stop() {
      if (!active) return;
      active = null;
      video.onerror = null;
      if (quality) quality.hidden = true;
      stream?.destroy();
      stream = null;
      video.pause();
      video.removeAttribute('src');
      video.load();
    }

    function start(project, onFallback, onFailure) {
      function load(url, useStream) {
        stop();
        const attempt = Symbol();
        active = attempt;

        function fail() {
          if (active !== attempt) return;
          stop();
          if (useStream && project.video_fallback) {
            onFallback();
            load(project.video_fallback, false);
          } else {
            onFailure();
          }
        }

        function play() {
          if (active !== attempt) return;
          video.play().catch(error => {
            if (error.name !== 'NotAllowedError' && error.name !== 'AbortError') fail();
          });
        }

        video.onerror = fail;
        function playDirect() {
          video.src = url;
          play();
        }
        if (!useStream) return playDirect();

        function tryNative() {
          if (active !== attempt) return;
          if (video.canPlayType('application/vnd.apple.mpegurl')) playDirect();
          else fail();
        }

        // Load the HLS client only after a demo is requested.
        import('./assets/vendor/hls.min.js').then(() => {
          if (active !== attempt) return;
          const { Hls } = window;
          if (!Hls?.isSupported()) return tryNative();
          stream = new Hls({ maxBufferLength: 18, maxMaxBufferLength: 24, backBufferLength: 12 });
          stream.on(Hls.Events.ERROR, (_, data) => {
            if (data.fatal) fail();
          });
          stream.once(Hls.Events.MANIFEST_PARSED, (_, { levels }) => {
            if (active !== attempt) return;
            if (quality && levels.length > 1) {
              quality.replaceChildren(new Option('Auto', '-1'),
                ...levels.map((level, i) => new Option(level.height + 'p', i)));
              quality.hidden = false;
            }
            play();
          });
          stream.loadSource(url);
          stream.attachMedia(video);
        }, tryNative).catch(fail);
      }
      load(project.video_url, project.media_type === 'hls');
    }

    return { start, stop };
  }

  function showVideo(video) {
    video.hidden = false;
    video.controls = true;
    video.tabIndex = 0;
    video.removeAttribute('aria-hidden');
  }

  function hideVideo(video) {
    video.hidden = true;
    video.controls = false;
    video.tabIndex = -1;
    video.setAttribute('aria-hidden', 'true');
  }

  function setupMotion() {
    const { gsap, ScrollTrigger } = window;
    if (!gsap || !ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    const motion = gsap.matchMedia();
    motion.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('.hero-intro', { opacity: 0, y: 12, duration: .65, ease: 'power3.out' });
      gsap.from('.vision-statement span', {
        opacity: .1, stagger: .08, ease: 'none',
        scrollTrigger: { trigger: '.vision-statement', start: 'top 98%', end: 'bottom 76%', scrub: true },
      });
      gsap.to('.hero-art', {
        opacity: .2, scale: 1.06, ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
      });
    });
  }

  function setupGallery(projects) {
    const strip = document.querySelector('.selected-projects');
    const demos = [...strip.querySelectorAll('[data-demo]')];
    const controls = document.querySelector('.gallery-controls');
    const previous = controls.querySelector('.previous');
    const next = controls.querySelector('.next');
    const viewer = document.querySelector('.demo-viewer');
    const video = viewer.querySelector('video');
    const player = createVideoPlayer(video, viewer.querySelector('.film-quality'));
    const status = viewer.querySelector('.film-status');
    const scenes = viewer.querySelector('.scene-list');
    const description = viewer.querySelector('.demo-description');
    let index = 0;

    function updateArrows() {
      const end = strip.scrollWidth - strip.clientWidth;
      controls.hidden = end <= 1;
      previous.disabled = strip.scrollLeft < 2;
      next.disabled = strip.scrollLeft >= end - 2;
    }

    function slide(direction) {
      const step = demos[1].offsetLeft - demos[0].offsetLeft;
      strip.scrollBy({ left: direction * step, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
    }
    previous.addEventListener('click', () => slide(-1));
    next.addEventListener('click', () => slide(1));
    strip.addEventListener('scroll', updateArrows, { passive: true });
    new ResizeObserver(updateArrows).observe(strip);
    updateArrows();

    function updateScene() {
      const current = [...scenes.children].findLast(button => video.currentTime >= Number(button.dataset.scene));
      for (const button of scenes.children) button.setAttribute('aria-current', String(button === current));
    }
    video.addEventListener('timeupdate', updateScene);
    video.addEventListener('loadedmetadata', () => {
      for (const button of scenes.children) button.disabled = false;
      updateScene();
    });

    function showDemo(position) {
      index = (position + demos.length) % demos.length;
      const demo = demos[index];
      const project = projects.get(demo.dataset.demo);
      player.stop();
      viewer.querySelector('h3').textContent = project.title;
      viewer.querySelector('.film-venue').textContent = project.venue;
      viewer.querySelector('[data-demo-link]').href = demo.href;
      description.textContent = demo.dataset.description;
      status.hidden = true;
      scenes.replaceChildren();
      for (const scene of JSON.parse(demo.dataset.scenes)) {
        const button = document.createElement('button');
        const time = document.createElement('span');
        time.textContent = Math.floor(scene.start / 60) + ':' + String(scene.start % 60).padStart(2, '0');
        button.textContent = scene.name;
        button.prepend(time);
        button.dataset.scene = scene.start;
        button.disabled = true;
        button.addEventListener('click', () => {
          video.currentTime = scene.start;
          if (video.paused) video.play().catch(() => video.focus());
        });
        scenes.append(button);
      }
      scenes.hidden = false;
      video.poster = demo.querySelector('img').src;
      if (!viewer.open) viewer.showModal();
      player.start(project, () => {
        status.textContent = project.silent_fallback
          ? 'Playing the full film with English subtitles. Audio is available on the project page.'
          : 'Playing the full film in MP4. Adaptive quality is unavailable.';
        status.hidden = false;
      }, () => {
        scenes.hidden = true;
        status.hidden = false;
        status.textContent = 'Unable to load this film. Try the project page below.';
      });
      updateScene();
    }

    function openFrom(link, position) {
      link.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        showDemo(position);
      });
    }
    demos.forEach(openFrom);
    openFrom(document.querySelector('[data-watch-demos]'), 0);
    viewer.querySelector('.previous').addEventListener('click', () => showDemo(index - 1));
    viewer.querySelector('.next').addEventListener('click', () => showDemo(index + 1));
    viewer.querySelector('.close').addEventListener('click', () => viewer.close());
    viewer.addEventListener('click', event => {
      if (event.target !== viewer) return;
      const rect = viewer.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) viewer.close();
    });
    viewer.addEventListener('close', player.stop);
  }

  function createStage(stage, hydrateStars) {
    const media = stage.querySelector('.stage-media');
    const video = stage.querySelector('[data-stage-video]');
    const poster = stage.querySelector('[data-stage-poster]');
    const embed = stage.querySelector('[data-stage-embed]');
    const play = stage.querySelector('[data-stage-play]');
    const notice = stage.querySelector('[data-preview-notice]');
    const watch = stage.querySelector('[data-stage-watch]');
    watch.textContent = 'Watch on YouTube ↗';
    watch.className = 'text-link meta';
    const title = stage.querySelector('[data-stage-title]');
    const venue = stage.querySelector('[data-stage-venue]');
    const highlight = stage.querySelector('[data-stage-highlight]');
    const intro = stage.querySelector('[data-stage-intro]');
    const links = stage.querySelector('[data-stage-links]');
    const error = stage.querySelector('[data-stage-error]');
    const fallback = error.querySelector('a');
    const player = createVideoPlayer(video);
    let project;
    let playback;

    function stopPlayback() {
      playback = null;
      player.stop();
      hideVideo(video);
      embed.replaceChildren();
      embed.hidden = true;
    }

    function restorePoster() {
      hideVideo(video);
      poster.hidden = false;
      play.hidden = !project.video_url;
      notice.hidden = true;
      const projectUrl = project.links.find(link => link.kind === 'project')?.url;
      fallback.href = projectUrl || project.video_url;
      notice.querySelector('a').href = fallback.href;
      watch.hidden = project.media_type !== 'youtube';
      if (!watch.hidden) {
        watch.href = 'https://www.youtube.com/watch?v=' + youtubeId(project.video_url);
      }
      error.hidden = true;
    }

    function renderLinks(projectLinks) {
      hydrateStars(links, false);
      const nodes = projectLinks.map(link => {
        const anchor = document.createElement('a');
        anchor.href = link.url;
        anchor.className = link.primary ? 'button' : 'text-link';
        anchor.textContent = link.label;
        if (link.repo) {
          anchor.dataset.githubRepo = link.repo;
          const wrap = document.createElement('span');
          const count = document.createElement('span');
          wrap.className = 'star-wrap';
          wrap.hidden = true;
          count.className = 'star-count';
          wrap.append(' · ', count);
          anchor.append(wrap);
        }
        return anchor;
      });
      links.replaceChildren(...nodes);
      links.hidden = !nodes.length;
      hydrateStars(links);
    }

    function select(next) {
      if (project?.id === next.id) return;
      const switching = Boolean(project);
      if (switching) stopPlayback();
      project = next;
      if (!switching) {
        restorePoster();
        return;
      }

      poster.src = next.cover;
      poster.alt = next.cover_alt;
      [poster.width, poster.height] = next.cover_size;
      video.poster = next.poster;
      video.setAttribute('aria-label', next.title + ' demo');
      title.textContent = next.title;
      venue.textContent = next.venue;
      highlight.textContent = next.highlight_note || '';
      highlight.hidden = !next.highlight_note;
      if (next.highlight_note && next.highlight_url) {
        const source = document.createElement('a');
        source.textContent = next.highlight_note;
        source.href = next.highlight_url;
        source.className = 'text-link';
        highlight.replaceChildren(source);
      }
      intro.textContent = next.intro;
      renderLinks(next.links);
      restorePoster();
      if (!reducedMotion.matches) {
        media.classList.remove('is-wiping');
        // Restart the wipe when projects are changed in quick succession.
        void media.offsetWidth;
        media.classList.add('is-wiping');
      }
    }

    function startPlayback() {
      if (!project.video_url || playback) return;
      const attempt = Symbol();
      playback = attempt;
      const moveFocus = document.activeElement === play;

      function fail() {
        if (playback !== attempt) return;
        const focusOnPlayer = media.contains(document.activeElement);
        stopPlayback();
        restorePoster();
        error.hidden = false;
        if (focusOnPlayer) fallback.focus({ preventScroll: true });
      }

      error.hidden = true;
      play.hidden = true;
      if (project.media_type === 'youtube') {
        const id = youtubeId(project.video_url);
        if (!id) {
          fail();
          return;
        }
        const frame = document.createElement('iframe');
        frame.className = 'stage-iframe';
        frame.src = 'https://www.youtube.com/embed/' + id + '?autoplay=1&rel=0';
        frame.title = project.title + ' demo';
        frame.allow = 'autoplay; encrypted-media; picture-in-picture';
        frame.allowFullscreen = true;
        frame.addEventListener('error', fail);
        embed.replaceChildren(frame);
        embed.hidden = false;
        poster.hidden = true;
        if (moveFocus) frame.focus({ preventScroll: true });
        return;
      }

      poster.hidden = true;
      showVideo(video);
      if (moveFocus) video.focus({ preventScroll: true });
      player.start(project, () => {
        notice.hidden = !project.silent_fallback;
      }, fail);
    }

    document.querySelector('.demo-viewer video').addEventListener('play', () => {
      if (!playback) return;
      if (project.media_type === 'youtube') {
        stopPlayback();
        restorePoster();
      } else {
        video.pause();
      }
    });
    play.addEventListener('click', startPlayback);
    return select;
  }

  function setupResearch(hydrateStars, projects) {
    const research = document.getElementById('research');
    const stage = research?.querySelector('[data-stage]');
    if (!stage) return;
    const list = research.querySelector('.project-index');
    const items = [...list.querySelectorAll('[data-project-item]')];
    const filters = [...research.querySelectorAll('[data-filter-btn]')];
    const status = research.querySelector('[data-filter-status]');
    const renderStage = createStage(stage, hydrateStars);
    const picker = research.querySelector('#project-picker');
    const column = stage.parentElement;
    const header = document.querySelector('.site-header');
    function updateSticky() {
      const fits = column.offsetHeight + header.offsetHeight + 28 <= window.innerHeight;
      column.classList.toggle('fits-viewport', fits);
    }
    new ResizeObserver(updateSticky).observe(column);
    window.addEventListener('resize', updateSticky);

    let active = items[0];
    let visible = items;

    function select(item) {
      if (!item) return;
      active = item;
      picker.value = item.dataset.projectId;
      for (const row of items) {
        row.setAttribute('aria-selected', String(row === item));
        row.tabIndex = row === item ? 0 : -1;
      }
      renderStage(projects.get(item.dataset.projectId));
    }

    function applyFilter(axis, first = false) {
      for (const button of filters) button.setAttribute('aria-pressed', String(button.dataset.filterBtn === axis));
      visible = items.filter(item => {
        item.hidden = axis !== 'all' && item.dataset.axis !== axis;
        return !item.hidden;
      });
      status.textContent = visible.length + (visible.length === 1 ? ' project' : ' projects');
      picker.replaceChildren(...visible.map(item => {
        const id = item.dataset.projectId;
        return new Option(projects.get(id).title, id);
      }));
      select(first || !visible.includes(active) ? visible[0] : active);
    }

    picker.addEventListener('change', () => select(visible[picker.selectedIndex]));
    for (const button of filters) button.addEventListener('click', () => applyFilter(button.dataset.filterBtn));
    list.addEventListener('click', event => select(event.target.closest('[data-project-item]')));

    list.addEventListener('keydown', event => {
      const position = visible.indexOf(event.target);
      if (position === -1) return;
      let next;
      switch (event.key) {
        case 'ArrowDown': next = visible[Math.min(position + 1, visible.length - 1)]; break;
        case 'ArrowUp': next = visible[Math.max(position - 1, 0)]; break;
        case 'Home': next = visible[0]; break;
        case 'End': next = visible[visible.length - 1]; break;
        case 'Enter':
        case ' ':
          event.preventDefault();
          select(event.target);
          stage.focus();
          return;
        default: return;
      }
      event.preventDefault();
      select(next);
      next.focus();
    });

    for (const trigger of document.querySelectorAll('[data-axis-jump]')) {
      trigger.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const axis = trigger.dataset.axisJump;
        applyFilter(axis, true);
        filters.find(button => button.dataset.filterBtn === axis)?.focus({ preventScroll: true });
        scrollToElement(research);
      });
    }

    applyFilter('all');
  }

  const hydrateStars = createStarHydrator();
  const source = document.getElementById('family-projects-data');
  const projects = new Map(JSON.parse(source.textContent).map(project => [project.id, project]));
  setupNavigation();
  setupGallery(projects);
  setupResearch(hydrateStars, projects);
  hydrateStars(document);
  setupMotion();

  const visitorMap = document.querySelector('.visitor-map');
  if (visitorMap && location.hostname === 'fantasy-amap.github.io') {
    const counter = new Image();
    counter.fetchPriority = 'low';
    counter.src = visitorMap.dataset.counter;
  }
})();
