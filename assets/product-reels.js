(() => {
  'use strict';

  const ready = (callback) => {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', callback, { once: true });
      return;
    }

    callback();
  };

  ready(() => {
    const easeOutCubic = (value) => 1 - Math.pow(1 - value, 3);

    const animateScroll = (track, targetLeft, duration = 450) => {
      const startLeft = track.scrollLeft;
      const distance = targetLeft - startLeft;

      if (Math.abs(distance) < 1) {
        track.scrollLeft = targetLeft;
        return;
      }

      const startTime = performance.now();

      const step = (currentTime) => {
        const progress = Math.min((currentTime - startTime) / duration, 1);
        track.scrollLeft = startLeft + distance * easeOutCubic(progress);

        if (progress < 1) {
          track.__productReelsScrollId = window.requestAnimationFrame(step);
        }
      };

      window.cancelAnimationFrame(track.__productReelsScrollId);
      track.__productReelsScrollId = window.requestAnimationFrame(step);
    };

    const getScrollAmount = (track) => Math.max(210, Math.round(track.clientWidth * 0.75));

    document.querySelectorAll('.reels-wrap').forEach((wrap) => {
      const grid = wrap.querySelector('.reels-grid');

      if (!grid) {
        return;
      }

      wrap.querySelector('.reels-control--prev')?.addEventListener('click', () => {
        animateScroll(grid, Math.max(0, grid.scrollLeft - getScrollAmount(grid)));
      });

      wrap.querySelector('.reels-control--next')?.addEventListener('click', () => {
        animateScroll(grid, grid.scrollLeft + getScrollAmount(grid));
      });

      let isDragging = false;
      let didDrag = false;
      let startX = 0;
      let startScrollLeft = 0;

      const endDrag = () => {
        if (!isDragging) {
          return;
        }

        isDragging = false;
        grid.classList.remove('is-dragging');
      };

      // Mouse drag only. Touch and pen scroll natively (swipe, momentum and
      // snap), exactly like the product cards.
      grid.addEventListener('pointerdown', (event) => {
        if (event.button !== 0 || event.pointerType !== 'mouse') {
          return;
        }

        // Pointer capture is deferred until the pointer actually drags: capturing
        // on pointerdown retargets the click to the grid, so reels and product
        // links never receive mouse clicks.
        isDragging = true;
        didDrag = false;
        grid.dataset.productReelsDragged = '0';
        startX = event.clientX;
        startScrollLeft = grid.scrollLeft;
        grid.classList.add('is-dragging');
      });

      grid.addEventListener('pointermove', (event) => {
        if (!isDragging || event.pointerType !== 'mouse') {
          return;
        }

        const deltaX = event.clientX - startX;

        if (!didDrag) {
          if (Math.abs(deltaX) <= 6) {
            return;
          }

          didDrag = true;
          grid.dataset.productReelsDragged = '1';
          grid.setPointerCapture?.(event.pointerId);
        }

        grid.scrollLeft = startScrollLeft - deltaX;
        event.preventDefault();
      });

      grid.addEventListener('pointerup', endDrag);
      grid.addEventListener('pointercancel', endDrag);

      grid.addEventListener('dragstart', (event) => {
        event.preventDefault();
      });

      grid.addEventListener('click', (event) => {
        if (!didDrag) {
          return;
        }

        event.preventDefault();
        event.stopPropagation();
        didDrag = false;
        grid.dataset.productReelsDragged = '0';
      }, true);
    });

    if (!document.querySelector('.reel-video')) {
      return;
    }

    const lightbox = document.createElement('div');
    lightbox.className = 'reel-lightbox';
    lightbox.setAttribute('role', 'dialog');
    lightbox.setAttribute('aria-modal', 'true');
    lightbox.setAttribute('aria-hidden', 'true');
    const featuredReelLabel = window.ProductReelsFrontend?.featuredReelLabel || 'Featured reel';
    const closeLabel = window.ProductReelsFrontend?.closeLabel || 'Close';
    const i18n = window.ProductReelsFrontend || {};
    const shareLabel = i18n.shareLabel || 'Share';
    const shareIcon = '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20.5 10.5L14 4.5v3.7C8 8.8 4.5 12.5 3.5 19.5c2.3-3.2 5.5-4.6 10.5-4.6v3.6z"/></svg>';
    lightbox.innerHTML = '<div class="reel-lightbox__backdrop" aria-hidden="true"></div><div class="reel-lightbox__stage"><button class="reel-lightbox__close" type="button"></button><button class="reel-lightbox__share" type="button" aria-haspopup="true" aria-expanded="false">' + shareIcon + '</button><div class="reel-lightbox__share-menu" role="menu" hidden></div></div>';
    document.body.appendChild(lightbox);

    const stage = lightbox.querySelector('.reel-lightbox__stage');
    const closeButton = lightbox.querySelector('.reel-lightbox__close');
    stage.setAttribute('aria-label', featuredReelLabel);
    closeButton.setAttribute('aria-label', closeLabel);
    closeButton.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><polyline points="15 18 9 12 15 6"/></svg>';
    const shareButton = lightbox.querySelector('.reel-lightbox__share');
    const shareMenu = lightbox.querySelector('.reel-lightbox__share-menu');
    shareButton.setAttribute('aria-label', shareLabel);
    shareButton.setAttribute('title', shareLabel);
    let shareData = { url: window.location.href, title: document.title };
    let copyTimer = null;

    const closeShareMenu = () => {
      shareMenu.hidden = true;
      shareButton.setAttribute('aria-expanded', 'false');
    };

    const buildShareMenu = () => {
      const url = encodeURIComponent(shareData.url);
      const text = encodeURIComponent(shareData.title);
      const options = [
        { icon: 'whatsapp', label: 'WhatsApp', href: 'https://wa.me/?text=' + text + '%20' + url },
        { icon: 'facebook', label: 'Facebook', href: 'https://www.facebook.com/sharer/sharer.php?u=' + url },
        { icon: 'x', label: 'X', href: 'https://twitter.com/intent/tweet?text=' + text + '&url=' + url },
        { icon: 'telegram', label: 'Telegram', href: 'https://t.me/share/url?url=' + url + '&text=' + text },
        { icon: 'email', label: i18n.emailLabel || 'Email', href: 'mailto:?subject=' + text + '&body=' + url }
      ];

      shareMenu.textContent = '';

      const head = document.createElement('div');
      head.className = 'reel-lightbox__share-head';
      const title = document.createElement('strong');
      title.textContent = shareLabel;
      const dismiss = document.createElement('button');
      dismiss.type = 'button';
      dismiss.className = 'reel-lightbox__share-dismiss';
      dismiss.setAttribute('aria-label', closeLabel);
      dismiss.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>';
      dismiss.addEventListener('click', (event) => {
        event.stopPropagation();
        closeShareMenu();
        shareButton.focus();
      });
      head.append(title, dismiss);
      shareMenu.appendChild(head);

      const row = document.createElement('div');
      row.className = 'reel-lightbox__share-row';
      options.forEach((option) => {
        const link = document.createElement('a');
        link.className = 'reel-lightbox__share-item';
        link.setAttribute('role', 'menuitem');
        link.href = option.href;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.innerHTML = '<span class="reel-lightbox__share-icon reel-lightbox__share-icon--' + option.icon + '" aria-hidden="true"></span>';
        const name = document.createElement('span');
        name.className = 'reel-lightbox__share-name';
        name.textContent = option.label;
        link.appendChild(name);
        row.appendChild(link);
      });
      shareMenu.appendChild(row);

      const field = document.createElement('div');
      field.className = 'reel-lightbox__share-link';
      const input = document.createElement('input');
      input.type = 'text';
      input.readOnly = true;
      input.value = shareData.url;
      input.setAttribute('aria-label', i18n.copyLinkLabel || 'Copy link');
      input.addEventListener('focus', () => input.select());
      const copy = document.createElement('button');
      copy.type = 'button';
      copy.className = 'reel-lightbox__share-copy';
      copy.setAttribute('role', 'menuitem');
      copy.textContent = i18n.copyLinkLabel || 'Copy link';
      copy.addEventListener('click', () => {
        const done = () => {
          copy.textContent = i18n.linkCopiedLabel || 'Link copied';
          copy.classList.add('is-copied');
          clearTimeout(copyTimer);
          copyTimer = setTimeout(closeShareMenu, 1400);
        };

        if (navigator.clipboard?.writeText) {
          navigator.clipboard.writeText(shareData.url).then(done).catch(() => window.prompt(i18n.copyLinkLabel || 'Copy link', shareData.url));
        } else {
          input.select();
          try {
            document.execCommand('copy') ? done() : window.prompt(i18n.copyLinkLabel || 'Copy link', shareData.url);
          } catch (error) {
            window.prompt(i18n.copyLinkLabel || 'Copy link', shareData.url);
          }
        }
      });
      field.append(input, copy);
      shareMenu.appendChild(field);
    };

    shareButton.addEventListener('click', async (event) => {
      event.stopPropagation();

      // Phones and tablets: hand over to the native share sheet when it exists.
      if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
        try {
          await navigator.share(shareData);
        } catch (error) {
          // Dismissed by the user.
        }
        return;
      }

      if (shareMenu.hidden) {
        buildShareMenu();
        shareMenu.hidden = false;
        shareButton.setAttribute('aria-expanded', 'true');
      } else {
        closeShareMenu();
      }
    });
    let activeVideo = null;
    let activeGroup = [];
    let activeIndex = -1;
    let previousFocus = null;

    const getReelUrl = (reelId) => {
      const url = new URL(window.location.href);
      url.searchParams.set('reel', reelId);
      url.hash = '';

      return url.toString();
    };

    const clearReelUrl = () => {
      const url = new URL(window.location.href);

      if (!url.searchParams.has('reel')) {
        return;
      }

      url.searchParams.delete('reel');

      try {
        window.history.replaceState(window.history.state, '', url.toString());
      } catch (error) {
        // Ignore.
      }
    };

    const setProduct = (videoWrap) => {
      stage.querySelector('.reel-lightbox__product')?.remove();
      lightbox.classList.remove('has-product');

      closeShareMenu();

      if (!videoWrap) {
        clearReelUrl();
      }

      const source = videoWrap?.closest('.reel-card')?.querySelector('.reel-product');
      const reelId = videoWrap?.closest('.reel-card')?.dataset.reelId;
      shareData = {
        url: reelId ? getReelUrl(reelId) : window.location.href,
        title: source?.querySelector('strong')?.textContent.trim() || document.title
      };

      if (reelId) {
        try {
          window.history.replaceState(window.history.state, '', getReelUrl(reelId));
        } catch (error) {
          // Some embedded browsers block history changes.
        }
      }

      if (!source) {
        return;
      }

      const product = source.cloneNode(true);
      product.classList.add('reel-lightbox__product');
      stage.appendChild(product);
      lightbox.classList.add('has-product');
    };

    const closeLightbox = () => {
      if (!activeVideo) {
        return;
      }

      activeVideo.pause();
      activeVideo.removeAttribute('src');
      activeVideo.load();
      activeVideo.remove();
      activeVideo = null;
      activeGroup = [];
      activeIndex = -1;
      setProduct(null);
      stage.style.transform = '';
      stage.style.opacity = '';

      lightbox.classList.remove('is-open');
      lightbox.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = lightbox.dataset.previousBodyOverflow || '';
      previousFocus?.focus({ preventScroll: true });
      previousFocus = null;
    };

    const getFullSrc = (videoWrap) => {
      const preview = videoWrap.querySelector('video');

      return videoWrap.getAttribute('data-full-src')
        || preview?.getAttribute('data-full-src')
        || videoWrap.closest('.reel-card')?.getAttribute('data-full-src')
        || preview?.currentSrc
        || preview?.getAttribute('src')
        || '';
    };

    const openLightbox = (src, videoWrap) => {
      if (!src) {
        return;
      }

      closeLightbox();
      previousFocus = document.activeElement;

      const container = videoWrap?.closest('.reels-grid') || document;
      activeGroup = Array.from(container.querySelectorAll('.reel-video')).filter((item) => getFullSrc(item));
      activeIndex = activeGroup.indexOf(videoWrap);

      activeVideo = document.createElement('video');
      activeVideo.src = src;
      activeVideo.controls = true;
      activeVideo.autoplay = true;
      activeVideo.loop = true;
      activeVideo.playsInline = true;

      stage.appendChild(activeVideo);
      setProduct(videoWrap);
      lightbox.dataset.previousBodyOverflow = document.body.style.overflow || '';
      document.body.style.overflow = 'hidden';
      lightbox.classList.add('is-open');
      lightbox.setAttribute('aria-hidden', 'false');
      closeButton.focus({ preventScroll: true });
      activeVideo.play().catch(() => {});
    };

    // Deep link: ?reel=ID opens that reel straight away.
    const deepLinkedId = new URLSearchParams(window.location.search).get('reel');
    const deepLinked = deepLinkedId ? document.querySelector('.reel-card[data-reel-id="' + CSS.escape(deepLinkedId) + '"] .reel-video') : null;

    document.querySelectorAll('.reel-video').forEach((videoWrap) => {
      videoWrap.addEventListener('click', (event) => {
        if (event.target.closest('a, button, input, select, textarea, label')) {
          return;
        }

        const grid = videoWrap.closest('.reels-grid');

        if (grid?.dataset.productReelsDragged === '1') {
          return;
        }

        const src = getFullSrc(videoWrap);

        if (!src) {
          return;
        }

        event.preventDefault();
        event.stopPropagation();
        openLightbox(src, videoWrap);
      });
      videoWrap.addEventListener('keydown', (event) => {
        if (!['Enter', ' '].includes(event.key)) return;
        event.preventDefault();
        openLightbox(getFullSrc(videoWrap), videoWrap);
      });
    });

    if (deepLinked && getFullSrc(deepLinked)) {
      openLightbox(getFullSrc(deepLinked), deepLinked);

      // Browsers block autoplay with sound without a gesture: fall back to muted.
      activeVideo?.play().catch(() => {
        if (activeVideo) {
          activeVideo.muted = true;
          activeVideo.play().catch(() => {});
        }
      });
    }

    lightbox.addEventListener('click', (event) => {
      if (!event.target.closest('.reel-lightbox__share-menu')) {
        closeShareMenu();
      }

      if (event.target === lightbox || event.target.classList.contains('reel-lightbox__backdrop') || event.target.closest('.reel-lightbox__close')) {
        closeLightbox();
      }
    });

    // Touch gestures: swipe left/right for next/previous reel, swipe up to close.
    const SWIPE_LOCK_PX = 10;
    const SWIPE_NAV_PX = 50;
    const SWIPE_CLOSE_PX = 90;
    const CONTROLS_ZONE_PX = 64;
    let swipe = null;

    const goToReel = (offset) => {
      const nextIndex = activeIndex + offset;
      const wrap = activeGroup[nextIndex];

      if (!activeVideo || !wrap) {
        return false;
      }

      const src = getFullSrc(wrap);

      if (!src) {
        return false;
      }

      activeIndex = nextIndex;
      activeVideo.src = src;
      setProduct(wrap);
      activeVideo.play().catch(() => {});

      return true;
    };

    const resetStage = (animate) => {
      stage.style.transition = animate ? 'transform .2s ease, opacity .2s ease' : '';
      stage.style.transform = '';
      stage.style.opacity = '';
    };

    lightbox.addEventListener('touchstart', (event) => {
      if (event.touches.length !== 1 || !activeVideo || event.target.closest('.reel-lightbox__close, .reel-lightbox__share, .reel-lightbox__share-menu')) {
        swipe = null;
        return;
      }

      const touch = event.touches[0];
      const rect = activeVideo.getBoundingClientRect();

      // Leave the native controls (scrubber, buttons) alone.
      if (event.target === activeVideo && touch.clientY > rect.bottom - CONTROLS_ZONE_PX) {
        swipe = null;
        return;
      }

      stage.style.transition = '';
      swipe = { x: touch.clientX, y: touch.clientY, axis: '', dx: 0, dy: 0 };
    }, { passive: true });

    lightbox.addEventListener('touchmove', (event) => {
      if (!swipe || event.touches.length !== 1) {
        return;
      }

      const touch = event.touches[0];
      swipe.dx = touch.clientX - swipe.x;
      swipe.dy = touch.clientY - swipe.y;

      if (!swipe.axis) {
        if (Math.max(Math.abs(swipe.dx), Math.abs(swipe.dy)) < SWIPE_LOCK_PX) {
          return;
        }

        swipe.axis = Math.abs(swipe.dx) > Math.abs(swipe.dy) ? 'x' : 'y';
      }

      // Not passive: stop the page and the video from scrolling or rubber-banding.
      if (event.cancelable) {
        event.preventDefault();
      }

      if (swipe.axis === 'x') {
        stage.style.transform = 'translateX(' + (swipe.dx * 0.4) + 'px)';
      } else if (swipe.dy < 0) {
        stage.style.transform = 'translateY(' + swipe.dy + 'px)';
        stage.style.opacity = String(Math.max(0.3, 1 + swipe.dy / 400));
      }
    }, { passive: false });

    const endSwipe = (event) => {
      const current = swipe;
      swipe = null;

      if (!current || !current.axis) {
        return;
      }

      if (event.type === 'touchend' && event.cancelable) {
        // Swallow the synthetic click so the gesture does not hit the backdrop or video.
        event.preventDefault();
      }

      if (event.type === 'touchend' && current.axis === 'y' && current.dy < -SWIPE_CLOSE_PX) {
        closeLightbox();
        return;
      }

      resetStage(true);

      if (event.type === 'touchend' && current.axis === 'x' && Math.abs(current.dx) > SWIPE_NAV_PX) {
        goToReel(current.dx < 0 ? 1 : -1);
      }
    };

    lightbox.addEventListener('touchend', endSwipe, { passive: false });
    lightbox.addEventListener('touchcancel', endSwipe, { passive: true });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && lightbox.classList.contains('is-open')) {
        event.preventDefault();

        if (!shareMenu.hidden) {
          closeShareMenu();
          shareButton.focus();
          return;
        }

        closeLightbox();
      } else if (event.key === 'Tab' && lightbox.classList.contains('is-open')) {
        const focusable = [closeButton, shareButton, activeVideo].filter(Boolean);
        const index = focusable.indexOf(document.activeElement);
        if (focusable.length) {
          event.preventDefault();
          focusable[(index + (event.shiftKey ? -1 : 1) + focusable.length) % focusable.length].focus();
        }
      }
    });

    // Browsers can only decode a few videos at once (hardware decoder limit).
    // Playing every preview makes them blink, so only a few play at a time.
    // The limit comes from the plugin settings (Product Reels > Settings).
    const MAX_PLAYING = Math.max(1, parseInt(window.ProductReelsFrontend?.maxPlaying, 10) || 6);
    const previews = Array.from(document.querySelectorAll('.reel-video__preview[src]'));
    if (previews.length && 'IntersectionObserver' in window) {
      const visible = new Set();
      const playing = new Set();

      const sync = () => {
        playing.forEach((video) => {
          if (!visible.has(video)) {
            video.pause();
            playing.delete(video);
          }
        });

        visible.forEach((video) => {
          if (playing.size >= MAX_PLAYING || playing.has(video)) {
            return;
          }

          playing.add(video);
          video.play().catch(() => playing.delete(video));
        });
      };

      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            visible.add(entry.target);
          } else {
            visible.delete(entry.target);
          }
        });

        sync();
      }, { threshold: 0.25 });

      previews.forEach((video) => observer.observe(video));
    } else {
      previews.slice(0, MAX_PLAYING).forEach((video) => video.play().catch(() => {}));
    }
  });
})();
