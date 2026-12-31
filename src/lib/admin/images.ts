import imageHosts from '../imageHosts.json';

// True only for values next/image can render with the settings in next.config.ts.
export const isAllowedImageSrc = (src: string): boolean => {
  // Backslashes and control characters are rewritten by URL parsers ("/\\host" -> "//host").
  if (/[\\\u0000-\u001f\u007f]/.test(src) || src !== src.trim()) return false;

  try {
    encodeURIComponent(src); // throws on malformed characters, as next/image would
    if (src.startsWith('/')) {
      // "//host" is protocol-relative; query strings need images.localPatterns.
      return !src.startsWith('//') && !src.includes('?');
    }
    const url = new URL(src);
    return imageHosts.some(
      (host) =>
        url.protocol === `${host.protocol}:` &&
        url.hostname === host.hostname &&
        url.port === host.port
    );
  } catch {
    return false;
  }
};

export const allowedImageHosts = imageHosts.map((host) => host.hostname);
