# clawed-temp

Temporary working copy of the Clawed Club draft site (the `draft/` folder of the main Clawed Club repo).
Not the live site: that's theclawed.club. Search engines are told to stay out (`robots.txt`).

Hand-built HTML / CSS / vanilla JS. No build step. Serve the folder:

```bash
python -m http.server 8777
```

## Pages

| File | What it is |
|---|---|
| `index.html` | Home |
| `juniors.html`, `main.html`, `adults.html` | The three groups (apply forms locked for now) |
| `privacy.html`, `code-of-conduct-*.html` | Draft documents, marked NOT FINAL |
| `gremlin.html` | Preview of the gremlin sprite |

## The gremlin

`gremlin.js` is generated. To change him, edit `gremlin-src/clean.py` (pixel edits) or
`gremlin-src/gremlin.template.js` (shading, colours), then run `python gremlin-src/build.py`.
