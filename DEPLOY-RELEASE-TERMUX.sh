#!/usr/bin/env bash
set -Eeuo pipefail

REPO="$HOME/HMT-RELEASE-WORK"
ZIP="$HOME/storage/downloads/HMT12856-PUBLIC-REBUILD-V10.3-CANDIDATE.zip"
BRANCH="release/hmt-public-v10-2"
REMOTE="https://github.com/Hemmati149/HMT.git"

fail(){ printf '\n[STOP] %s\n' "$1" >&2; exit 1; }
[[ -d "$REPO/.git" ]] || fail "مخزن محلی پیدا نشد: $REPO"
[[ -f "$ZIP" ]] || fail "فایل ZIP در Downloads پیدا نشد: $ZIP"
command -v git >/dev/null 2>&1 || fail "git نصب نیست"
command -v unzip >/dev/null 2>&1 || fail "unzip نصب نیست"

cd "$REPO"
[[ "$(git remote get-url origin)" == "$REMOTE" ]] || fail "مخزن origin با HMT/Hemmati149 تطبیق ندارد؛ هیچ فایلی تغییر نکرد."
[[ "$(git branch --show-current)" == "$BRANCH" ]] || fail "ابتدا شاخهٔ $BRANCH را انتخاب کن؛ main هرگز هدف این اسکریپت نیست."
[[ -z "$(git status --porcelain)" ]] || fail "Working tree پاک نیست؛ برای جلوگیری از حذف تغییرات، اجرا متوقف شد."

git fetch origin
read -r AHEAD BEHIND < <(git rev-list --left-right --count "HEAD...origin/$BRANCH")
[[ "$AHEAD" == "0" && "$BEHIND" == "0" ]] || fail "شاخهٔ محلی و remote همگام نیستند (ahead=$AHEAD, behind=$BEHIND). ابتدا اختلاف را بررسی کن."

printf '\n[1/4] جایگزینی فایل‌ها از بستهٔ تأییدشده…\n'
unzip -oq "$ZIP" -d "$REPO"
printf '\n[2/4] اجرای آزمون کامل…\n'
npm run test:all
printf '\n[3/4] کنترل whitespace و ثبت تغییرات…\n'
git diff --check
git add -A
if ! git diff --cached --quiet; then
  git commit -m "HMT public release V10.3 candidate"
else
  printf 'هیچ تغییر جدیدی برای ثبت وجود ندارد.\n'
fi
printf '\n[4/4] ارسال فقط به شاخهٔ آزمایشی…\n'
git push -u origin "$BRANCH"
printf '\nانجام شد. شاخهٔ main تغییر نکرد.\n'
printf 'اگر Cloudflare Pages به Git متصل و Preview فعال باشد، انتشار آزمایشی این شاخه ساخته می‌شود.\n'
printf 'قبل از انتقال به Production، /api/status و /api/ticker و صفحات اصلی را بررسی کن.\n'
