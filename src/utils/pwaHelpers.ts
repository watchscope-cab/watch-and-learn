export type AppPlatform = 'windows' | 'android' | 'ios' | 'desktop';

export function detectAppPlatform(userAgent: string): AppPlatform {
  const ua = String(userAgent || '').toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  if (/android/.test(ua)) return 'android';
  if (/windows|win32|win64/.test(ua)) return 'windows';
  return 'desktop';
}

export function isRunningStandalone(
  matchMediaStandalone: boolean,
  navigatorStandalone?: boolean,
): boolean {
  return Boolean(matchMediaStandalone || navigatorStandalone === true);
}
