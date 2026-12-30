(() => {
  const id = 'G-47CXYDLGKJ';
  const key = 'kayano.analytics';
  const disable = 'ga-disable-' + id;
  let choice;
  try {
    choice = localStorage.getItem(key);
  } catch {
    return;
  }

  const current = new URL(location.href);
  const page = new URL(current.origin + current.pathname);
  for (const name of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_id', 'utm_content', 'utm_term']) {
    const value = current.searchParams.get(name);
    if (value && /^[a-z0-9_-]{1,80}$/i.test(value)) page.searchParams.set(name, value);
  }
  const output = document.querySelector('[data-analytics-status]');
  const notice = document.querySelector('[data-analytics-notice]');
  const details = notice?.querySelector('a');
  if (details) {
    const url = new URL(details.href);
    url.search = page.search;
    details.href = url.href;
  }

  function applyChoice() {
    window[disable] = choice !== 'yes';
    if (notice) notice.hidden = choice === 'yes' || choice === 'no';
    if (output) output.textContent = choice === 'yes' ? '計測を許可しています。' : '計測を停止しています。';
    if (choice === 'yes') startAnalytics();
  }

  for (const button of document.querySelectorAll('[data-analytics-choice]')) {
    button.addEventListener('click', () => {
      const next = button.dataset.analyticsChoice;
      try {
        localStorage.setItem(key, next);
      } catch {
        const status = output || notice?.querySelector('[role="status"]');
        if (status) status.textContent = 'このブラウザでは設定を保存できません。';
        if (next === 'yes') return;
      }
      choice = next;
      applyChoice();
    });
  }
  window.addEventListener('storage', event => {
    if (event.key !== key && event.key !== null) return;
    choice = event.newValue;
    applyChoice();
  });
  applyChoice();

  function startAnalytics() {
    if (window[disable] || window.kayanoAnalyticsStarted) return;
    window.kayanoAnalyticsStarted = true;
    const referrer = document.referrer ? new URL(document.referrer).origin : '';

    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    // 014の本編だけで一度登録。未同意時の出発を後から集計しない。
    if (current.origin === 'https://kayanoinubosaki.github.io' &&
        /^\/kayano-game-100\/play\/goldana-hatsumode\/(?:index\.html)?$/.test(current.pathname)) {
      window.addEventListener('goldana:trip-start', () => {
        if (choice !== 'yes' || window[disable]) return;
        try {
          if (localStorage.getItem(key) !== 'yes') return;
          gtag('event', 'goldana_trip_start', {game_id: '014'});
        } catch { /* 保存領域が使えない場合は計測しない */ }
      });
    }
    gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
    gtag('js', new Date());
    gtag('config', id, {
      page_location: page.href,
      page_referrer: referrer,
      cookie_path: '/kayano-game-100/',
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });

    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(script);
  }
})();
