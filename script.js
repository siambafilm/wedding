(async function () {
  const root = document.getElementById('invite-root');
  const topDeco = document.getElementById('top-deco');
  const footer = document.getElementById('invite-footer');

  let config;
  try {
    const res = await fetch('data.json?_=' + Date.now());
    config = await res.json();
  } catch (e) {
    root.innerHTML = '<div style="text-align:center;padding:80px 20px;">Не удалось загрузить <code>data.json</code>. Убедитесь, что сайт открыт через локальный или веб-сервер (например, GitHub Pages).</div>';
    return;
  }

  // Применяем тему
  const theme = config.theme || 'lavender';
  document.body.setAttribute('data-theme', theme);
  document.title = `${config.couple.name1} & ${config.couple.name2} — Приглашение на свадьбу`;

  // Бегущая строка для темы Bold Pop
  if (theme === 'pop') {
    const phrase = `${config.couple.name1} + ${config.couple.name2} • ${config.couple.displayDate} • Любовь спасёт мир • `;
    topDeco.innerHTML = `<div class="marquee-strip"><div class="marquee-track">${phrase.repeat(8)}</div></div>`;
  } else {
    topDeco.innerHTML = '';
  }

  // Определяем гостя по ?id=...
  const params = new URLSearchParams(window.location.search);
  const guestId = params.get('id');
  const guest = guestId ? (config.guests || []).find(g => g.id === guestId) : null;
  const isPlusOne = guest ? Boolean(guest.plusOne) : false;

  const greetingText = guest
    ? (guest.greeting || (isPlusOne ? `Дорогие ${guest.name}!` : `Дорогой(ая) ${guest.name}!`))
    : 'Дорогие родные и друзья!';

  const inviteVerb = guest && !isPlusOne ? 'Приглашаем тебя' : 'Приглашаем вас';

  // Рендерим секции по порядку
  const sectionsHtml = (config.sections || [])
    .filter(s => s.enabled !== false)
    .map(sec => renderSection(sec, config, theme, greetingText, inviteVerb, guest, isPlusOne))
    .join('');

  root.innerHTML = sectionsHtml;
  footer.innerHTML = `С любовью, ${config.couple.name1} и ${config.couple.name2} · ${config.couple.displayDate}`;

  // Анимация появления при скролле
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

  // Запуск таймера
  initCountdown(config.weddingDate);

  // Обработка формы RSVP
  initRsvpForm(config, guest, isPlusOne);
})();

function renderSection(sec, config, theme, greetingText, inviteVerb, guest, isPlusOne) {
  const d = sec.data || {};

  if (sec.type === 'hero') {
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
              <p style="font-size:1.15rem;font-weight:600;margin-bottom:8px;">${esc(greetingText)}</p>
              <p style="max-width:460px;line-height:1.65;">${inviteVerb} разделить этот особенный день. ${esc(config.couple.tagline)}</p>
            </div>
            <div class="hero-deco-col">
              <svg viewBox="0 0 220 340" width="210" fill="none" stroke="#8ea88a" stroke-width="1.8">
                <path d="M110 320 C110 250, 95 200, 110 120" />
                <path d="M110 260 C70 230, 50 185, 65 150 C90 170, 105 215, 110 260Z" fill="#dce7d9" stroke="#7d9679"/>
                <path d="M110 230 C150 205, 175 160, 155 125 C130 148, 115 190, 110 230Z" fill="#e9f0e7" stroke="#7d9679"/>
                <path d="M110 125 C65 110, 55 55, 110 28 C165 55, 155 110, 110 125Z" fill="#ffffff" stroke="#7d9679"/>
                <path d="M110 112 L110 62" stroke="#d5c182" stroke-width="3" stroke-linecap="round"/>
              </svg>
              <p style="margin-top:16px;font-family:'Cormorant Garamond',serif;font-size:1.2rem;color:#5f785c;letter-spacing:0.08em;">SAVE THE DATE</p>
            </div>
          </div>
        </section>`;
    }

    const heartSvg = theme === 'pop'
      ? `<svg class="pop-heart" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`
      : '';

    return `
      <section class="hero-section">
        <div class="hero-card reveal visible">
          <p style="text-transform:uppercase;letter-spacing:0.18em;font-size:0.8rem;opacity:0.75;margin-bottom:8px;">${esc(d.subtitle || 'Приглашение на свадьбу')}</p>
          <h1 class="couple-names">${esc(config.couple.name1)}<span class="couple-amp">${theme === 'lavender' ? 'и' : '&amp;'}</span>${esc(config.couple.name2)}</h1>
          ${heartSvg}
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
    return `
      <section class="invite-section reveal">
        <div class="container">
          <h2 class="section-title">${esc(sec.title)}</h2>
          <div class="card-box">
            <h3>${esc(d.place || '')}</h3>
            <p>${esc(d.address || '')}</p>
            ${d.note ? `<p style="opacity:0.8;">${esc(d.note)}</p>` : ''}
            ${d.mapUrl ? `<a class="btn" href="${esc(d.mapUrl)}" target="_blank" rel="noopener">${esc(d.mapButton || 'Открыть карту')}</a>` : ''}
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

  // Универсальный блок для дополнительных и пользовательских секций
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
  const globalQuestions = (config.questions || []).map(q => renderField(q, 'g_')).join('');
  const customQuestions = (guest && Array.isArray(guest.customQuestions) ? guest.customQuestions : [])
    .map(q => `<div class="custom-q-block"><span class="custom-q-badge">Личный вопрос</span>${renderField(q, 'c_')}</div>`)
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
            <div class="form-group">
              <label class="field-label" for="guest-name">Ваше имя ${guest ? '(предзаполнено)' : '*'}</label>
              <input type="text" id="guest-name" name="guestName" value="${guest ? esc(guest.name) : ''}" required />
            </div>
            ${plusOneHtml}
            ${globalQuestions}
            ${customQuestions}
            <div style="text-align:center;margin-top:8px;">
              <button type="submit" class="btn" id="rsvp-submit-btn">${esc((sec.data && sec.data.buttonText) || 'Отправить ответ')}</button>
            </div>
            <div class="rsvp-status" id="rsvp-status"></div>
          </form>
        </div>
      </div>
    </section>`;
}

function renderField(q, prefix) {
  const name = `${prefix}${q.id}`;
  const req = q.required ? 'required' : '';
  if (q.type === 'select') {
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
  if (q.type === 'checkbox') {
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
      <input type="text" name="${esc(name)}" placeholder="Ваш ответ" ${req} />
    </div>`;
}

function initCountdown(dateStr) {
  const target = new Date(dateStr).getTime();
  const daysEl = document.getElementById('cd-days');
  if (!daysEl || isNaN(target)) return;

  const update = () => {
    const diff = Math.max(0, target - Date.now());
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    document.getElementById('cd-days').textContent = String(d).padStart(2, '0');
    document.getElementById('cd-hours').textContent = String(h).padStart(2, '0');
    document.getElementById('cd-mins').textContent = String(m).padStart(2, '0');
    document.getElementById('cd-secs').textContent = String(s).padStart(2, '0');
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
        status.textContent = 'Спасибо! Ответ сформирован (укажите Web App URL в admin.html, чтобы сохранять ответы в Google Таблицу).';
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
    } catch (err) {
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