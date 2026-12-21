#!/bin/sh
# check-jar.sh <jar>: the theme JAR has both themes, their texts in Uzbek, Russian and English,
# and no text that names the identity server to the user. Needs unzip.
set -eu
jar=${1:?usage: check-jar.sh <jar>}
list=$(unzip -Z1 "$jar")
messages=$(dirname "$0")/../src/email/messages

need() {
  echo "$list" | grep -q "$1" || { echo "missing in the JAR: $1" >&2; exit 1; }
}
need '^theme/kubesec/login/theme.properties$'
need '^theme/kubesec/email/theme.properties$'
for lang in uz ru en; do
  need "^theme/kubesec/login/messages/messages_$lang.properties\$"
  need "^theme/kubesec/email/messages/messages_$lang.properties\$"
done
need '^theme/kubesec/email/html/email-verification.ftl$'
need '^theme/kubesec/email/html/password-reset.ftl$'
need '^theme/kubesec/email/html/executeActions.ftl$'
unzip -p "$jar" theme/kubesec/email/theme.properties | grep -q '^locales=uz,ru,en$' ||
  { echo "the e-mail theme does not offer uz, ru and en" >&2; exit 1; }

# The build writes the e-mail texts again, with \uXXXX escapes (frontend D-19.31): every text of
# the source is there, and the Russian and Uzbek letters came through.
for lang in uz ru en; do
  file=theme/kubesec/email/messages/messages_$lang.properties
  want=$(grep -c '^[A-Za-z]' "$messages/messages_$lang.properties")
  have=$(unzip -p "$jar" "$file" | grep -c '^[A-Za-z]')
  [ "$want" = "$have" ] || { echo "$file: $have texts, the source has $want" >&2; exit 1; }
done
letters() {
  unzip -p "$jar" "theme/kubesec/email/messages/messages_$1.properties" |
    { grep -qiE "\\\\u$2" || grep -qF "$3"; } ||
    { echo "the $1 e-mails lost their letters" >&2; exit 1; }
}
letters ru '04[0-4][0-9a-f]' 'а'
letters uz '02bb' 'ʻ'

# What people read: the message files and the e-mail templates (comment lines are not sent).
for file in $(echo "$list" | grep -E '^theme/kubesec/(login|email)/messages/messages_(uz|ru|en)\.properties$|^theme/kubesec/email/(html|text)/.*\.ftl$'); do
  if unzip -p "$jar" "$file" | grep -v '^#' | grep -v '<#--' | grep -qi 'keycloak'; then
    echo "names the identity server: $file" >&2
    exit 1
  fi
done
echo "theme JAR ok: $(echo "$list" | wc -l) files"
