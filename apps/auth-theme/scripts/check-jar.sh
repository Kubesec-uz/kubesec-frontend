#!/bin/sh
# check-jar.sh <jar>: the theme JAR has both themes, Uzbek texts, and no text that names the
# identity server to the user. Needs unzip.
set -eu
jar=${1:?usage: check-jar.sh <jar>}
list=$(unzip -Z1 "$jar")

need() {
  echo "$list" | grep -q "$1" || { echo "missing in the JAR: $1" >&2; exit 1; }
}
need '^theme/kubesec/login/theme.properties$'
need '^theme/kubesec/login/messages/messages_uz.properties$'
need '^theme/kubesec/email/theme.properties$'
need '^theme/kubesec/email/messages/messages_uz.properties$'
need '^theme/kubesec/email/html/email-verification.ftl$'
need '^theme/kubesec/email/html/password-reset.ftl$'
need '^theme/kubesec/email/html/executeActions.ftl$'

# What people read: the message files and the e-mail templates (comment lines are not sent).
for file in $(echo "$list" | grep -E '^theme/kubesec/(login|email)/messages/messages_uz\.properties$|^theme/kubesec/email/(html|text)/.*\.ftl$'); do
  if unzip -p "$jar" "$file" | grep -v '^#' | grep -v '<#--' | grep -qi 'keycloak'; then
    echo "names the identity server: $file" >&2
    exit 1
  fi
done
echo "theme JAR ok: $(echo "$list" | wc -l) files"
