import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

const FORMATOS_PERMITIDOS = ['.png', '.jpg', '.jpeg', '.webp', '.avif', '.bmp', '.tiff'];

async function recorrerDirectorio(dirActual, dirBase, resultados = []) {
  try {
    const entradas = await fs.promises.readdir(dirActual, { withFileTypes: true });

    for (const entrada of entradas) {
      const rutaCompleta = path.join(dirActual, entrada.name);

      if (entrada.isDirectory()) {
        await recorrerDirectorio(rutaCompleta, dirBase, resultados);
      } else if (entrada.isFile()) {
        const ext = path.extname(entrada.name).toLowerCase();
        if (FORMATOS_PERMITIDOS.includes(ext)) {
          try {
            const stats = await fs.promises.stat(rutaCompleta);
            const metadata = await sharp(rutaCompleta).metadata();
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
            });
          } catch (err) {
            console.error(`Error leyendo metadatos de ${rutaCompleta}:`, err.message);
          }
        }
      }
    }
  } catch (error) {
    console.error(`Error accediendo al directorio ${dirActual}:`, error.message);
  }

  return resultados;
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { ruta } = body;

    if (!ruta || typeof ruta !== 'string') {
      return NextResponse.json(
        { error: 'Se requiere una ruta de carpeta válida.' },
        { status: 400 }
      );
    }

    const rutaAbsoluta = path.resolve(ruta.trim());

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
        { error: 'El directorio no existe o no se tienen permisos de lectura.' },
        { status: 404 }
      );
    }

    const imagenesEncontradas = await recorrerDirectorio(rutaAbsoluta, rutaAbsoluta);

    return NextResponse.json({
      success: true,
      total: imagenesEncontradas.length,
      imagenes: imagenesEncontradas,
    });
  } catch (error) {
    console.error('Error en POST /api/escanear:', error);
    return NextResponse.json(
      { error: 'Error interno al escanear la carpeta: ' + error.message },
      { status: 500 }
    );
  }
}
