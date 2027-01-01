/**
 * Consent banner and Google Analytics (ADR-066). In the countries of `mustAskFirst`, and when the
 * country is unknown, nothing is requested from Google before a visitor agrees ("basic" consent
 * mode). Elsewhere analytics runs until the visitor declines. Runs only on the production host, so tests, previews and local
 * builds never count as visits.
 */
import { GA_MEASUREMENT_ID, isMeasurementId, mustAskFirst } from '../analytics/config';
import { buttonClass } from '../components/ui/variants';
import {
  CONSENT_DAYS,
  CONSENT_KEY,
  readConsent,
  reportedLocation,
  reportedReferrer,
  writeConsent,
} from '../lib/consent';
import { CLEARED_EVENT } from '../lib/prefs';
import { TOOL_USED_EVENT } from '../workspace/tool-use';
import { el, storage } from './dom';

type AnalyticsWindow = Window & { dataLayer?: unknown[] } & Record<`ga-disable-${string}`, boolean>;
const win = window as unknown as AnalyticsWindow;
const DISABLE = `ga-disable-${GA_MEASUREMENT_ID}` as const;

const gtag: (...command: unknown[]) => void = function () {
  // Google's script recognises the Arguments object, not an array.
  // eslint-disable-next-line prefer-rest-params
  (win.dataLayer ??= []).push(arguments);
};

let loaded = false;

function start(canonical: string): void {
  win[DISABLE] = false;
  if (loaded) {
    gtag('consent', 'update', { analytics_storage: 'granted' });
    return;
  }
  loaded = true;
  gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'granted',
  });
  gtag('js', new Date());
  gtag('config', GA_MEASUREMENT_ID, {
    page_location: reportedLocation(canonical, window.location.search),
    page_referrer: reportedReferrer(document.referrer, window.location.origin),
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    cookie_expires: CONSENT_DAYS * 86_400,
    cookie_update: false,
    cookie_flags: 'SameSite=Lax;Secure',
  });
  const script = el('script', {
    src: `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`,
  });
  script.async = true;
  document.head.append(script);
}

/** A loaded script cannot be unloaded, but this property stops it from sending or storing anything. */
function stop(): void {
  if (loaded) win[DISABLE] = true;
  const host = window.location.hostname;
  for (const cookie of document.cookie.split('; ')) {
    const name = cookie.split('=')[0] ?? '';
    if (!/^_ga(_|$)/.test(name)) continue;
    for (const domain of ['', `; domain=${host}`])
      document.cookie = `${name}=; path=/; max-age=0${domain}`;
  }
}

/** After the page has loaded, so that analytics never delays a tool. */
function whenLoaded(run: () => void): void {
  if (document.readyState === 'complete') run();
  else window.addEventListener('load', run, { once: true });
}

/** Cloudflare answers this address on our own host with the visitor's country, among other things. */
async function askFirst(): Promise<boolean> {
  try {
    const response = await fetch('/cdn-cgi/trace', { signal: AbortSignal.timeout(5000) });
    return !response.ok || mustAskFirst(await response.text());
  } catch {
    return true;
  }
}

/** Sent on `window` when another tool took over the page without a page load (ADR-073). */
export const TOOL_OPENED_EVENT = 'cdt-tool-opened';

export function initAnalytics(): void {
  const config = document.querySelector<HTMLElement>('[data-analytics]');
  const choices = document.querySelector<HTMLButtonElement>('[data-privacy-choices]');
  if (!config || !choices || !isMeasurementId(GA_MEASUREMENT_ID)) return;
  if (window.location.hostname !== config.dataset.host) return;

  const canonical = config.dataset.canonical; // absent where analytics never runs
  const store = storage();
  const gpc = (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
  let pageChoice: boolean | undefined; // used when the browser refuses to store the answer
  let onByDefault = false; // set where no question is needed
  const consent = () => readConsent(store, Date.now()) ?? pageChoice ?? (onByDefault || undefined);

  const apply = (): void => {
    if (consent() !== true) stop();
    else if (canonical)
      whenLoaded(() => {
        if (consent() === true) start(canonical); // it may have been withdrawn while loading
      });
  };

  let banner: HTMLElement | undefined;
  const close = (): void => {
    if (!banner) return;
    const hadFocus = banner.contains(document.activeElement);
    banner.remove();
    banner = undefined;
    document.documentElement.classList.remove('cdt-consent-open');
    if (hadFocus) choices.focus({ preventScroll: true });
  };
  const answer = (analytics: boolean): void => {
    pageChoice = writeConsent(store, analytics, Date.now()) ? undefined : analytics;
    close();
    apply();
  };

  const open = (asked: boolean): void => {
    close();
    const button = (label: string, analytics: boolean) => {
      const node = el('button', { type: 'button', class: buttonClass('secondary', 'md') }, label);
      node.addEventListener('click', () => answer(analytics));
      return node;
    };
    const current = consent();
    const state = !canonical
      ? 'Analytics never runs on this page. Your choice applies to the rest of the site.'
      : current !== undefined
        ? `Analytics is ${current ? 'on' : 'off'} in this browser.`
        : gpc
          ? 'Your browser asks sites not to share your data, so analytics is off unless you allow it.'
          : undefined;
    banner = el(
      'section',
      { class: 'cdt-consent', 'aria-labelledby': 'cdt-consent-title', tabindex: '-1' },
      el('h2', { id: 'cdt-consent-title' }, 'Allow Google Analytics?'),
      asked && state ? el('p', {}, el('strong', {}, state)) : undefined,
      el(
        'p',
        {},
        'It shows us which pages people use and which tools gave them a result. Google sets cookies and receives the page address, details about your browser and your approximate location. We do not send what you put into a tool. ',
        el('a', { href: '/privacy#google-analytics' }, 'Privacy Policy'),
      ),
      el('div', { class: 'cdt-consent-actions' }, button('Decline', false), button('Allow', true)),
    );
    banner.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && asked) close();
    });
    document.documentElement.classList.add('cdt-consent-open');
    // Before the page content in reading and tab order.
    document.getElementById('main')?.before(banner);
    if (asked) banner.focus();
  };

  window.addEventListener(TOOL_OPENED_EVENT, () => {
    const next = config.dataset.canonical;
    if (!loaded || !next || consent() !== true) return;
    gtag('event', 'page_view', {
      page_location: reportedLocation(next, ''),
      page_title: document.title,
    });
  });

  // The name of the tool and nothing else: the event carries no input, result or file name (ADR-126).
  window.addEventListener(TOOL_USED_EVENT, (e) => {
    const here = config.dataset.canonical;
    if (!loaded || !here || consent() !== true) return;
    gtag('event', 'tool_result', {
      tool: (e as CustomEvent<string>).detail,
      page_location: reportedLocation(here, ''),
    });
  });

  choices.hidden = false;
  choices.addEventListener('click', () => open(true));
  // Clearing the stored data also stops analytics on this page. The next page starts afresh.
  const reset = (): void => {
    pageChoice = undefined;
    onByDefault = false;
    stop();
  };
  window.addEventListener(CLEARED_EVENT, reset);
  window.addEventListener('storage', (e) => {
    if (e.key !== null && e.key !== CONSENT_KEY) return;
    if (readConsent(store, Date.now()) === undefined) return reset();
    close();
    apply();
  });

  if (consent() !== undefined) apply();
  else if (gpc) stop();
  else if (canonical)
    void askFirst().then((ask) => {
      if (consent() !== undefined) return; // answered in the meantime
      onByDefault = !ask;
      apply();
      // Without storage the question would come back on every page.
      if (ask && store && !banner) open(false);
    });
}
