import { useCallback, useEffect, useState } from 'react';

interface TelegramWebApp {
  ready: () => void;
  expand: () => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  disableVerticalSwipes?: () => void;
  openTelegramLink?: (url: string) => void;
  openLink?: (url: string) => void;
  colorScheme?: 'light' | 'dark';
  platform?: string;
  HapticFeedback?: {
    impactOccurred: (style: 'light' | 'medium' | 'heavy') => void;
  };
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebApp;
    };
  }
}

export function useTelegramMiniApp(isDark: boolean) {
  const [isInsideTelegram, setIsInsideTelegram] = useState(false);

  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    if (!tg || !tg.platform || tg.platform === 'unknown') {
      return;
    }

    setIsInsideTelegram(true);
    try {
      tg.ready();
      tg.expand();
      tg.disableVerticalSwipes?.();
    } catch {
      // safe no-op outside full Telegram client
    }
  }, []);

  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    if (!tg || !tg.platform || tg.platform === 'unknown') {
      return;
    }

    const color = isDark ? '#0f1216' : '#f5f2ec';
    try {
      tg.setHeaderColor?.(color);
      tg.setBackgroundColor?.(color);
    } catch {
      // safe no-op
    }
  }, [isDark]);

  const openTelegramUrl = useCallback((url: string) => {
    const tg = window.Telegram?.WebApp;
    if (tg && tg.platform && tg.platform !== 'unknown' && url.startsWith('https://t.me/')) {
      try {
        tg.openTelegramLink?.(url);
        return true;
      } catch {
        // fallback below
      }
    }
    return false;
  }, []);

  const hapticLight = useCallback(() => {
    try {
      window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('light');
    } catch {
      // safe no-op
    }
  }, []);

  return { isInsideTelegram, openTelegramUrl, hapticLight };
}
