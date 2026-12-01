type DemoVideo = {
  provider: 'youtube' | 'vimeo' | 'mp4';
  src: string;
};

export function teacherDemoVideo(value: string | undefined, page: URL): DemoVideo | undefined {
  if (!value?.trim()) return;
  let url: URL;
  try {
    url = new URL(value.trim(), page);
  } catch {
    return;
  }
  if (url.username || url.password) return;
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && url.origin === page.origin)) return;

  const host = url.hostname.replace(/^(www|m)\./, '');
  if (host === 'youtu.be' || host === 'youtube.com' || host === 'youtube-nocookie.com') {
    let id: string | null | undefined;
    if (host === 'youtu.be') {
      id = url.pathname.slice(1).replace(/\/$/, '');
    } else if (url.pathname === '/watch') {
      id = url.searchParams.get('v');
    } else {
      id = url.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]+)\/?$/)?.[1];
    }
    if (!id || !/^[\w-]{11}$/.test(id)) return;
    return { provider: 'youtube', src: `https://www.youtube-nocookie.com/embed/${id}?playsinline=1&cc_load_policy=1&cc_lang_pref=he` };
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const match = url.pathname.match(/^\/(?:video\/|channels\/[\w-]+\/|groups\/[\w-]+\/videos\/|showcase\/\d+\/video\/)?(\d+)(?:\/([a-z0-9]+))?\/?$/i);
    if (!match) return;
    const embed = new URL(`https://player.vimeo.com/video/${match[1]}?dnt=1&texttrack=he`);
    const privacyHash = match[2] || url.searchParams.get('h');
    if (privacyHash && /^[a-z0-9]+$/i.test(privacyHash)) embed.searchParams.set('h', privacyHash);
    return { provider: 'vimeo', src: embed.href };
  }
  if (/\.mp4$/i.test(url.pathname)) {
    // A preview may use a different browser origin from the SSR adapter's origin.
    const sameOriginPath = url.origin === page.origin && !url.pathname.startsWith('//');
    const src = sameOriginPath ? url.pathname + url.search + url.hash : url.href;
    return { provider: 'mp4', src };
  }
}

// Native MP4 needs a real captions track. Embedded players track their Hebrew
// captions themselves, once the publisher confirms that track is available.
export function teacherDemoCaptions(value: string | undefined, page: URL): string | undefined {
  if (!value) return;
  try {
    const url = new URL(value, page);
    if (url.origin === page.origin && !url.username && !url.password
      && !url.pathname.startsWith('//') && /\.vtt$/i.test(url.pathname)) return url.pathname + url.search;
  } catch { /* Missing or invalid captions keep the public PDF available. */ }
}
