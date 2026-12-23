#!/bin/bash

# Script para iniciar AssetSlim en entorno local
# Si cierras esta terminal, el servidor se detendrá.

echo "=========================================="
echo "      Iniciando AssetSlim (v0.0.1)        "
echo "=========================================="
echo "Abriendo servidor local en http://localhost:3000 ..."
echo "Presiona Ctrl+C para detener la aplicación."
echo ""

# Iniciar el servidor local
npm run dev
