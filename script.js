(async function () {
  const root = document.getElementById('invite-root');
  const topDeco = document.getElementById('top-deco');
  const footer = document.getElementById('invite-footer');

  let config;
  try {
    const res = await fetch('data.json?_=' + Date.now());
    config = await res.json();
  } catch (e) {
    root.innerHTML = '<div style="text-align:center;padding:80px 20px;">Не удалось загрузить <code>data.json</code>. Откройте сайт через веб-сервер (например, GitHub Pages).</div>';
    return;
  }

  const params = new URLSearchParams(window.location.search);
  const guestId = params.get('id');
  const guest = guestId ? (config.guests || []).find(g => g.id === guestId) : null;
  const isPlusOne = guest ? Boolean(guest.plusOne) : false;
  const hasGuestTheme = guest && guest.theme && guest.theme !== 'default';
  const theme = hasGuestTheme ? guest.theme : (config.theme || 'scrapbook');

  document.body.setAttribute('data-theme', theme);
  document.title = `${config.couple.name1} & ${config.couple.name2} — Приглашение на свадьбу`;

  if (theme === 'pop') {
    const phrase = `${config.couple.name1} + ${config.couple.name2} • ${config.couple.displayDate} • Любовь спасёт мир • `;
    topDeco.innerHTML = `<div class="marquee-strip"><div class="marquee-track">${phrase.repeat(8)}</div></div>`;
  } else {
    topDeco.innerHTML = '';
  }

  const greetingText = guest
    ? (guest.greeting || (isPlusOne ? `Дорогие ${guest.name}!` : `Дорогой(ая) ${guest.name}!`))
    : 'Дорогой гость!';
  const inviteVerb = guest && !isPlusOne ? 'Приглашаем тебя' : 'Приглашаем вас';

  const sectionsHtml = (config.sections || [])
    .filter(s => s.enabled !== false)
    .map(sec => renderSection(sec, config, theme, greetingText, inviteVerb, guest, isPlusOne))
    .join('');

  root.innerHTML = sectionsHtml;
  footer.innerHTML = `С любовью, ${config.couple.name1} и ${config.couple.name2} · ${config.couple.displayDate}`;

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal, .reveal-left, .reveal-right').forEach(el => observer.observe(el));

  initCountdown(config.weddingDate);
  initCurvedTimelineHeart();
  initRsvpForm(config, guest, isPlusOne);
})();

function resolveThemePhoto(config, theme, slot) {
  const photos = config.photos || {};
  const themePhotos = (config.themePhotos && config.themePhotos[theme]) || {};
  if (themePhotos[slot]) return themePhotos[slot];
  if (photos[slot]) return photos[slot];
  if (slot === 'groom') return photos.secondary || photos.hero || '';
  if (slot === 'bride') return photos.hero || photos.secondary || '';
  return photos.hero || photos.secondary || '';
}

function renderHeadline(theme) {
  if (theme === 'scrapbook') {
    return `
      <div class="hero-headline">
        <span style="color:#e85d8f;">М</span><span style="color:#5aa8d6;">Ы</span><br/>
        <span style="color:#e85d8f;">Ж</span><span style="color:#f3a73b;">Е</span><span style="color:#82b04b;">Н</span><span style="color:#5aa8d6;">И</span><span style="color:#a072d1;">М</span><span style="color:#f38e46;">С</span><span style="color:#e85d8f;">Я</span><span style="color:#5aa8d6;">!</span>
      </div>`;
  }
  return `<div class="hero-headline">Мы женимся!</div>`;
}

function buildGarlandSvg() {
  const colors = ['#e86f99', '#82b04b', '#f38e46', '#f6c93e', '#5aa8d6', '#a072d1', '#f28ba5', '#52b788', '#f49b39', '#4ea8de', '#e86f99', '#f6c93e'];
  let flags = '';
  const count = 14;

  // Путь: M0,16 Q150,42 300,16 T600,16 T900,16 T1200,16
  // 4 квадратичных сегмента по 300px; контрольные точки по Y: [42, -10, 42, -10]
  const controlsY = [42, -10, 42, -10];
  const garlandY = (x) => {
    if (x <= 0 || x >= 1200) return 16;
    const seg = Math.min(3, Math.floor(x / 300));
    const t = (x - seg * 300) / 300;
    return (1 - t) * (1 - t) * 16 + 2 * (1 - t) * t * controlsY[seg] + t * t * 16;
  };

  for (let i = 0; i < count; i++) {
    const x1 = (i / count) * 1200 + 14;
    const x2 = ((i + 1) / count) * 1200 - 14;
    const xm = (x1 + x2) / 2;
    const y1 = garlandY(x1);
    const y2 = garlandY(x2);
    const ym = garlandY(xm);
    const yBot = ym + 40;
    const color = colors[i % colors.length];
    flags += `<polygon points="${x1},${y1} ${x2},${y2} ${xm},${yBot}" fill="${color}" stroke="#3c2f23" stroke-width="2.2" stroke-linejoin="round"/>`;
  }
  return `
    <svg class="sb-garland" viewBox="0 0 1200 76" preserveAspectRatio="none">
      ${flags}
      <path d="M0,16 Q150,42 300,16 T600,16 T900,16 T1200,16" fill="none" stroke="#3c2f23" stroke-width="2.5"/>
    </svg>`;
}

function renderPhoto(src, alt) {
  if (!src) {
    return `<div class="photo-placeholder"><span>📷</span><span>Добавьте фото в admin.html или data.json</span></div>`;
  }
  return `<img class="couple-photo" src="${esc(src)}" alt="${esc(alt)}" onerror="this.outerHTML='<div class=&quot;photo-placeholder&quot;><span>📷</span><span>${esc(src)}</span></div>'" />`;
}

function renderSection(sec, config, theme, greetingText, inviteVerb, guest, isPlusOne) {
  const d = sec.data || {};

  if (sec.type === 'hero') {
    const garland = theme === 'scrapbook' ? buildGarlandSvg() : '';
    const doodles = theme === 'scrapbook'
      ? '<span class="sb-doodle" style="top:12px;right:-24px;font-size:2rem;">🙂</span><span class="sb-doodle" style="top:76px;left:-28px;font-size:1.8rem;">💗</span><span class="sb-doodle" style="bottom:24px;right:-26px;font-size:1.9rem;">💖</span>'
      : '';

    const heroPhoto = resolveThemePhoto(config, theme, 'hero');
    const groomPhoto = resolveThemePhoto(config, theme, 'groom');
    const bridePhoto = resolveThemePhoto(config, theme, 'bride');

    return `
      <section class="hero-section">
        ${garland}
        <div class="container">
          ${renderHeadline(theme)}
          <div class="sb-photo-wrap reveal visible">
            ${doodles}
            ${renderPhoto(heroPhoto, `${config.couple.name1} и ${config.couple.name2}`)}
          </div>
          <div class="sb-paper-stage reveal visible">
            <div class="sb-tape left"></div>
            <div class="sb-tape right"></div>
            <div class="sb-torn-paper">
              <div class="sb-names-row">
                <span class="name-left">${esc(config.couple.name1)}</span>
                <span class="plus-sign">+</span>
                <span class="name-right">${esc(config.couple.name2)}</span>
              </div>
              <p style="margin-top:12px;font-size:1.08rem;"><strong>${esc(greetingText)}</strong></p>
              <p style="margin-top:4px;font-size:0.96rem;opacity:0.86;">${inviteVerb} разделить этот день — ${esc(config.couple.displayDate)}</p>
            </div>
          </div>
          <div class="countdown-grid" id="countdown">
            <div><span class="countdown-num" id="cd-weeks">00</span><span class="countdown-label">недель</span></div>
            <div><span class="countdown-num" id="cd-days">00</span><span class="countdown-label">дней</span></div>
            <div><span class="countdown-num" id="cd-hours">00</span><span class="countdown-label">часов</span></div>
            <div><span class="countdown-num" id="cd-mins">00</span><span class="countdown-label">минут</span></div>
            <div><span class="countdown-num" id="cd-secs">00</span><span class="countdown-label">секунд</span></div>
          </div>
        </div>
      </section>
      <section class="sb-sky-pink-band">
        <div class="container reveal">
          <p style="font-family:'Great Vibes',cursive;font-size:2.1rem;line-height:1.2;">Там, где посеяна любовь,<br/>растёт радость</p>
          <div class="sb-crowns-grid">
            <div class="sb-crown-card left">
              <span class="sb-crown-icon">👑</span>
              <div class="sb-tilt-photo">${renderPhoto(groomPhoto, config.couple.name2)}</div>
              <div class="sb-crown-label">${esc(config.couple.name2)}</div>
            </div>
            <div class="sb-crown-card right">
              <span class="sb-crown-icon">👑</span>
              <div class="sb-tilt-photo">${renderPhoto(bridePhoto, config.couple.name1)}</div>
              <div class="sb-crown-label">${esc(config.couple.name1)}</div>
            </div>
          </div>
        </div>
      </section>`;
  }

  if (sec.type === 'countdown') return renderCalendarSection(config);

  if (sec.type === 'location') {
    const locPhoto = resolveThemePhoto(config, theme, 'secondary');
    return `
      <section class="invite-section reveal">
        <div class="container">
          <h2 class="section-title">${esc(sec.title)}</h2>
          <div class="sb-location-collage">
            <div class="sb-lined-note">
              <h3 style="font-size:1.35rem;margin-bottom:8px;">${esc(d.place || '')}</h3>
              <p style="line-height:1.5;margin-bottom:10px;">${esc(d.address || '')}</p>
              ${d.note ? `<p style="font-size:0.9rem;opacity:0.8;">${esc(d.note)}</p>` : ''}
              ${d.mapUrl ? `<a class="btn" style="margin-top:12px;padding:10px 22px;font-size:0.88rem;" href="${esc(d.mapUrl)}" target="_blank" rel="noopener">${esc(d.mapButton || 'Карта')}</a>` : ''}
            </div>
            <div class="sb-polaroid">
              <div class="sb-polaroid-img">${renderPhoto(locPhoto, d.place || 'Локация')}</div>
            </div>
          </div>
        </div>
      </section>`;
  }

  if (sec.type === 'timing') {
    const emojis = ['💍', '🥂', '📸', '🍽️', '🎂', '💃'];
    const itemsHtml = (d.items || []).map((it, idx) => {
      const isLeft = idx % 2 === 0;
      const textBlock = `
        <div class="timeline-text-col ${isLeft ? 'align-right reveal-left' : 'align-left reveal-right'}">
          <div class="timeline-time">${esc(it.time)}</div>
          <div class="timeline-event">${esc(it.event)}</div>
          <div class="timeline-desc">${esc(it.desc || '')}</div>
        </div>`;
      const iconBlock = `<div class="timeline-icon-col ${isLeft ? 'reveal-right' : 'reveal-left'}">${emojis[idx % emojis.length]}</div>`;
      return `<div class="timeline-row">${isLeft ? textBlock + iconBlock : iconBlock + textBlock}</div>`;
    }).join('');

    return `
      <section class="invite-section" id="timeline-section">
        <div class="container">
          <h2 class="section-title reveal" style="font-family:'Great Vibes',cursive;text-transform:none;font-size:clamp(2.4rem,6vw,3.4rem);">Свадебное расписание</h2>
          <div class="curved-timeline-wrap" id="curved-timeline">
            <svg class="timeline-svg-layer" id="timeline-svg" viewBox="0 0 120 800" preserveAspectRatio="none">
              <path id="timeline-path" class="timeline-path" d="M60,0 C115,120 5,260 60,400 C115,540 5,680 60,800" fill="none" stroke-width="3" stroke-linecap="round" />
            </svg>
            <svg class="timeline-heart-rider" id="timeline-heart" viewBox="0 0 24 24">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
            </svg>
            ${itemsHtml}
          </div>
        </div>
      </section>`;
  }

  if (sec.type === 'dresscode') {
    const swatches = (d.colors || []).map(c => `<div class="dress-strip-item" style="background:${esc(c)}" title="${esc(c)}"></div>`).join('');
    return `
      <section class="invite-section reveal">
        <div class="container">
          <h2 class="section-title">${esc(sec.title)}</h2>
          <p class="section-subtitle">${esc(d.text || '')}</p>
          <div class="dress-strip">${swatches}</div>
        </div>
      </section>`;
  }

  if (sec.type === 'rsvp') return renderRsvpSection(sec, config, guest, isPlusOne);

  if (sec.id.includes('gift') || (sec.title || '').toLowerCase().includes('подарк')) {
    return `
      <section class="heart-wish-section reveal">
        <div class="heart-wish-box">
          <svg class="heart-wish-bg" viewBox="0 0 100 94" aria-hidden="true">
            <path d="M50,92 C20,74 2,51 2,29 C2,13 14,3 28,3 C38,3 46,9 50,17 C54,9 62,3 72,3 C86,3 98,13 98,29 C98,51 80,74 50,92 Z"/>
          </svg>
          <div class="heart-wish-content">
            <h2 class="section-title">${esc(sec.title)}</h2>
            <p style="white-space:pre-line;line-height:1.55;font-size:1.02rem;">${esc(d.text || '')}</p>
          </div>
        </div>
      </section>`;
  }

  return `
    <section class="invite-section reveal">
      <div class="container">
        <div class="sb-note-frame">
          <h2 class="section-title" style="font-size:1.5rem;">${esc(sec.title)}</h2>
          <p style="white-space:pre-line;line-height:1.6;">${esc(d.text || '')}</p>
          ${d.linkUrl ? `<a class="btn" style="margin-top:16px;" href="${esc(d.linkUrl)}" target="_blank" rel="noopener">${esc(d.linkLabel || 'Перейти')}</a>` : ''}
        </div>
      </div>
    </section>`;
}

function renderCalendarSection(config) {
  const dateObj = new Date(config.weddingDate);
  const year = isNaN(dateObj) ? 2027 : dateObj.getFullYear();
  const month = isNaN(dateObj) ? 9 : dateObj.getMonth();
  const day = isNaN(dateObj) ? 22 : dateObj.getDate();
  const months = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
  const firstDay = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  let cells = '';
  for (let i = 0; i < firstDay; i++) cells += '<span></span>';
  for (let d = 1; d <= daysInMonth; d++) {
    cells += `<span class="${d === day ? 'calendar-day wedding-day' : 'calendar-day'}">${d}</span>`;
  }

  return `
    <section class="invite-section reveal">
      <div class="container">
        <div class="calendar-card">
          <div class="calendar-month">${months[month]}</div>
          <div class="calendar-weekdays"><span>ПН</span><span>ВТ</span><span>СР</span><span>ЧТ</span><span>ПТ</span><span>СБ</span><span>ВС</span></div>
          <div class="calendar-days">${cells}</div>
        </div>
      </div>
    </section>`;
}

function renderRsvpSection(sec, config, guest, isPlusOne) {
  const globalQuestions = (config.questions || []).map(q => renderField(q, 'g_', false)).join('');
  const customQuestions = (guest && Array.isArray(guest.customQuestions) ? guest.customQuestions : [])
    .map(q => `<div class="custom-q-block"><span class="custom-q-badge">Личный вопрос</span>${renderField({ id: q.id, label: q.label, type: 'text' }, 'c_', true)}</div>`)
    .join('');

  const plusOneHtml = isPlusOne ? `
    <div class="form-group">
      <label class="field-label">Имя вашего спутника (+1)</label>
      <input type="text" name="partnerName" placeholder="Введите имя" />
    </div>` : '';

  return `
    <section class="invite-section reveal" id="rsvp">
      <div class="container" style="text-align:center;">
        <p class="section-subtitle">${esc((sec.data && sec.data.text) || 'Пожалуйста, подтвердите своё присутствие.')}</p>
        <button type="button" class="btn" id="toggle-rsvp-btn">✓ Подтвердить</button>
        <div class="rsvp-bubble" id="rsvp-bubble" style="text-align:left;">
          <div class="rsvp-intro-box">
            Пожалуйста, ответьте на вопросы, которые подготовили <strong>${esc(config.couple.name1)}</strong> и <strong>${esc(config.couple.name2)}</strong>:
          </div>
          <form class="rsvp-form" id="rsvp-form">
            <div class="form-group">
              <label class="field-label">Ваше имя *</label>
              <input type="text" name="guestName" value="${guest ? esc(guest.name) : ''}" required />
            </div>
            ${plusOneHtml}
            ${globalQuestions}
            ${customQuestions}
            <div style="text-align:center;margin-top:8px;">
              <button type="submit" class="btn" id="rsvp-submit-btn">Отправить ответ</button>
            </div>
            <div class="rsvp-status" id="rsvp-status"></div>
          </form>
        </div>
      </div>
    </section>`;
}

function renderField(q, prefix, forceText) {
  const name = `${prefix}${q.id}`;
  const req = q.required ? 'required' : '';
  const type = forceText ? 'text' : q.type;
  if (type === 'select') {
    const opts = (q.options || []).map(o => `<option value="${esc(o)}">${esc(o)}</option>`).join('');
    return `<div class="form-group"><label class="field-label">${esc(q.label)}${q.required ? ' *' : ''}</label><select name="${esc(name)}" ${req}><option value="">Выберите...</option>${opts}</select></div>`;
  }
  if (type === 'checkbox') {
    const opts = (q.options || []).map(o => `<label class="checkbox-option"><input type="checkbox" name="${esc(name)}" value="${esc(o)}" /><span>${esc(o)}</span></label>`).join('');
    return `<div class="form-group"><label class="field-label">${esc(q.label)}</label><div class="checkbox-group">${opts}</div></div>`;
  }
  return `<div class="form-group"><label class="field-label">${esc(q.label)}${q.required ? ' *' : ''}</label><input type="text" name="${esc(name)}" placeholder="Напишите ваш ответ..." ${req} /></div>`;
}

function initCurvedTimelineHeart() {
  const wrap = document.getElementById('curved-timeline');
  const svg = document.getElementById('timeline-svg');
  const path = document.getElementById('timeline-path');
  const heart = document.getElementById('timeline-heart');
  if (!wrap || !svg || !path || !heart) return;

  const totalLen = path.getTotalLength();
  const update = () => {
    const wrapRect = wrap.getBoundingClientRect();
    const svgRect = svg.getBoundingClientRect();
    const viewMid = window.innerHeight * 0.55;
    let progress = (viewMid - wrapRect.top) / Math.max(1, wrapRect.height);
    progress = Math.max(0, Math.min(1, progress));

    const pt = path.getPointAtLength(progress * totalLen);
    const xPos = svgRect.left - wrapRect.left + (pt.x / 120) * svgRect.width - wrapRect.width / 2;
    const yPos = (pt.y / 800) * wrapRect.height;
    heart.style.transform = `translate(${xPos}px, ${yPos}px)`;
  };

  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
}

function initCountdown(dateStr) {
  const target = new Date(dateStr).getTime();
  const wEl = document.getElementById('cd-weeks');
  if (!wEl || isNaN(target)) return;
  const update = () => {
    const diff = Math.max(0, target - Date.now());
    const weeks = Math.floor(diff / (86400000 * 7));
    const days = Math.floor((diff % (86400000 * 7)) / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    const secs = Math.floor((diff % 60000) / 1000);
    wEl.textContent = String(weeks).padStart(2, '0');
    document.getElementById('cd-days').textContent = String(days).padStart(2, '0');
    document.getElementById('cd-hours').textContent = String(hours).padStart(2, '0');
    document.getElementById('cd-mins').textContent = String(mins).padStart(2, '0');
    document.getElementById('cd-secs').textContent = String(secs).padStart(2, '0');
  };
  update();
  setInterval(update, 1000);
}

function initRsvpForm(config, guest, isPlusOne) {
  const toggleBtn = document.getElementById('toggle-rsvp-btn');
  const bubble = document.getElementById('rsvp-bubble');
  if (toggleBtn && bubble) {
    toggleBtn.addEventListener('click', () => bubble.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  }

  const form = document.getElementById('rsvp-form');
  if (!form) return;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = document.getElementById('rsvp-submit-btn');
    const status = document.getElementById('rsvp-status');
    btn.disabled = true;
    btn.textContent = 'Отправляем…';
    const fd = new FormData(form);
    const answers = {};
    (config.questions || []).forEach(q => {
      const key = `g_${q.id}`;
      answers[q.label] = q.type === 'checkbox' ? fd.getAll(key).join(', ') : (fd.get(key) || '');
    });
    if (guest && Array.isArray(guest.customQuestions)) {
      guest.customQuestions.forEach(q => { answers[`[Личный] ${q.label}`] = fd.get(`c_${q.id}`) || ''; });
    }
    const payload = {
      timestamp: new Date().toLocaleString('ru-RU'),
      guestId: guest ? guest.id : 'common',
      guestName: fd.get('guestName') || '',
      plusOne: isPlusOne ? 'Да' : 'Нет',
      partnerName: fd.get('partnerName') || '',
      answers
    };
    try {
      if (!config.gasUrl) {
        status.className = 'rsvp-status show';
        status.style.background = '#e0f2fe';
        status.style.color = '#0369a1';
        status.textContent = 'Ответ сформирован! Укажите Web App URL в admin.html для сохранения в Google Таблицу.';
      } else {
        await fetch(config.gasUrl, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        status.className = 'rsvp-status show';
        status.style.background = '#dcfce7';
        status.style.color = '#166534';
        status.textContent = 'Спасибо! Ваш ответ успешно отправлен.';
      }
      form.reset();
    } catch {
      status.className = 'rsvp-status show';
      status.style.background = '#fee2e2';
      status.style.color = '#991b1b';
      status.textContent = 'Ошибка при отправке. Попробуйте позже.';
    } finally {
      btn.disabled = false;
      btn.textContent = 'Отправить ответ';
    }
  });
}

function esc(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}