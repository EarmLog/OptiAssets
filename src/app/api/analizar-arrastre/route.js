import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import os from 'os';
import crypto from 'crypto';
import sharp from 'sharp';

const FORMATOS_PERMITIDOS = ['.png', '.jpg', '.jpeg', '.webp', '.avif', '.bmp', '.tiff', '.tif', '.jfif', '.jpe'];

export async function POST(request) {
  try {
    const formData = await request.formData();
    const archivos = formData.getAll('archivos');
    const rutasJson = formData.get('rutasRelativas');

    if (!archivos || archivos.length === 0) {
      return NextResponse.json(
        { error: 'No se han recibido archivos.' },
        { status: 400 }
      );
    }

    let rutasRelativas = [];
    try {
      rutasRelativas = rutasJson ? JSON.parse(rutasJson) : [];
    } catch (e) {
      rutasRelativas = [];
    }

    const sessionId = crypto.randomUUID();
    const dirEntrada = path.join(os.tmpdir(), 'assetslim', sessionId, 'entrada');
    await fs.promises.mkdir(dirEntrada, { recursive: true });

    const imagenes = [];
    const advertencias = [];
    let ignorados = 0;

    for (let i = 0; i < archivos.length; i++) {
      const archivo = archivos[i];
      const relPathRaw = rutasRelativas[i] || archivo.name;

      // Sanitizar ruta relativa estrictamente por seguridad (path traversal)
      const relPathSanitizada = path
        .normalize(relPathRaw)
        .replace(/^(\.\.[\/\\])+/, '')
        .replace(/^[/\\]+/, '');

      const ext = path.extname(archivo.name).toLowerCase();
      if (!FORMATOS_PERMITIDOS.includes(ext)) {
        ignorados++;
        continue;
      }

      try {
        const buffer = Buffer.from(await archivo.arrayBuffer());
        const rutaCompleta = path.join(/*turbopackIgnore: true*/ dirEntrada, relPathSanitizada);
        
        await fs.promises.mkdir(path.dirname(rutaCompleta), { recursive: true });
        await fs.promises.writeFile(rutaCompleta, buffer);

        const metadata = await sharp(buffer, { failOnError: false }).metadata();

        imagenes.push({
          id: rutaCompleta,
          nombre: archivo.name,
          rutaCompleta,
          rutaRelativa: relPathSanitizada,
          formato: metadata.format || ext.replace('.', ''),
          peso: buffer.length,
          ancho: metadata.width || 0,
          alto: metadata.height || 0,
          origen: 'arrastre',
        });
      } catch (err) {
        advertencias.push(`Error procesando archivo arrastrado ${archivo.name}: ${err.message}`);
      }
    }

    return NextResponse.json({
      success: true,
      sessionId,
      total: imagenes.length,
      imagenes,
      advertencias,
      estadisticas: {
        archivosIgnorados: ignorados,
        subcarpetas: 0,
      },
    });
  } catch (error) {
    console.error('Error en POST /api/analizar-arrastre:', error);
    return NextResponse.json(
      { error: 'Error al analizar los archivos arrastrados: ' + error.message },
      { status: 500 }
    );
  }
}
