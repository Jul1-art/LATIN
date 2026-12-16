import { useEffect } from 'react';

export function useSectionScroll() {
  useEffect(() => {
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;

    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    const focusTarget = (target: HTMLElement) => {
      const temporary = !target.hasAttribute('tabindex');
      if (temporary) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
      if (temporary) target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
    };

    const navigate = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
      if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
      const url = new URL(link.href, location.href);
      if (url.origin !== location.origin || url.pathname !== location.pathname || url.search !== location.search || !url.hash) return;
      let id: string;
      try { id = decodeURIComponent(url.hash.slice(1)); } catch { return; }
      const target = document.getElementById(id);
      if (!target) return;

      event.preventDefault();
      stop();
      if (url.hash !== location.hash) history.pushState(history.state, '', url.href);

      // React closes the menu or film before measuring the page on the next frame.
      frame = requestAnimationFrame(() => {
        if (!target.isConnected) return;
        const destination = () => {
          if (id === 'accueil') return 0;
          const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
          const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
          const top = target.getBoundingClientRect().top + window.scrollY - padding - margin;
          return Math.max(0, Math.min(top, document.documentElement.scrollHeight - window.innerHeight));
        };
        const start = window.scrollY;
        const end = destination();
        const distance = Math.abs(end - start);
        const finish = () => {
          frame = 0;
          window.scrollTo({ top: destination(), behavior: 'instant' });
          focusTarget(target);
        };
        if (link.classList.contains('skip-link') || distance < 2) {
          finish();
          return;
        }
        // Keep deliberate section navigation visible, with a shorter transition when motion is reduced.
        const duration = reducedMotion.matches ? 450 : Math.min(1200, 500 + Math.sqrt(distance) * 8);
        let started: number | undefined;
        const tick = (now: number) => {
          started ??= now;
          const progress = Math.min(1, (now - started) / duration);
          const eased = progress < .5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2;
          window.scrollTo({ top: start + (end - start) * eased, behavior: 'instant' });
          if (progress < 1) frame = requestAnimationFrame(tick);
          else finish();
        };
        frame = requestAnimationFrame(tick);
      });
    };

    const stopOnKey = (event: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Escape', 'Tab'].includes(event.key)) stop();
    };

    document.addEventListener('click', navigate);
    window.addEventListener('wheel', stop, { passive: true });
    window.addEventListener('touchstart', stop, { passive: true });
    window.addEventListener('pointerdown', stop, { passive: true });
    window.addEventListener('keydown', stopOnKey);
    window.addEventListener('popstate', stop);
    window.addEventListener('hashchange', stop);
    reducedMotion.addEventListener('change', stop);
    return () => {
      stop();
      document.removeEventListener('click', navigate);
      window.removeEventListener('wheel', stop);
      window.removeEventListener('touchstart', stop);
      window.removeEventListener('pointerdown', stop);
      window.removeEventListener('keydown', stopOnKey);
      window.removeEventListener('popstate', stop);
      window.removeEventListener('hashchange', stop);
      reducedMotion.removeEventListener('change', stop);
    };
  }, []);
}
