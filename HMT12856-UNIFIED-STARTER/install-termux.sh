#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
ROOT="${1:-$HOME/r}"
cd "$ROOT"
[ -d .git ] || { echo "خطا: مسیر مخزن Git پیدا نشد: $ROOT"; exit 1; }
STAMP="$(date +%Y%m%d-%H%M%S)"
BACKUP="../HMT-backup-$STAMP"
mkdir -p "$BACKUP"
cp -a . "$BACKUP/repository-copy" 2>/dev/null || true
mkdir -p assets/css assets/js
cp "$(dirname "$0")/assets/css/hmt-unified.css" assets/css/
cp "$(dirname "$0")/assets/js/hmt-unified.js" assets/js/
python - <<'PY'
from pathlib import Path
import re, json
root=Path(".")
preserve={"index.html","offline.html"}
preserve_dirs={"widget"}
changed=[]
catalog=[]
for p in root.rglob("*.html"):
    rel=p.as_posix()
    if any(part in preserve_dirs for part in p.parts) or rel in preserve:
        continue
    if rel.startswith((".git/","node_modules/")): continue
    s=p.read_text(encoding="utf-8",errors="replace")
    if "/assets/js/hmt-unified.js" not in s:
        tag='<script src="/assets/js/hmt-unified.js" defer></script>'
        if "</body>" in s: s=s.replace("</body>",tag+"\n</body>")
        else: s += "\n"+tag+"\n"
        p.write_text(s,encoding="utf-8")
        changed.append(rel)
    title=re.search(r"<title[^>]*>(.*?)</title>",s,re.I|re.S)
    label=re.sub(r"\s+"," ",title.group(1)).strip() if title else p.stem.replace("-"," ").title()
    if rel not in ("index.html","dashboard.html"):
        url="/"+rel
        catalog.append([label[:48],url])
Path("data/hmt-page-catalog.json").parent.mkdir(exist_ok=True)
Path("data/hmt-page-catalog.json").write_text(json.dumps(catalog,ensure_ascii=False,indent=2),encoding="utf-8")
print("HTML pages linked to shared shell:",len(changed))
print("Navigation catalog entries:",len(catalog))
print("Preserved entry gate and standalone widget.")
PY
cat > HMT-UNIFIED-DEPLOY-NOTES.txt <<'EOF'
HMT12856 — Unified Shell Starter
- Original index/sakan entry and standalone /widget/ are intentionally excluded.
- This package adds a shared visual shell to other HTML pages.
- It does NOT claim to have audited or removed server-side role checks.
- Owner settings must remain protected.
- Review API authorization, Cloudflare bindings, and each page's internal navigation before public deployment.
- Check `git diff --check`, run project tests, then commit and push.
EOF
git diff --check
echo
echo "تغییرات آماده‌اند. مرور کن:"
git status --short
echo
echo "پشتیبان: $BACKUP"
echo "برای انتشار، پس از بررسی:"
echo "git add . && git commit -m 'Add unified HMT shell' && git push"
