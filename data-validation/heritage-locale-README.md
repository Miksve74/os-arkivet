# Forgotten Olympic events: Swedish and English presentation

The 173 authored Swedish article elements of `public/udda-os-grenar.html` are unchanged, including all historical result tables, source citations, image paths, and audit metadata. The locale is chosen using the same `i18n.mjs` preference as the main app. Only the English presentation loads `heritage-en.mjs`.

The English dictionary is based on offline Swedish-to-English translation with the QuickMT Swedish-English model (CC BY 4.0, https://huggingface.co/quickmt/quickmt-sv-en, revision 0515b28) and Helsinki-NLP OPUS-MT Swedish-English (Apache 2.0, https://huggingface.co/Helsinki-NLP/opus-mt-sv-en; CTranslate2 int8 conversion by Skaldrim, https://huggingface.co/skaldrim/opus-mt-sv-en-ct2-int8). Model weights are not distributed in the site and no text was sent to an external translation service. The translation output was reviewed with a curated set of event titles, sport terminology, navigation labels, archive image attribution, numerical and date checks, negation checks and spot checks of article prose. Original proper names and result values in tables are retained; only known textual labels and context are translated. The Swedish source remains the authoritative source. English wording can be refined further without affecting results.

The English display layer preserves source title and year text, original season/type/sport filter values, the Swedish localStorage bookmark key and the original medal timeline calculation before translating the rendered DOM. The archive lookup retains the existing corrected-data bridge and passes the language choice to the iframe; returned competitor names are explicitly exempted from translation. The English dictionary is not preloaded on the home page or in Swedish.

## Verification

- `node data-validation/test_odd_archive.cjs` (173 articles, 30 edition years, 34 Swedish medal articles and 92 sports medal results)
- `node data-validation/test-heritage-illustrations.cjs` (all 173 illustration mappings unchanged)
- `node data-validation/medal-headings.test.mjs`
- `python3 data-validation/heritage-locale-browser.py` against a local public directory server; set `HERITAGE_URL` and `CHROMIUM_PATH` as required. Tested real page at 1280 and 390 CSS pixels, both languages, unchanged 173 article scope and medal snapshots, search, filters, bookmark persistence, image credits, timelines, medal views, and narrow viewport. Archive expansion test uses a mock bridge solely to verify display and name preservation, not to attest underlying results.
- All existing Swedish article elements compared byte-for-byte before and after the edit. The live production build requires separate validation against the full pinned results dataset.
