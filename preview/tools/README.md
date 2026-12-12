Swamini Vato preview build (not linked from the live app).

- `build_sv.py RTFDIR ../sv` converts the 16 prakaran RTF files into `sv/sv-NN.json` + `sv/index.json`.
  Gujarati text in the RTFs is Unicode; Sanskrit verses were typed in the old Shree-Lipi SHREE-SAN7 font,
  converted to Unicode Devanagari by `shree.py` (mapping worked out from known verses).
  Footnote numbers glued to words (no footnote text in the source) are removed.
- `make_preview.py REPO` regenerates `preview/index.html, app.js, sw.js, manifest` from the live files,
  adding the Swamini Vato section. Preview keeps its own reading data (pv.* keys), has sync and usage
  counts off, and its service worker only touches `hpa-preview-*` caches.
