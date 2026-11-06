import { SiteMetadata } from '../types/webapp';

export class MetadataService {
  static normalizeUrl(input: string): string {
    let clean = input.trim();
    if (!clean) return '';
    if (!clean.startsWith('http://') && !clean.startsWith('https://')) {
      clean = 'https://' + clean;
    }
    return clean;
  }

  static getDomain(url: string): string {
    try {
      const parsed = new URL(url);
      return parsed.hostname.replace(/^www\./, '');
    } catch {
      return url.split('/')[0] || url;
    }
  }

  static getFallbackFavicon(url: string): string {
    const domain = this.getDomain(url);
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;
  }

  static async inspectUrl(rawUrl: string): Promise<SiteMetadata> {
    const url = this.normalizeUrl(rawUrl);
    const domain = this.getDomain(url);
    const fallbackFavicon = this.getFallbackFavicon(url);

    const defaultTitle = domain.charAt(0).toUpperCase() + domain.slice(1);
    const result: SiteMetadata = {
      url,
      title: defaultTitle,
      iconUrl: fallbackFavicon,
    };

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      const response = await fetch(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        },
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (response.ok) {
        const html = await response.text();

        // 1. Extract <title>
        const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
        if (titleMatch && titleMatch[1]) {
          const rawTitle = titleMatch[1].trim();
          // Clean common title noise like "Example: Home", "Log in / X", etc.
          const cleaned = rawTitle.split(/[-|•–—]/)[0].trim();
          result.title = cleaned.length > 0 && cleaned.length < 35 ? cleaned : defaultTitle;
        }

        // 2. Extract theme-color
        const themeMatch =
          html.match(/<meta[^>]*name=["']theme-color["'][^>]*content=["']([^"']+)["']/i) ||
          html.match(/<meta[^>]*content=["']([^"']+)["'][^>]*name=["']theme-color["']/i);
        if (themeMatch && themeMatch[1]) {
          result.themeColor = themeMatch[1].trim();
        }

        // 3. Extract Apple Touch Icon or standard Icon
        const iconMatch =
          html.match(/<link[^>]*rel=["']apple-touch-icon(?:-precomposed)?["'][^>]*href=["']([^"']+)["']/i) ||
          html.match(/<link[^>]*rel=["']icon["'][^>]*href=["']([^"']+)["']/i);
        if (iconMatch && iconMatch[1]) {
          let href = iconMatch[1].trim();
          if (href.startsWith('//')) {
            href = 'https:' + href;
          } else if (href.startsWith('/')) {
            const base = new URL(url).origin;
            href = base + href;
          } else if (!href.startsWith('http')) {
            const base = new URL(url).origin;
            href = base + '/' + href;
          }
          result.iconUrl = href;
        }
      }
    } catch (e) {
      // In case of CORS or network abort, fallback favicon and domain name remain solid
      console.log('Metadata fetch note:', e);
    }

    return result;
  }
}

