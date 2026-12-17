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

  // Индивидуальная тема гостя имеет приоритет над общей темой сайта
  const hasGuestTheme = guest && guest.theme && guest.theme !== 'default';
  const theme = hasGuestTheme ? guest.theme : (config.theme || 'lavender');

  document.body.setAttribute('data-theme', theme);
  document.title = `${config.couple.name1} & ${config.couple.name2} — Приглашение на свадьбу`;

  if (theme === 'pop') {
    const phrase = `${config.couple.name1} + ${config.couple.name2} • ${config.couple.displayDate} • Любовь спасёт мир • `;
    topDeco.innerHTML = `<div class="marquee-strip"><div class="marquee-track">${phrase.repeat(8)}</div></div>`;
  } else if (theme === 'scrapbook') {
    topDeco.innerHTML = `
      <div class="party-garland">
        <svg viewBox="0 0 1200 70" preserveAspectRatio="none">
          <path d="M0,12 Q300,52 600,12 T1200,12" fill="none" stroke="#5c4b3b" stroke-width="2.5"/>
          <polygon points="80,22 140,26 105,64" fill="#ff595e"/>
          <polygon points="180,30 240,32 208,68" fill="#ffd166"/>
          <polygon points="280,33 340,30 312,68" fill="#4ecdc4"/>
          <polygon points="380,28 440,23 414,62" fill="#8ac926"/>
          <polygon points="480,20 540,14 514,56" fill="#ff9f1c"/>
          <polygon points="620,14 680,20 648,58" fill="#f472b6"/>
          <polygon points="720,24 780,30 748,66" fill="#1982c4"/>
          <polygon points="820,32 880,33 850,68" fill="#ffd166"/>
          <polygon points="920,30 980,26 952,65" fill="#ff595e"/>
          <polygon points="1020,23 1080,18 1052,58" fill="#4ecdc4"/>
        </svg>
      </div>`;
  } else if (theme === 'sage') {
    const leafSvg = `<svg viewBox="0 0 200 420" fill="none" stroke="#4e6c4a" stroke-width="2">
      <path d="M20,410 C60,300 40,160 120,20"/>
      <path d="M52,320 C15,280 10,230 48,210 C70,245 72,290 52,320Z" fill="#7d9d78"/>
      <path d="M58,260 C110,240 135,195 110,165 C80,185 64,225 58,260Z" fill="#9ab595"/>
      <path d="M74,185 C30,155 28,110 66,95 C88,125 88,160 74,185Z" fill="#6f906a"/>
      <path d="M90,125 C140,110 165,70 140,40 C112,62 96,96 90,125Z" fill="#a8c2a3"/>
    </svg>`;
    topDeco.innerHTML = `<div class="botanical-bg-leaf left">${leafSvg}</div><div class="botanical-bg-leaf right">${leafSvg}</div>`;
  } else {
    topDeco.innerHTML = '';
  }

  const greetingText = guest
    ? (guest.greeting || (isPlusOne ? `Дорогие ${guest.name}!` : `Дорогой(ая) ${guest.name}!`))
    : 'Дорогие родные и друзья!';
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
  }, { threshold: 0.1 });
  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

  initCountdown(config.weddingDate);
  initRsvpForm(config, guest, isPlusOne);
})();

function renderPhoto(src, alt) {
  if (!src) {
    return `<div class="photo-placeholder"><span>📷</span><span>Укажите файл фото в admin.html</span></div>`;
  }
  return `<img class="couple-photo" src="${esc(src)}" alt="${esc(alt)}" onerror="this.outerHTML='<div class=&quot;photo-placeholder&quot;><span>📷</span><span>Добавьте файл: ${esc(src)}</span></div>'" />`;
}

function renderSection(sec, config, theme, greetingText, inviteVerb, guest, isPlusOne) {
  const d = sec.data || {};
  const photos = config.photos || {};

  if (sec.type === 'hero') {
    const heroPhoto = renderPhoto(photos.hero, `${config.couple.name1} и ${config.couple.name2}`);

    if (theme === 'sage') {
      return `
        <section class="hero-section">
          <div class="hero-card">
            <div class="hero-main-col">
              <p style="text-transform:uppercase;letter-spacing:0.18em;font-size:0.8rem;">${esc(d.subtitle || 'Приглашение на свадьбу')}</p>
              <h1 class="couple-names">${esc(config.couple.name1)}<span class="couple-amp">&amp;</span>${esc(config.couple.name2)}</h1>
              <div class="date-divider">
                <span>${esc(config.couple.dayOfWeek)}</span>
                <span class="date-big">${esc(config.couple.displayDate)}</span>
                <span>${esc(config.couple.time)}</span>
              </div>
              <p style="font-size:1.2rem;font-weight:700;margin-bottom:6px;">${esc(greetingText)}</p>
              <p style="max-width:480px;line-height:1.6;">${inviteVerb} разделить этот особенный день. ${esc(config.couple.tagline)}</p>
            </div>
            <div class="hero-photo-frame">${heroPhoto}</div>
          </div>
        </section>`;
    }

    const stickers = theme === 'scrapbook' ? `<div class="party-stickers">🎈⭐🎉💖🎊</div>` : '';
    const amp = theme === 'pop'
      ? `<svg class="pop-heart-inline" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`
      : (theme === 'lavender' ? 'и' : '&amp;');

    return `
      <section class="hero-section">
        <div class="container">
          <div class="hero-card reveal visible">
            <div>
              ${stickers}
              <p style="text-transform:uppercase;letter-spacing:0.18em;font-size:0.8rem;opacity:0.78;margin-bottom:6px;">${esc(d.subtitle || 'Приглашение на свадьбу')}</p>
              <h1 class="couple-names">${esc(config.couple.name1)}<span class="couple-amp">${amp}</span>${esc(config.couple.name2)}</h1>
              <div class="date-divider">
                ${theme === 'lavender' ? `<span class="date-side">${esc(config.couple.dayOfWeek)}</span>` : ''}
                <span class="date-big">${esc(config.couple.displayDate)}</span>
                ${theme === 'lavender' ? `<span class="date-side">${esc(config.couple.time)}</span>` : ''}
              </div>
              <div class="guest-banner">
                <h2>${esc(greetingText)}</h2>
                <p>${inviteVerb} на наш праздник. ${esc(config.couple.tagline)}</p>
              </div>
            </div>
            <div class="hero-photo-frame">${heroPhoto}</div>
          </div>
        </div>
      </section>`;
  }

  if (sec.type === 'countdown') {
    return `
      <section class="invite-section reveal">
        <div class="container">
          <h2 class="section-title">${esc(sec.title)}</h2>
          ${d.text ? `<p class="section-subtitle">${esc(d.text)}</p>` : ''}
          <div class="countdown-grid" id="countdown">
            <div class="countdown-item"><span class="countdown-num" id="cd-days">00</span><span class="countdown-label">Дней</span></div>
            <div class="countdown-item"><span class="countdown-num" id="cd-hours">00</span><span class="countdown-label">Часов</span></div>
            <div class="countdown-item"><span class="countdown-num" id="cd-mins">00</span><span class="countdown-label">Минут</span></div>
            <div class="countdown-item"><span class="countdown-num" id="cd-secs">00</span><span class="countdown-label">Секунд</span></div>
          </div>
        </div>
      </section>`;
  }

  if (sec.type === 'timing') {
    const items = (d.items || []).map(it => `
      <div class="timeline-item">
        <div class="timeline-time">${esc(it.time)}</div>
        <div>
          <div class="timeline-event">${esc(it.event)}</div>
          <div class="timeline-desc">${esc(it.desc || '')}</div>
        </div>
      </div>`).join('');
    return `
      <section class="invite-section reveal">
        <div class="container">
          <h2 class="section-title">${esc(sec.title)}</h2>
          <div class="timeline">${items}</div>
        </div>
      </section>`;
  }

  if (sec.type === 'location') {
    const secPhoto = renderPhoto(photos.secondary, `${config.couple.name1} и ${config.couple.name2}`);
    return `
      <section class="invite-section reveal">
        <div class="container">
          <h2 class="section-title">${esc(sec.title)}</h2>
          <div class="card-box split-card">
            <div>
              <h3>${esc(d.place || '')}</h3>
              <p>${esc(d.address || '')}</p>
              ${d.note ? `<p style="opacity:0.85;">${esc(d.note)}</p>` : ''}
              ${d.mapUrl ? `<a class="btn" href="${esc(d.mapUrl)}" target="_blank" rel="noopener">${esc(d.mapButton || 'Открыть карту')}</a>` : ''}
            </div>
            <div class="split-card-photo">${secPhoto}</div>
          </div>
        </div>
      </section>`;
  }

  if (sec.type === 'dresscode') {
    const swatches = (d.colors || []).map(c => `<div class="swatch" style="background:${esc(c)}" title="${esc(c)}"></div>`).join('');
    return `
      <section class="invite-section reveal">
        <div class="container">
          <h2 class="section-title">${esc(sec.title)}</h2>
          <div class="card-box">
            <p>${esc(d.text || '')}</p>
            <div class="swatches">${swatches}</div>
          </div>
        </div>
      </section>`;
  }

  if (sec.type === 'rsvp') {
    return renderRsvpSection(sec, config, guest, isPlusOne);
  }

  return `
    <section class="invite-section reveal">
      <div class="container">
        <h2 class="section-title">${esc(sec.title)}</h2>
        <div class="card-box">
          <p style="white-space:pre-line;">${esc(d.text || '')}</p>
          ${d.linkUrl ? `<a class="btn" href="${esc(d.linkUrl)}" target="_blank" rel="noopener">${esc(d.linkLabel || 'Перейти')}</a>` : ''}
        </div>
      </div>
    </section>`;
}

function renderRsvpSection(sec, config, guest, isPlusOne) {
  const globalQuestions = (config.questions || []).map(q => renderField(q, 'g_', false)).join('');
  const customQuestions = (guest && Array.isArray(guest.customQuestions) ? guest.customQuestions : [])
    .map(q => `<div class="custom-q-block"><span class="custom-q-badge">Личный вопрос</span>${renderField({ id: q.id, label: q.label, type: 'text', required: false }, 'c_', true)}</div>`)
    .join('');

  const plusOneHtml = isPlusOne ? `
    <div class="form-group">
      <label class="field-label" for="partner-name">Имя вашего спутника / второй половинки (+1)</label>
      <input type="text" id="partner-name" name="partnerName" placeholder="Введите имя" />
    </div>` : '';

  return `
    <section class="invite-section reveal" id="rsvp">
      <div class="container">
        <h2 class="section-title">${esc(sec.title)}</h2>
        <p class="section-subtitle">${esc((sec.data && sec.data.text) || 'Пожалуйста, заполните анкету ниже.')}</p>
        <div class="card-box" style="text-align:left;">
          <form class="rsvp-form" id="rsvp-form">
            <div class="form-grid-2">
              <div class="form-group">
                <label class="field-label" for="guest-name">Ваше имя ${guest ? '(предзаполнено)' : '*'}</label>
                <input type="text" id="guest-name" name="guestName" value="${guest ? esc(guest.name) : ''}" required />
              </div>
              ${plusOneHtml}
            </div>
            ${globalQuestions}
            ${customQuestions}
            <div style="text-align:center;margin-top:6px;">
              <button type="submit" class="btn" id="rsvp-submit-btn">${esc((sec.data && sec.data.buttonText) || 'Отправить ответ')}</button>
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
    return `
      <div class="form-group">
        <label class="field-label">${esc(q.label)}${q.required ? ' *' : ''}</label>
        <select name="${esc(name)}" ${req}>
          <option value="">Выберите вариант...</option>
          ${opts}
        </select>
      </div>`;
  }
  if (type === 'checkbox') {
    const opts = (q.options || []).map(o => `
      <label class="checkbox-option">
        <input type="checkbox" name="${esc(name)}" value="${esc(o)}" />
        <span>${esc(o)}</span>
      </label>`).join('');
    return `
      <div class="form-group">
        <label class="field-label">${esc(q.label)}</label>
        <div class="checkbox-group">${opts}</div>
      </div>`;
  }
  return `
    <div class="form-group">
      <label class="field-label">${esc(q.label)}${q.required ? ' *' : ''}</label>
      <input type="text" name="${esc(name)}" placeholder="Напишите ваш ответ..." ${req} />
    </div>`;
}

function initCountdown(dateStr) {
  const target = new Date(dateStr).getTime();
  const daysEl = document.getElementById('cd-days');
  if (!daysEl || isNaN(target)) return;

  const update = () => {
    const diff = Math.max(0, target - Date.now());
    document.getElementById('cd-days').textContent = String(Math.floor(diff / 86400000)).padStart(2, '0');
    document.getElementById('cd-hours').textContent = String(Math.floor((diff % 86400000) / 3600000)).padStart(2, '0');
    document.getElementById('cd-mins').textContent = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0');
    document.getElementById('cd-secs').textContent = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0');
  };
  update();
  setInterval(update, 1000);
}

function initRsvpForm(config, guest, isPlusOne) {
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
      guest.customQuestions.forEach(q => {
        answers[`[Личный] ${q.label}`] = fd.get(`c_${q.id}`) || '';
      });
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
        status.textContent = 'Спасибо! Ответ сформирован (укажите Web App URL в admin.html для сохранения в Google Таблицу).';
      } else {
        await fetch(config.gasUrl, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        status.className = 'rsvp-status show';
        status.style.background = '#dcfce7';
        status.style.color = '#166534';
        status.textContent = 'Спасибо! Ваш ответ успешно отправлен. Ждём встречи!';
      }
      form.reset();
    } catch {
      status.className = 'rsvp-status show';
      status.style.background = '#fee2e2';
      status.style.color = '#991b1b';
      status.textContent = 'Произошла ошибка при отправке. Попробуйте ещё раз чуть позже.';
    } finally {
      btn.disabled = false;
      btn.textContent = 'Отправить ответ';
    }
  });
}

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}