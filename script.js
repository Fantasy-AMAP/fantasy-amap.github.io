(() => {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = window.matchMedia('(width > 768px)');
  const stackedResearch = window.matchMedia('(width <= 980px)');

  function scrollToElement(element) {
    element.scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  }

  function setupReveals() {
    if (!('IntersectionObserver' in window)) return;
    const siblings = new Map();
    const delays = new Map();
    const elements = document.querySelectorAll('[data-reveal]');
    const gsap = window.gsap;
    const playing = new Map();

    function animate(element) {
      const delay = delays.get(element);
      if (gsap) {
        const tween = gsap.fromTo(element, { opacity: 0.72, y: 18 }, {
          opacity: 1, y: 0, duration: 0.62, delay: delay / 1000, ease: 'power3.out',
          clearProps: 'opacity,transform',
          onComplete: () => playing.delete(element),
        });
        playing.set(element, () => tween.revert());
      } else if (element.animate) {
        const animation = element.animate([
          { opacity: 0.72, transform: 'translateY(18px)' },
          { opacity: 1, transform: 'none' },
        ], { duration: 620, delay, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'backwards' });
        animation.onfinish = () => playing.delete(element);
        playing.set(element, () => animation.cancel());
      }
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
      for (const cancel of playing.values()) cancel();
      playing.clear();
    });
  }

  function setupMediaMotion() {
    const { gsap, ScrollTrigger } = window;
    if (!gsap || !ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
      for (const image of document.querySelectorAll('[data-media-motion]')) {
        gsap.fromTo(image, { scale: 0.97, opacity: 0.9 }, {
          scale: 1, opacity: 1, ease: 'none',
          scrollTrigger: { trigger: image.parentElement, start: 'top bottom', end: 'top 62%', scrub: true },
        });
      }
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
    const pending = new Map();
    const numberFormat = new Intl.NumberFormat('en-US');

    async function requestStars(repo) {
      try {
        const path = repo.split('/').map(encodeURIComponent).join('/');
        const response = await fetch('https://api.github.com/repos/' + path, { cache: 'no-cache' });
        if (!response.ok) return null;
        const { stargazers_count: count } = await response.json();
        return Number.isSafeInteger(count) && count >= 0 ? count : null;
      } catch {
        return null;
      }
    }

    async function hydrate(link) {
      const repo = link.dataset.githubRepo;
      const wrap = link.querySelector('.star-wrap');
      const countLabel = wrap?.querySelector('.star-count');
      if (!countLabel || !repo || !/^[\w.-]+\/[\w.-]+$/.test(repo)) return;
      const key = repo.toLowerCase();
      if (!pending.has(key)) {
        pending.set(key, requestStars(repo).finally(() => pending.delete(key)));
      }
      const count = await pending.get(key);
      if (!link.isConnected) return;
      wrap.hidden = count === null;
      if (count === null) return;
      countLabel.textContent = numberFormat.format(count) + (count === 1 ? ' star' : ' stars');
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

  function canFetchHls(url) {
    // The ABot-World stream host grants cross-origin fetch access to the project site.
    return new URL(url, document.baseURI).origin === location.origin && Boolean(window.Hls?.isSupported());
  }

  function createVideoPlayer(video) {
    let active = null;
    let stream = null;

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

    function start(url, isHls, fallback, onFailure) {
      stop();
      const attempt = Symbol();
      active = attempt;

      function fail() {
        if (active !== attempt) return;
        stop();
        if (fallback) start(fallback, false, '', onFailure);
        else onFailure();
      }

      function play() {
        if (active === attempt) video.play().catch(error => {
          if (error.name !== 'NotAllowedError') fail();
        });
      }

      video.onerror = fail;
      const nativeHls = video.canPlayType('application/vnd.apple.mpegurl');
      if (!isHls || nativeHls) {
        video.src = url;
        play();
        return;
      }

      if (!canFetchHls(url)) {
        fail();
        return;
      }

      const Hls = window.Hls;
      const connection = navigator.connection;
      stream = new Hls({
        capLevelToPlayerSize: true,
        abrEwmaDefaultEstimate: 7_000_000,
        maxBufferLength: 12,
        startLevel: connection?.saveData ? 0 : -1,
      });
      stream.on(Hls.Events.ERROR, (_, { fatal }) => {
        if (fatal) fail();
      });
      stream.once(Hls.Events.MEDIA_ATTACHED, () => {
        if (active !== attempt) return;
        stream.loadSource(url);
        play();
      });
      stream.attachMedia(video);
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

  function canPlayInline(video, url, isHls, fallback) {
    if (!url) return false;
    if (!isHls || fallback || video.canPlayType('application/vnd.apple.mpegurl')) return true;
    return canFetchHls(url);
  }

  function setupFeature() {
    const media = document.querySelector('[data-feature-media]');
    if (!media) return;
    const feature = media.parentElement;
    const video = media.querySelector('[data-feature-video]');
    const poster = media.querySelector('[data-feature-poster]');
    const play = feature.querySelector('[data-feature-play]');
    const watch = feature.querySelector('[data-feature-watch]');
    const error = feature.querySelector('[data-feature-error]');
    const fallback = error.querySelector('a');
    const { videoUrl, videoFallback } = media.dataset;
    if (!videoUrl) return;
    const isHls = new URL(videoUrl, document.baseURI).pathname.endsWith('.m3u8');
    if (!canPlayInline(video, videoUrl, isHls, videoFallback)) return;
    const player = createVideoPlayer(video);

    play.hidden = false;
    if (watch) watch.hidden = true;
    play.addEventListener('click', () => {
      const moveFocus = document.activeElement === play;
      error.hidden = true;
      play.hidden = true;
      poster.hidden = true;
      showVideo(video);
      if (moveFocus) video.focus({ preventScroll: true });

      player.start(videoUrl, true, videoFallback, () => {
        const focusOnPlayer = media.contains(document.activeElement);
        hideVideo(video);
        poster.hidden = false;
        play.hidden = false;
        error.hidden = false;
        if (focusOnPlayer) fallback.focus({ preventScroll: true });
      });
    });
  }

  function createStage(stage, hydrateStars) {
    const media = stage.querySelector('.stage-media');
    const video = stage.querySelector('[data-stage-video]');
    const poster = stage.querySelector('[data-stage-poster]');
    const embed = stage.querySelector('[data-stage-embed]');
    const play = stage.querySelector('[data-stage-play]');
    const watch = stage.querySelector('[data-stage-watch]');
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

    function canPlay() {
      return project.media_type === 'youtube' || canPlayInline(video, project.video_url,
        project.media_type === 'hls', project.video_fallback);
    }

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
      play.hidden = !canPlay();
      const source = project.media_type === 'hls'
        ? project.links.find(link => link.kind === 'project')?.url
        : project.media_type === 'youtube'
          ? 'https://www.youtube.com/watch?v=' + youtubeId(project.video_url)
          : project.video_url;
      fallback.href = project.video_fallback || source || '#';
      if (watch) {
        watch.href = source || '#';
        watch.hidden = !source || !play.hidden;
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
      if (!canPlay() || playback) return;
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
      player.start(project.video_url, project.media_type === 'hls', project.video_fallback, fail);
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
    let active = items[0];
    let visible = items;

    function select(item) {
      if (!item) return;
      active = item;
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
      if (first || !visible.includes(active)) select(visible[0]);
    }

    function showStageIfNeeded() {
      const mediaTop = stage.querySelector('.stage-media').getBoundingClientRect().top;
      const actionsBottom = stage.querySelector('.stage-heading').getBoundingClientRect().bottom;
      const headerBottom = document.querySelector('.site-header').getBoundingClientRect().bottom;
      if (mediaTop < headerBottom || actionsBottom > window.innerHeight) scrollToElement(stage);
    }

    function activateItem(item, moveFocus = false) {
      select(item);
      if (!stackedResearch.matches) return;
      if (moveFocus) stage.focus({ preventScroll: true });
      showStageIfNeeded();
    }

    for (const button of filters) button.addEventListener('click', () => applyFilter(button.dataset.filterBtn));
    list.addEventListener('click', event => {
      const item = event.target.closest('[data-project-item]');
      if (item) activateItem(item, event.detail === 0);
    });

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
          activateItem(event.target, true);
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

    select(active);
  }

  const hydrateStars = createStarHydrator();
  setupNavigation();
  setupFeature();
  setupResearch(hydrateStars);
  hydrateStars(document);
  setupReveals();
  setupMediaMotion();
})();
