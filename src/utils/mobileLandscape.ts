export interface ViewportSize {
  width: number;
  height: number;
}

/**
 * Returns true when a phone or compact tablet is oriented sideways
 * (landscape aspect ratio with a short vertical viewport).
 */
export function isCompactLandscapeViewport(size: ViewportSize): boolean {
  const { width, height } = size;
  if (!Number.isFinite(width) || !Number.isFinite(height)) return false;
  return width > height && width >= 480 && height <= 560;
}

/**
 * Returns true when the app should present its side-by-side split layout
 * (either desktop >= 1024px or a phone/compact tablet held in landscape).
 */
export function shouldUseLandscapeSplit(size: ViewportSize): boolean {
  return size.width >= 1024 || isCompactLandscapeViewport(size);
}

/**
 * Attempts to enter fullscreen (required by Android Chrome before locking
 * orientation) and lock the screen to landscape. Safely returns whether
 * native hardware orientation lock succeeded without throwing on browsers
 * or iframes that disallow it (e.g. iOS Safari or desktop previews).
 */
export async function requestLandscapeOrientation(): Promise<{
  locked: boolean;
  enteredFullscreen: boolean;
}> {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return { locked: false, enteredFullscreen: false };
  }

  let enteredFullscreen = false;
  const docEl = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void;
  };

  if (!document.fullscreenElement) {
    try {
      if (typeof docEl.requestFullscreen === 'function') {
        await docEl.requestFullscreen();
        enteredFullscreen = Boolean(document.fullscreenElement);
      } else if (typeof docEl.webkitRequestFullscreen === 'function') {
        await docEl.webkitRequestFullscreen();
        enteredFullscreen = true;
      }
    } catch {
      // Fullscreen may be blocked inside embedded frames or unsupported browsers.
    }
  }

  const orientation = window.screen?.orientation as
    | (ScreenOrientation & { lock?: (mode: string) => Promise<void> })
    | undefined;

  if (orientation && typeof orientation.lock === 'function') {
    try {
      await orientation.lock('landscape');
      return { locked: true, enteredFullscreen };
    } catch {
      // Fall back cleanly to the responsive in-app landscape view.
    }
  }

  return { locked: false, enteredFullscreen };
}

/**
 * Unlocks screen orientation and exits fullscreen if it was entered by
 * the landscape toggle.
 */
export async function releaseLandscapeOrientation(exitFullscreen: boolean): Promise<void> {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  const orientation = window.screen?.orientation as
    | (ScreenOrientation & { unlock?: () => void })
    | undefined;

  if (orientation && typeof orientation.unlock === 'function') {
    try {
      orientation.unlock();
    } catch {
      // Safe no-op when not locked.
    }
  }

  if (exitFullscreen && document.fullscreenElement) {
    try {
      if (typeof document.exitFullscreen === 'function') {
        await document.exitFullscreen();
      }
    } catch {
      // Safe no-op.
    }
  }
}
