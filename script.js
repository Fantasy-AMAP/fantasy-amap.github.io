(() => {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = window.matchMedia('(width > 768px)');

  function scrollToElement(element) {
    element.scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  }

  function setupReveals() {
    if (!('IntersectionObserver' in window) || !Element.prototype.animate) return;
    const siblings = new Map();
    const delays = new Map();
    const elements = document.querySelectorAll('[data-reveal]');
    const playing = new Map();

    function animate(element) {
      const delay = delays.get(element);
      const animation = element.animate([
        { opacity: 0.72, transform: 'translateY(18px)' },
        { opacity: 1, transform: 'none' },
      ], { duration: 620, delay, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'backwards' });
      animation.onfinish = () => playing.delete(element);
      playing.set(element, animation);
    }

    const observer = new IntersectionObserver(entries => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        if (!reducedMotion.matches && !target.matches(':focus-within')) animate(target);
      }
    }, { threshold: 0.04 });

    for (const element of elements) {
      const index = siblings.get(element.parentElement) || 0;
      delays.set(element, Math.min(index * 70, 210));
      siblings.set(element.parentElement, index + 1);
      observer.observe(element);
    }

    reducedMotion.addEventListener('change', () => {
      if (!reducedMotion.matches) return;
      for (const animation of playing.values()) animation.cancel();
      playing.clear();
    });
  }

  function setupNavigation() {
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

  function createVideoPlayer(video) {
    let active = null;
    let stream;

    function stop() {
      if (!active) return;
      active = null;
      video.onerror = null;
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
        if (!useStream || video.canPlayType('application/vnd.apple.mpegurl')) {
          video.src = url;
          play();
          return;
        }

        // Load the HLS client only after a demo is requested.
        import('./assets/vendor/hls.min.js').then(() => {
          if (active !== attempt) return;
          const { Hls } = window;
          if (!Hls.isSupported()) return fail();
          stream = new Hls({ maxBufferLength: 20 });
          stream.on(Hls.Events.ERROR, (_, data) => {
            if (data.fatal) fail();
          });
          stream.once(Hls.Events.MANIFEST_PARSED, play);
          stream.loadSource(url);
          stream.attachMedia(video);
        }).catch(fail);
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

  function setupHeroMotion() {
    const { gsap, ScrollTrigger } = window;
    if (!gsap || !ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    const motion = gsap.matchMedia();
    motion.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('.hero-intro h1', {
        clipPath: 'inset(0 0 15% 0)', y: 12, duration: .55, ease: 'power3.out',
      });
      gsap.from('.feature-media', { scale: .96, opacity: .8, duration: .65, ease: 'power3.out' });
    });
    motion.add('(min-width: 981px) and (min-height: 680px) and (prefers-reduced-motion: no-preference)', () => {
      gsap.to('.feature-media video', {
        opacity: .2, scale: .96, ease: 'none',
        scrollTrigger: { trigger: '.feature-media', start: 'top top', end: 'bottom top', scrub: true },
      });
    });
  }

  function setupFeature() {
    const video = document.querySelector('[data-feature-video]');
    const play = document.querySelector('[data-feature-play]');
    if (!video || !play) return;
    const controls = document.querySelector('[data-feature-controls]');
    const scenes = [...controls.querySelectorAll('[data-scene]')];
    const error = document.querySelector('[data-feature-error]');
    const watch = document.querySelector('[data-feature-watch]');

    let inView = false;
    let userPaused = false;

    function fail() {
      if (controls.contains(document.activeElement)) watch.focus({ preventScroll: true });
      controls.hidden = true;
      if (error) error.hidden = false;
    }

    function start() {
      video.play().catch(reason => {
        if (reason.name === 'NotSupportedError') fail();
      });
    }

    function updatePlayback() {
      if (!inView || document.hidden || reducedMotion.matches) video.pause();
      else if (!userPaused && !navigator.connection?.saveData) start();
    }

    function updateScene() {
      const current = scenes.findLast(button => video.currentTime >= Number(button.dataset.scene));
      for (const button of scenes) {
        const selected = String(button === current);
        if (button.getAttribute('aria-current') !== selected) button.setAttribute('aria-current', selected);
      }
    }

    function updateToggle() {
      play.classList.toggle('is-playing', !video.paused);
      play.setAttribute('aria-label', video.paused ? 'Play preview' : 'Pause preview');
    }

    controls.hidden = false;
    updateScene();
    for (const button of scenes) {
      button.addEventListener('click', () => {
        if (video.readyState === 0) video.preload = 'auto';
        video.currentTime = Number(button.dataset.scene);
        if (!userPaused && !reducedMotion.matches) start();
      });
    }
    video.addEventListener('timeupdate', updateScene);
    play.addEventListener('click', () => {
      userPaused = !video.paused;
      if (userPaused) video.pause();
      else start();
    });
    video.addEventListener('play', updateToggle);
    video.addEventListener('pause', updateToggle);
    video.addEventListener('error', fail);
    reducedMotion.addEventListener('change', updatePlayback);
    document.addEventListener('visibilitychange', updatePlayback);

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting && entry.intersectionRatio >= 0.2;
        updatePlayback();
      }, { threshold: 0.2 });
      observer.observe(video);
    }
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

    play.addEventListener('click', startPlayback);
    return select;
  }

  function setupResearch(hydrateStars) {
    const source = document.getElementById('family-projects-data');
    const research = document.getElementById('research');
    const stage = research?.querySelector('[data-stage]');
    if (!source || !stage) return;
    const projects = new Map(JSON.parse(source.textContent).map(project => [project.id, project]));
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
  setupNavigation();
  setupFeature();
  setupResearch(hydrateStars);
  hydrateStars(document);
  setupReveals();
  setupHeroMotion();
})();
