(() => {
  const id = 'G-47CXYDLGKJ';
  const key = 'kayano.analytics';
  let allowed = false;
  try {
    allowed = localStorage.getItem(key) === 'yes';
  } catch {
    // Storage unavailable. Leave analytics disabled.
  }

  const output = document.querySelector('[data-analytics-status]');
  if (output) {
    output.textContent = allowed ? '計測を許可しています。' : '計測を停止しています。';
    for (const button of document.querySelectorAll('[data-analytics-choice]')) {
      button.addEventListener('click', () => {
        try {
          localStorage.setItem(key, button.dataset.analyticsChoice);
          window['ga-disable-' + id] = button.dataset.analyticsChoice !== 'yes';
          location.reload();
        } catch {
          output.textContent = 'このブラウザでは設定を保存できません。';
        }
      });
    }
  }

  if (!allowed || window['ga-disable-' + id] || window.kayanoAnalyticsStarted) return;
  window.kayanoAnalyticsStarted = true;

  const current = new URL(location.href);
  const page = new URL(current.origin + current.pathname);
  for (const name of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_id', 'utm_content', 'utm_term']) {
    const value = current.searchParams.get(name);
    if (value && /^[a-z0-9_-]{1,80}$/i.test(value)) page.searchParams.set(name, value);
  }
  const referrer = document.referrer ? new URL(document.referrer).origin : '';

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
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
})();
