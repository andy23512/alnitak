import {
  withDevtools,
  withStorageSync,
} from '@angular-architects/ngrx-toolkit';
import { effect, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withHooks,
  withMethods,
  withState,
} from '@ngrx/signals';
import { TranslateService } from '@ngx-translate/core';
import {
  LanguageSetting,
  SUPPORTED_LANGUAGES,
  UiLanguage,
} from '../models/language-setting.models';
import { prefixStorageKey } from '../utils/store.utils';

/** Maps browser languages such as "ja-JP" or "zh-Hant-TW" to a supported language. */
export function detectUiLanguage(browserLang: string | undefined): UiLanguage {
  const detected = browserLang as UiLanguage | undefined;
  if (detected && SUPPORTED_LANGUAGES.includes(detected)) {
    return detected;
  }
  const lower = browserLang?.toLowerCase() ?? '';
  const primary = lower.split(/[-_]/)[0];
  if (primary === 'ja') {
    // Browsers also report Japanese as "ja-JP".
    return UiLanguage.JA;
  }
  if (primary === 'zh') {
    // Simplified Chinese is not offered, so it falls back to English.
    return /^zh[-_](cn|sg|hans)/.test(lower) ? UiLanguage.EN : UiLanguage.ZH_TW;
  }
  return UiLanguage.EN;
}

function getInitialLanguageSetting(): LanguageSetting {
  const translateService = inject(TranslateService);
  return {
    uiLanguage: detectUiLanguage(translateService.getBrowserCultureLang()),
  };
}

export const LanguageSettingStore = signalStore(
  { providedIn: 'root', protectedState: false },
  withDevtools('languageSetting'),
  withStorageSync({
    key: prefixStorageKey('languageSetting'),
    parse(stateString: string) {
      const saved = JSON.parse(stateString);
      // Japanese used to be saved as "jp".
      if (saved?.uiLanguage === 'jp') {
        saved.uiLanguage = UiLanguage.JA;
      }
      return { ...getInitialLanguageSetting(), ...saved };
    },
  }),
  withState(() => getInitialLanguageSetting()),
  withMethods((store) => ({
    set<K extends keyof LanguageSetting>(key: K, value: LanguageSetting[K]) {
      patchState(store, (state) => ({
        ...state,
        [key]: value,
      }));
    },
  })),
  withHooks({
    onInit(store) {
      const translateService = inject(TranslateService);
      effect(() => {
        translateService.use(store.uiLanguage());
      });
    },
  }),
);
