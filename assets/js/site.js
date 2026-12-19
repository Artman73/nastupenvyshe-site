/* На Ступень Выше — интерактив без библиотек.
   Прогрессивное улучшение: контент и ссылки работают и без JS. */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  window.dataLayer = window.dataLayer || [];
  const track = (event, params = {}) => {
    window.dataLayer.push(Object.assign({ event }, params));
    if (window.__YM_ID && typeof window.ym === 'function') {
      try { window.ym(window.__YM_ID, 'reachGoal', event, params); } catch (_) { /* no-op */ }
    }
  };

  /* ---------- sticky header + progress ---------- */
  const header = $('[data-header]');
  const progress = $('.scroll-progress');
  const updateScroll = () => {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 12);
    if (progress) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
    }
  };
  updateScroll();
  window.addEventListener('scroll', updateScroll, { passive: true });
  window.addEventListener('resize', updateScroll, { passive: true });

  /* ---------- mobile menu ---------- */
  const toggle = $('.nav-toggle');
  const menu = $('#mobile-menu');
  const closeMenu = () => {
    if (!toggle || !menu) return;
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Открыть меню');
    menu.classList.remove('is-open');
    menu.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('menu-open');
  };
  const openMenu = () => {
    if (!toggle || !menu) return;
    toggle.setAttribute('aria-expanded', 'true');
    toggle.setAttribute('aria-label', 'Закрыть меню');
    menu.classList.add('is-open');
    menu.setAttribute('aria-hidden', 'false');
    document.body.classList.add('menu-open');
  };
  if (toggle && menu) {
    toggle.addEventListener('click', () => {
      toggle.getAttribute('aria-expanded') === 'true' ? closeMenu() : openMenu();
    });
    menu.addEventListener('click', (e) => {
      if (e.target.closest('a')) closeMenu();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMenu();
    });
    window.addEventListener('resize', () => { if (window.innerWidth > 1120) closeMenu(); }, { passive: true });
  }

  /* ---------- reveal on scroll ---------- */
  const revealEls = $$('.reveal');
  const revealInView = () => {
    revealEls.forEach((el) => {
      if (el.classList.contains('is-visible')) return;
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.96 && r.bottom > 0) el.classList.add('is-visible');
    });
  };
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -7% 0px', threshold: 0.06 });
    revealEls.forEach((el) => io.observe(el));
    let raf = 0;
    window.addEventListener('scroll', () => {
      if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0; revealInView(); });
    }, { passive: true });
    window.addEventListener('load', revealInView);
    setTimeout(revealInView, 600);
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  /* ---------- dialogs helpers ---------- */
  $$('dialog').forEach((dialog) => {
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close();
    });
    $$('[data-dialog-close]', dialog).forEach((btn) => btn.addEventListener('click', () => dialog.close()));
  });

  /* ---------- video modal ---------- */
  const videoDialog = $('#video-modal');
  const videoPlayer = $('#video-player');
  const videoTitle = $('#video-modal-title');
  if (videoDialog && videoPlayer) {
    let lastTrigger = null;
    $$('[data-video-src]').forEach((button) => {
      button.addEventListener('click', () => {
        const src = button.getAttribute('data-video-src');
        const safeSrc = src && !/^(https?:|javascript:)/.test(src) ? src : '';
        if (!safeSrc) return;
        lastTrigger = button;
        videoPlayer.pause();
        videoPlayer.setAttribute('poster', button.getAttribute('data-video-poster') || '');
        videoPlayer.setAttribute('src', safeSrc);
        videoPlayer.muted = true;
        if (videoTitle) videoTitle.textContent = button.getAttribute('data-video-title') || 'Видео из мастерской';
        videoDialog.showModal();
        track('video_open', { video: safeSrc });
        videoPlayer.play().catch(() => {});
      });
    });
    videoDialog.addEventListener('close', () => {
      videoPlayer.pause();
      videoPlayer.removeAttribute('src');
      videoPlayer.removeAttribute('poster');
      videoPlayer.load();
      if (lastTrigger) lastTrigger.focus();
    });
  }

  /* ---------- gallery filters + lightbox ---------- */
  const gallery = $('[data-gallery]');
  const filterButtons = $$('[data-filter]');
  if (gallery && filterButtons.length) {
    const applyFilter = (value) => {
      let visible = 0;
      $$('.gallery__item', gallery).forEach((item) => {
        const cats = (item.getAttribute('data-categories') || '').split(',');
        const show = value === 'all' || cats.includes(value);
        item.hidden = !show;
        if (show) visible += 1;
      });
      const empty = $('[data-gallery-empty]');
      if (empty) empty.classList.toggle('is-visible', visible === 0);
      filterButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute('data-filter') === value)));
    };
    filterButtons.forEach((b) => b.addEventListener('click', () => applyFilter(b.getAttribute('data-filter') || 'all')));
  }

  const photoDialog = $('#photo-modal');
  const photoImg = $('#photo-modal-img');
  const photoCaption = $('#photo-modal-caption');
  const photoCounter = $('#photo-modal-counter');
  const photoTitle = $('#photo-modal-title');
  if (photoDialog && photoImg) {
    let active = [];
    let idx = 0;
    const renderPhoto = () => {
      const el = active[idx];
      if (!el) return;
      const full = el.getAttribute('data-photo-full');
      if (full) photoImg.src = full;
      photoImg.alt = el.getAttribute('data-photo-alt') || '';
      if (photoCaption) photoCaption.textContent = el.getAttribute('data-photo-caption') || '';
      if (photoCounter) photoCounter.textContent = `${idx + 1} / ${active.length}`;
      if (photoTitle) photoTitle.textContent = el.getAttribute('data-photo-title') || 'Фото работы';
    };
    const openPhoto = (el) => {
      active = $$('.gallery__thumb').filter((b) => !b.closest('.gallery__item[hidden]'));
      idx = Math.max(0, active.indexOf(el));
      renderPhoto();
      photoDialog.showModal();
    };
    $$('.gallery__thumb').forEach((thumb) => {
      thumb.addEventListener('click', () => openPhoto(thumb));
    });
    $('[data-photo-prev]', photoDialog)?.addEventListener('click', () => {
      idx = (idx - 1 + active.length) % active.length;
      renderPhoto();
    });
    $('[data-photo-next]', photoDialog)?.addEventListener('click', () => {
      idx = (idx + 1) % active.length;
      renderPhoto();
    });
    photoDialog.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { idx = (idx - 1 + active.length) % active.length; renderPhoto(); }
      if (e.key === 'ArrowRight') { idx = (idx + 1) % active.length; renderPhoto(); }
    });
    photoDialog.addEventListener('close', () => {
      photoImg.removeAttribute('src');
      photoImg.alt = '';
    });
  }

  /* ---------- lead form: POST to /api/lead, with copy-to-VK fallback ---------- */
  const normalizePhone = (s) => (s || '').replace(/\D/g, '').replace(/^8(?=\d{10}$)/, '7');
  $$('[data-lead-form]').forEach((form) => {
    const errorEl = $('[data-form-error]', form);
    const status = $('[data-form-status]', form);
    const phoneInput = form.elements.namedItem('phone');
    const consentInput = form.elements.namedItem('consent');
    const showError = (text) => {
      if (!errorEl) return;
      errorEl.textContent = text;
      errorEl.hidden = !text;
    };
    if (phoneInput) phoneInput.addEventListener('input', () => {
      phoneInput.removeAttribute('aria-invalid');
      showError('');
    });
    if (consentInput) consentInput.addEventListener('change', () => {
      consentInput.removeAttribute('aria-invalid');
      showError('');
    });
    const statusAction = (label, href) => {
      const a = document.createElement('a');
      a.textContent = label; a.href = href;
      if (href.startsWith('http')) { a.target = '_blank'; a.rel = 'noopener'; }
      return a;
    };
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const name = String(fd.get('name') || '').trim();
      const phone = String(fd.get('phone') || '').trim();
      const type = String(fd.get('type') || '').trim();
      const city = String(fd.get('city') || '').trim();
      const comment = String(fd.get('comment') || '').trim();
      const consent = !!(consentInput && consentInput.checked);
      const digits = normalizePhone(phone);
      if (digits.length < 10) {
        if (phoneInput) { phoneInput.setAttribute('aria-invalid', 'true'); phoneInput.focus(); }
        showError('Укажите телефон, чтобы мастер мог связаться с вами. Минимум 10 цифр.');
        return;
      }
      if (!consent) {
        if (consentInput) { consentInput.setAttribute('aria-invalid', 'true'); consentInput.focus(); }
        showError('Подтвердите согласие на обработку персональных данных.');
        return;
      }
      showError('');
      const message = [
        'Здравствуйте! Хочу обсудить заказ лестницы.',
        `Тип задачи: ${type || 'не указан'}`,
        name ? `Имя: ${name}` : '',
        `Телефон: ${phone}`,
        city ? `Город: ${city}` : '',
        comment ? `Комментарий: ${comment}` : '',
        'Заявка подготовлена на сайте nastupenvyshe-rostov.ru'
      ].filter(Boolean).join('\n');
      const vkLink = `https://vk.com/write-223055922?text=${encodeURIComponent(message)}`;
      if (!status) return;
      status.replaceChildren();

      // 1) Try to send to the site server. It works with tools/server.py.
      let saved = false;
      let notified = false;
      if (location.protocol === 'http:' || location.protocol === 'https:') {
        try {
          const res = await fetch('/api/lead', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, phone, type, city, comment, consent: true, page: location.pathname })
          });
          const json = await res.json().catch(() => ({}));
          if (res.ok && json.ok) { saved = true; notified = !!json.notified; }
        } catch (_) { saved = false; }
      }
      if (saved) {
        const strong = document.createElement('strong');
        strong.textContent = notified ? 'Заявка отправлена мастеру' : 'Заявка принята';
        const p = document.createElement('span');
        p.textContent = notified
          ? 'Мастер получил уведомление. Если вопрос срочный — позвоните, так быстрее.'
          : 'Заявка сохранена в журнале сайта. Мастер увидит её при следующем просмотре. Для быстрого ответа позвоните — так надёжнее.';
        status.append(strong, p);
        const actions = document.createElement('div');
        actions.className = 'form-status__actions';
        actions.append(statusAction('Позвонить мастеру', 'tel:+79001308669'), statusAction('Написать в ВК', vkLink));
        status.append(actions);
        status.classList.add('is-visible');
        track('lead_form_submit', { lead_type: type || 'unknown', notified });
        return;
      }

      // 2) Static hosting fallback: copy a ready message and offer VK.
      let copied = false;
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(message);
          copied = true;
        }
      } catch (_) { copied = false; }
      const strong = document.createElement('strong');
      strong.textContent = copied ? 'Текст заявки скопирован' : 'Заявка готова — скопируйте текст';
      const p = document.createElement('span');
      p.textContent = copied
        ? 'Сервер сайта недоступен, поэтому заявка не отправлена. Откройте чат ВКонтакте, вставьте сообщение и отправьте мастеру. Или позвоните — так быстрее.'
        : 'Сервер сайта недоступен, а буфер обмена закрыт. Выделите текст ниже, скопируйте и отправьте мастеру в ВК. Или позвоните.';
      status.append(strong, p);
      if (!copied) {
        const ta = document.createElement('textarea');
        ta.value = message; ta.readOnly = true; ta.rows = 5;
        ta.className = 'lead-form__error';
        ta.style.cssText = 'width:100%;margin-top:10px;padding:10px;border:1px solid rgba(243,239,230,.22);border-radius:10px;background:rgba(0,0,0,.2);color:inherit';
        ta.addEventListener('focus', () => ta.select());
        status.append(ta);
      }
      const actions = document.createElement('div');
      actions.className = 'form-status__actions';
      const again = document.createElement('button');
      again.type = 'button';
      again.textContent = copied ? 'Скопировать ещё раз' : 'Попробовать скопировать';
      again.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(message); again.textContent = 'Скопировано'; }
        catch (_) { again.textContent = 'Выделите текст выше'; }
      });
      actions.append(statusAction('Открыть чат ВК', vkLink), statusAction('Позвонить мастеру', 'tel:+79001308669'), again);
      status.append(actions);
      status.classList.add('is-visible');
      track('lead_form_prepared', { lead_type: type || 'unknown' });
    });
  });

  /* ---------- analytics events for calls and external chats ---------- */
  document.addEventListener('click', (e) => {
    const link = e.target.closest && e.target.closest('a[href]');
    if (!link) return;
    const href = link.getAttribute('href') || '';
    if (href.startsWith('tel:')) track('phone_click');
    else if (href.includes('vk.com') || href.includes('vk.ru')) track('vk_click');
    else if (href.includes('avito.ru')) track('avito_click');
  });
})();
