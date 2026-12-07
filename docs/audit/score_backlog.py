"""Reproducible priority scoring for docs/audit/02-improvement-backlog.md.
Each finding: id, title, priority, sub-scores 1-5:
R=security/risk reduction, U=user impact, S=research/societal value, P=performance,
C=commercial value, K=low implementation cost (5=cheapest), F=technical feasibility.
Weighted score (0-100) = (25R + 20U + 15S + 10P + 10C + 10K + 10F) / 5
Run: python3 docs/audit/score_backlog.py
"""
W = dict(R=25, U=20, S=15, P=10, C=10, K=10, F=10)
B = [
 # id, title,                                               R U S P C K F
 ("F01","Self-host D3/topojson; boot has no CDN fallback",    5,4,2,3,1,5,5),
 ("F02","Split monolith into ES modules (no bundler)",        2,1,2,1,2,2,4),
 ("F03","Version/content-hash data files",                    3,2,2,3,1,4,5),
 ("F04","Plate-speed uncertainty; 14 plates lack Euler fit",  3,3,5,1,2,3,4),
 ("F05","WebGL renderer (defer)",                             1,2,1,4,1,1,2),
 ("F06","Units switch skips places starting with 'M'",        2,4,2,1,1,5,5),
 ("F07","Validate deep-link lat/lon/z",                       3,2,1,1,1,5,5),
 ("F08","Dead quick-start code: restore or delete",           1,3,2,1,1,5,5),
 ("F09","Global error handler + boot failure message",        3,4,1,1,1,5,5),
 ("F10","First-visit guided onboarding",                      1,4,3,1,2,3,4),
 ("F11","Time-machine tap identifies past landmass",          1,2,3,1,1,3,4),
 ("F12","Export cross-section/globe as PNG/SVG",              1,3,4,1,3,4,5),
 ("F13","Debounce search / prebuilt index",                   1,2,1,3,1,5,5),
 ("F14","Scheduled data jobs instead of a backend",           4,4,4,1,2,4,5),
 ("F15","Static versioned open-data 'API'",                   1,2,5,1,3,4,4),
 ("F16","Stale 'Erupting now' claim (frozen snapshot)",       5,4,4,1,1,4,5),
 ("F17","M5+ catalogue frozen; schedule refresh",             2,3,3,1,1,4,5),
 ("F18","Reproducible data build (missing scripts, paths)",   4,1,5,1,2,2,3),
 ("F19","Remove unused seafloor_age.webp",                    1,1,1,2,1,5,5),
 ("F20","Data schema validation in CI",                       4,2,3,1,1,4,5),
 ("F21","Split cities.json (411 KB gz at boot)",              1,3,1,4,1,3,4),
 ("F22","Per-file provenance metadata",                       2,1,5,1,2,4,5),
 ("F23","Do NOT add an LLM chatbot now",                      4,2,2,1,1,5,5),
 ("F24","Rule-based 'why here?' explanations",                1,4,4,1,2,3,4),
 ("F25","Agents only as dev-time tooling",                    2,1,1,1,1,3,4),
 ("F26","Add Content-Security-Policy",                        4,1,1,1,1,5,4),
 ("F27","Self-host fonts (GDPR, speed)",                      4,2,1,3,1,5,5),
 ("F28","Lint rule against unescaped innerHTML",              3,1,1,1,1,4,5),
 ("F29","Inline hazard disclaimer on live layers",            4,3,3,1,1,5,5),
 ("F30","Erupting-pulse rAF loop burns CPU",                  1,3,1,5,1,5,5),
 ("F31","Pause spin when globe off-screen",                   1,2,1,4,1,5,5),
 ("F32","Cross-section boundary scan cost (measure)",         1,1,1,3,1,4,4),
 ("F33","Lighter province borders",                           1,2,1,3,1,3,4),
 ("F34","Caching + service worker",                           2,3,3,5,1,3,4),
 ("F35","fetch timeout for data loads",                       2,2,1,2,1,5,5),
 ("F36","Free uptime and data-freshness monitor",             4,2,2,1,1,4,5),
 ("F37","Nightly refresh workflow opening a PR",              4,3,4,1,1,3,4),
 ("F38","Link/attribution checker",                           3,1,2,1,1,4,5),
 ("F39","Citable releases: CITATION.cff + Zenodo DOI",        1,1,5,1,2,5,5),
 ("F40","Public methodology page",                            3,2,5,1,2,3,5),
 ("F41","Permalinks for cross-sections and time",             1,4,4,1,2,4,5),
 ("F42","Cookieless aggregate analytics (owner decision)",    2,2,2,1,5,4,5),
 ("F43","Quake statistics panel (G-R, depth)",                1,2,4,1,2,3,4),
 ("F44","Search combobox ARIA semantics",                     2,3,3,1,1,4,5),
 ("F45","Text alternative for canvas view",                   2,3,4,1,1,3,4),
 ("F46","Unnamed banner button",                              1,1,1,1,1,5,5),
 ("F47","Lint/format tooling without a build step",           2,1,1,1,1,4,5),
 ("F48","CONTRIBUTING + issue templates",                     1,1,3,1,1,5,5),
 ("F49","Automated tests (smoke, regression, unit)",          5,3,2,1,2,3,5),
 ("F50","Visual regression snapshots",                        2,1,1,1,1,3,4),
 ("F51","Cloudflare Pages when traffic or commerce needs it", 3,2,2,3,3,3,4),
 ("F52","Own domain",                                         3,2,2,1,3,4,5),
 ("F53","Bandwidth ceiling vs viral spike",                   4,3,2,3,2,3,4),
 ("F54","Architecture + data-pipeline docs",                  3,1,3,1,1,4,5),
 ("F55","Non-commercial licence blocks monetisation",         5,1,2,1,5,3,3),
 ("F56","Grants/sponsorship compatible with NC status",       2,1,4,1,4,3,3),
 ("F57","Translations for high-hazard regions",               1,4,5,1,3,2,4),
 ("F58","Free teacher pack aligned to standards",             1,4,5,1,4,3,5),
 ("F59","Offline classroom mode (PWA)",                       1,3,4,3,2,3,4),
 ("F60","Link to official national hazard agencies",          3,3,4,1,1,4,5),
]
rows=[]
for fid,t,*s in B:
    d=dict(zip("RUSPCKF",s)); score=sum(W[k]*d[k] for k in W)/5
    rows.append((score,fid,t,s))
rows.sort(key=lambda r:(-r[0],r[1]))
print("| Rank | ID | Finding | R U S P C K F | Score |\n|---|---|---|---|---|")
for i,(sc,fid,t,s) in enumerate(rows,1):
    print(f"| {i} | {fid} | {t} | {' '.join(map(str,s))} | {sc:.0f} |")
