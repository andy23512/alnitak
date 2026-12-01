import { TestBed } from '@angular/core/testing';
import { TranslateService } from '@ngx-translate/core';
import { UiLanguage } from '../models/language-setting.models';
import { LanguageSettingStore } from './language-setting.store';
import { prefixStorageKey } from '../utils/store.utils';

describe('LanguageSettingStore', () => {
  let use: jasmine.Spy;

  function create(browserLanguage: string | undefined, keepStorage = false) {
    TestBed.resetTestingModule();
    if (!keepStorage) {
      localStorage.clear();
    }
    use = jasmine.createSpy('use');
    TestBed.configureTestingModule({
      providers: [
        {
          provide: TranslateService,
          useValue: { getBrowserCultureLang: () => browserLanguage, use },
        },
      ],
    });
    const store = TestBed.inject(LanguageSettingStore);
    TestBed.tick();
    return store;
  }

  beforeEach(() => localStorage.clear());

  describe('first language', () => {
    it('follows the browser language when it is supported', () => {
      expect(create('zh-TW').uiLanguage()).toBe(UiLanguage.ZH_TW);
      expect(create('ja').uiLanguage()).toBe(UiLanguage.JA);
      expect(create('en').uiLanguage()).toBe(UiLanguage.EN);
    });

    it('accepts the regional Japanese codes (ja-JP, ja_JP)', () => {
      expect(create('ja-JP').uiLanguage()).toBe(UiLanguage.JA);
      expect(create('ja_JP').uiLanguage()).toBe(UiLanguage.JA);
      expect(create('JA-jp').uiLanguage()).toBe(UiLanguage.JA);
    });

    it('maps the Traditional Chinese codes to zh-TW (zh, zh-Hant, zh-Hant-TW, zh-HK, zh-MO)', () => {
      for (const code of [
        'zh',
        'zh-Hant',
        'zh-Hant-TW',
        'zh-HK',
        'zh-MO',
        'zh_TW',
      ]) {
        expect(create(code).uiLanguage()).toBe(UiLanguage.ZH_TW);
      }
    });

    it('uses English for Simplified Chinese (zh-CN, zh-Hans, zh-SG)', () => {
      for (const code of ['zh-CN', 'zh-Hans', 'zh-Hans-CN', 'zh-SG']) {
        expect(create(code).uiLanguage()).toBe(UiLanguage.EN);
      }
    });

    it('uses English when the browser language is not supported', () => {
      expect(create('fr').uiLanguage()).toBe(UiLanguage.EN);
      expect(create('en-US').uiLanguage()).toBe(UiLanguage.EN);
    });

    it('uses English when the browser language is unknown', () => {
      expect(create(undefined).uiLanguage()).toBe(UiLanguage.EN);
    });
  });

  describe('switching the page language', () => {
    it('applies the first language straight away', () => {
      create('zh-TW');
      expect(use).toHaveBeenCalledWith('zh-TW');
    });

    it('applies a language that is set later', () => {
      const store = create('en');
      use.calls.reset();
      store.set('uiLanguage', UiLanguage.JA);
      TestBed.tick();
      expect(use).toHaveBeenCalledOnceWith('ja');
    });
  });

  describe('local storage', () => {
    it('saves the chosen language', () => {
      const store = create('en');
      store.set('uiLanguage', UiLanguage.ZH_TW);
      TestBed.tick();
      expect(
        JSON.parse(localStorage.getItem(prefixStorageKey('languageSetting'))!),
      ).toEqual({
        uiLanguage: 'zh-TW',
      });
    });

    it('prefers the saved language over the browser language', () => {
      localStorage.setItem(
        prefixStorageKey('languageSetting'),
        JSON.stringify({ uiLanguage: 'ja' }),
      );
      expect(create('zh-TW', true).uiLanguage()).toBe(UiLanguage.JA);
    });

    it('reads Japanese saved as "jp" (the old code) as "ja"', () => {
      localStorage.setItem(
        prefixStorageKey('languageSetting'),
        JSON.stringify({ uiLanguage: 'jp' }),
      );
      expect(create('en', true).uiLanguage()).toBe(UiLanguage.JA);
    });
  });
});
