import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import os from 'os';
import sharp from 'sharp';

const FORMATOS_PERMITIDOS = ['.png', '.jpg', '.jpeg', '.webp', '.avif', '.bmp', '.tiff', '.tif', '.jfif', '.jpe'];

async function recorrerDirectorio(dirActual, dirBase, resultados = [], advertencias = [], estadisticas = { subcarpetas: 0, archivosIgnorados: 0 }, nivelActual = 1, profundidadMaxima = null) {
  try {
    const entradas = await fs.promises.readdir(dirActual, { withFileTypes: true });

    for (const entrada of entradas) {
      const rutaCompleta = path.join(dirActual, entrada.name);

      let esDir = entrada.isDirectory();
      let esArchivo = entrada.isFile();

      // Resolver symlinks con stat si es necesario
      if (entrada.isSymbolicLink() || (!esDir && !esArchivo)) {
        try {
          const statsReal = await fs.promises.stat(rutaCompleta);
          esDir = statsReal.isDirectory();
          esArchivo = statsReal.isFile();
        } catch (err) {
          advertencias.push(`Enlace simbólico roto o inaccesible: ${rutaCompleta}`);
          continue;
        }
      }

      if (esDir) {
        estadisticas.subcarpetas++;
        // Comprobar profundidad máxima si está definida
        if (profundidadMaxima !== null && nivelActual >= profundidadMaxima) {
          // Omitir profundizar más, pero registrar subcarpeta
          continue;
        }
        await recorrerDirectorio(rutaCompleta, dirBase, resultados, advertencias, estadisticas, nivelActual + 1, profundidadMaxima);
      } else if (esArchivo) {
        const ext = path.extname(entrada.name).toLowerCase();
        if (FORMATOS_PERMITIDOS.includes(ext)) {
          try {
            const stats = await fs.promises.stat(rutaCompleta);
            const metadata = await sharp(rutaCompleta, { failOnError: false }).metadata();
            const rutaRelativa = path.relative(dirBase, rutaCompleta);

            resultados.push({
              id: rutaCompleta,
              nombre: entrada.name,
              rutaCompleta,
              rutaRelativa,
              formato: metadata.format || ext.replace('.', ''),
              peso: stats.size,
              ancho: metadata.width || 0,
              alto: metadata.height || 0,
              origen: 'disco',
            });
          } catch (err) {
            advertencias.push(`No se pudieron leer metadatos de ${entrada.name}: ${err.message}`);
          }
        } else {
          estadisticas.archivosIgnorados++;
        }
      }
    }
  } catch (error) {
    advertencias.push(`Error accediendo a la carpeta ${dirActual}: ${error.message}`);
  }

  return { resultados, advertencias, estadisticas };
}

export async function POST(request) {
  try {
    const body = await request.json();
    let { ruta, profundidadMaxima = null } = body;

    if (!ruta || typeof ruta !== 'string') {
      return NextResponse.json(
        { error: 'Se requiere una ruta de carpeta válida.' },
        { status: 400 }
      );
    }

    // Limpiar comillas iniciales/finales y espacios
    ruta = ruta.trim().replace(/^['"]|['"]$/g, '');

    // Expandir tilde (~) si existe
    if (ruta.startsWith('~')) {
      ruta = path.join(os.homedir(), ruta.slice(1));
    }

    const rutaAbsoluta = path.resolve(ruta);

    try {
      const stats = await fs.promises.stat(rutaAbsoluta);
      if (!stats.isDirectory()) {
        return NextResponse.json(
          { error: 'La ruta especificada no corresponde a un directorio válido.' },
          { status: 400 }
        );
      }
    } catch (err) {
      return NextResponse.json(
        { error: `El directorio "${rutaAbsoluta}" no existe o no hay permisos de lectura.` },
        { status: 404 }
      );
    }

    const { resultados, advertencias, estadisticas } = await recorrerDirectorio(
      rutaAbsoluta,
      rutaAbsoluta,
      [],
      [],
      { subcarpetas: 0, archivosIgnorados: 0 },
      1,
      profundidadMaxima
    );

    let mensajeDiagnostico = null;
    if (resultados.length === 0) {
      mensajeDiagnostico = `Directorio válido, pero no se encontraron imágenes soportadas (${FORMATOS_PERMITIDOS.join(', ')}). Subcarpetas exploradas: ${estadisticas.subcarpetas}, Archivos ignorados por formato: ${estadisticas.archivosIgnorados}.`;
    }

    return NextResponse.json({
      success: true,
      total: resultados.length,
      imagenes: resultados,
      advertencias,
      estadisticas,
      mensajeDiagnostico,
    });
  } catch (error) {
    console.error('Error en POST /api/escanear:', error);
    return NextResponse.json(
      { error: 'Error interno al escanear la carpeta: ' + error.message },
      { status: 500 }
    );
  }
}
