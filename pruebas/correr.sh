#!/bin/sh
# Pruebas de la lógica pura: no necesitan navegador ni base de datos.
#   sh pruebas/correr.sh
cd "$(dirname "$0")" || exit 1
fallo=0
for t in *.test.mjs; do
  echo "== $t"
  node "$t" || fallo=1
done
exit $fallo
