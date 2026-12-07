# Vendored libraries

Served from this site so the globe still starts when cdnjs or other CDNs are blocked (for example on school networks).
The files are byte-for-byte identical to the npm releases, which match the cdnjs copies the site used before (both checked on 2026-12-07).

| File | Package | npm integrity (tarball) | SHA-256 of file | Licence |
|---|---|---|---|---|
| `d3-7.8.5.min.js` | d3@7.8.5 `dist/d3.min.js` | sha512-JgoahDG51ncUfJu6wX/1vWQEqOflgXyl4MaHqlcSruTez7yhaRKR9i8VjjcQGeS2en/jnFivXuaIMnseMMt0XA== | d6b03aefc9f6c44c7bc78713679c78c295028fa914319119e5cc4b4954855b1c | ISC (`LICENSE-d3.txt`) |
| `topojson-3.0.2.min.js` | topojson@3.0.2 `dist/topojson.min.js` | sha512-u3zeuL6WEVL0dmsRn7uHZKc4Ao4gpW3sORUv+N3ezLTvY3JdCuyg0hvpWiIfFw8p/JwVN++SvAsFgcFEeR15rQ== | b47a003c6a0d761211dbc60797d0d62f37917ddc228241fb38205732b1d78683 | ISC (`LICENSE-topojson.txt`) |

`tools/validate.py` checks these SHA-256 values, so a changed file fails CI.
To upgrade: download the new npm tarball, verify its `dist.integrity`, copy the file, then update this table, `index.html` and `tools/validate.py`.
