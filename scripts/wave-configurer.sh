#!/bin/bash
# Pose les secrets du paiement Wave de Health-e, SANS rien déployer (porteur, 27-28/11/2026).
#
#   1. WAVE_WEBHOOK_SECRET    (Netlify, site Health-e, production, fonctions) : secret du webhook Wave de Health-e,
#                             tapé en masqué
#   2. HEALTHE_RELAIS_SECRET  (Netlify ET Secret Manager de lmuoff) : secret partagé avec le relais du manuel.
#                             S'il existe déjà dans lmuoff, on reprend CETTE valeur (le relais en ligne l'utilise) ;
#                             sinon il est généré au hasard. Jamais affiché.
#
# Lancer depuis le dossier Health-e :  bash scripts/wave-configurer.sh
# Prérequis : être connecté à Netlify avec le compte de Health-e (npx netlify-cli@23 switch) et à Firebase.
# Les variables Netlify passent par l'API (createEnvVars) puis sont RELUES : ✓ seulement si elles existent vraiment.
# Netlify ne les donne aux fonctions qu'après un nouveau déploiement (à faire seulement sur demande).
set -euo pipefail
cd "$(dirname "$0")/.."

NETLIFY="npx --yes netlify-cli@23"
api() { $NETLIFY api "$1" --data "$2" </dev/null; }
echo "== Paiement Wave de Health-e : pose des secrets (rien n'est déployé) =="

if [ ! -f .netlify/state.json ]; then echo "Ce dossier n'est pas relié au site Netlify de Health-e. Rien n'a été modifié."; exit 1; fi
SID="$(python3 -c 'import json;print(json.load(open(".netlify/state.json"))["siteId"])')"
SITE_JSON="$(api getSite "{\"site_id\":\"$SID\"}" 2>/dev/null || true)"
ACC="$(printf '%s' "$SITE_JSON" | python3 -c 'import json,sys
try: print(json.load(sys.stdin)["account_id"])
except Exception: print("")')"
URL="$(printf '%s' "$SITE_JSON" | python3 -c 'import json,sys
try: print(json.load(sys.stdin).get("url",""))
except Exception: print("")')"
if [ -z "$ACC" ] || [ "$URL" != "https://health-e.sn" ]; then
  echo "Netlify : pas connecté au compte de Health-e. Lance : npx netlify-cli@23 switch   (compte papemoussapml), puis relance."
  exit 1
fi
echo "Netlify : site $URL ✓"

# 1. Secret du webhook
echo
echo "Colle le secret du webhook Wave de Health-e (il commence par wave_sn_WHS_), puis Entrée."
echo "(Rien ne s'affiche pendant que tu colles : c'est normal.)"
read -r -s WHS
echo
WHS="$(printf '%s' "$WHS" | tr -d '[:space:]')"
if ! [[ "$WHS" =~ ^wave_[a-z]{2}_WHS_[A-Za-z0-9]{10,}$ ]]; then
  echo "Ce n'est pas un secret de webhook Wave (format attendu : wave_sn_WHS_…). Rien n'a été modifié."
  exit 1
fi

# 2. Secret du relais : celui de lmuoff s'il existe (le relais déployé l'utilise), sinon un nouveau
TMP="$(mktemp)"; chmod 600 "$TMP"; trap 'rm -f "$TMP"' EXIT
if firebase functions:secrets:access HEALTHE_RELAIS_SECRET --project lmuoff --non-interactive </dev/null > "$TMP" 2>/dev/null && [ -s "$TMP" ]; then
  RELAIS="$(tr -d '[:space:]' < "$TMP")"
  echo "lmuoff : HEALTHE_RELAIS_SECRET existant repris ✓"
  NOUVEAU_RELAIS=0
else
  RELAIS="$(openssl rand -hex 32)"
  NOUVEAU_RELAIS=1
fi

poser_netlify() { # nom valeur
  local corps
  corps="$(K="$1" V="$2" A="$ACC" S="$SID" python3 -c 'import json,os
print(json.dumps({"account_id":os.environ["A"],"site_id":os.environ["S"],"key":os.environ["K"]}))')"
  # Remplace l'ancienne valeur si la variable existe déjà
  api deleteEnvVar "$corps" >/dev/null 2>&1 || true
  corps="$(K="$1" V="$2" A="$ACC" S="$SID" python3 -c 'import json,os
ctx=["dev","branch-deploy","deploy-preview","production","dev-server"]
# Même forme que les secrets déjà acceptés sur ce site (LIVEKIT_API_KEY) : portées builds/functions/runtime,
# une valeur par contexte (offre Netlify : pas de « fonctions seulement » ni de « production seulement »).
print(json.dumps({"account_id":os.environ["A"],"site_id":os.environ["S"],"body":[{"key":os.environ["K"],"scopes":["builds","functions","runtime"],"is_secret":True,"values":[{"context":c,"value":os.environ["V"]} for c in ctx]}]}))')"
  api createEnvVars "$corps" >/dev/null
  # Relecture : la variable doit exister, pour les fonctions, en production
  if K="$1" A="$ACC" S="$SID" python3 -c 'import json,os
print(json.dumps({"account_id":os.environ["A"],"site_id":os.environ["S"],"key":os.environ["K"]}))' | { read -r q; api getEnvVar "$q"; } 2>/dev/null \
     | python3 -c 'import json,sys
v=json.load(sys.stdin)
ok="functions" in v.get("scopes",[]) and any(x.get("context") in ("production","all") for x in v.get("values",[]))
sys.exit(0 if ok else 1)'; then
    echo "  ✓ Netlify : $1"
  else
    echo "  ✗ Netlify : $1 n'a pas été enregistrée. Arrêt."
    exit 1
  fi
}

echo "Netlify (site Health-e, production, fonctions) :"
poser_netlify WAVE_WEBHOOK_SECRET "$WHS"
poser_netlify HEALTHE_RELAIS_SECRET "$RELAIS"

if [ "$NOUVEAU_RELAIS" = "1" ]; then
  echo "Firebase lmuoff (Secret Manager) :"
  printf '%s' "$RELAIS" > "$TMP"
  firebase functions:secrets:set HEALTHE_RELAIS_SECRET --project lmuoff --data-file "$TMP" --non-interactive </dev/null >/dev/null  # pas de --force : il redéploierait
  echo "  ✓ lmuoff : HEALTHE_RELAIS_SECRET (nouveau : le relais devra être redéployé pour le prendre)"
fi

unset WHS RELAIS
echo
echo "C'est posé. Netlify ne le donne aux fonctions qu'après un nouveau déploiement de Health-e (sur ta demande)."
