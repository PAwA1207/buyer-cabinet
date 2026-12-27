#!/bin/sh
# /usr/local/bin/receive-buyer-cabinet
# Единственная команда, доступная ключу выкладки: принимает tar.gz сборки из stdin,
# распаковывает в новую папку и одним переименованием переключает на неё сайт.
set -eu
umask 022
base=/var/www/buyer-cabinet
release="$base/releases/$(date -u +%Y%m%d%H%M%S)-$$"

mkdir "$release"
trap 'rm -rf "$release"' EXIT
head -c 20000000 | tar -xz --no-same-owner --no-same-permissions -C "$release"
test -s "$release/index.html"

ln -s "$release" "$base/next-$$"
mv -T "$base/next-$$" "$base/current"
trap - EXIT

# Для отката храним три последние версии
ls -1d "$base"/releases/* | sort -r | tail -n +4 | xargs -r rm -rf --
echo "Опубликовано: $(basename "$release")"
