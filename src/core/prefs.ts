import { isObject } from './json.ts';

/** The four switches above the page. */
export interface Display {
  readonly pinyin: boolean;
  readonly punctuation: boolean;
  readonly translation: boolean;
  readonly simplified: boolean;
}

/** What is remembered on this device. */
export interface Prefs extends Display {
  /** Has anything ever been selected? The first-run tip goes away for good once it has. */
  readonly tipSeen: boolean;
}

export const DEFAULTS: Prefs = {
  pinyin: true,
  punctuation: true,
  translation: false,
  simplified: false,
  tipSeen: false,
};

/** Reads saved settings. Whatever is missing or damaged takes its default. */
export function readPrefs(saved: string | null): Prefs {
  const raw = parse(saved ?? '{}');
  const flag = (name: keyof Prefs): boolean => {
    const value = isObject(raw) ? raw[name] : undefined;
    return typeof value === 'boolean' ? value : DEFAULTS[name];
  };
  return {
    pinyin: flag('pinyin'),
    punctuation: flag('punctuation'),
    translation: flag('translation'),
    simplified: flag('simplified'),
    tipSeen: flag('tipSeen'),
  };
}

function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
