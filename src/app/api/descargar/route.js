import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { ZipArchive } from 'archiver';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');

    if (!sessionId || !/^[a-f0-9-]{36}$/i.test(sessionId)) {
      return NextResponse.json(
        { error: 'ID de sesión inválido o ausente.' },
        { status: 400 }
      );
    }

    const dirSalida = path.join(os.tmpdir(), 'assetslim', sessionId, 'salida');

    try {
      const stats = await fs.promises.stat(dirSalida);
      if (!stats.isDirectory()) {
        throw new Error();
      }
    } catch (err) {
      return NextResponse.json(
        { error: 'No se encontraron archivos optimizados para esta sesión o la sesión expiró.' },
        { status: 404 }
      );
    }

    // Crear stream de archivo ZIP usando ZipArchive de archiver v8
    const archive = new ZipArchive({
      zlib: { level: 9 }, // Máxima compresión
    });

    archive.on('warning', (err) => {
      if (err.code !== 'ENOENT') {
        console.warn('Advertencia en archiver:', err);
      }
    });

    const stream = new ReadableStream({
      start(controller) {
        archive.on('data', (chunk) => {
          controller.enqueue(chunk);
        });
        archive.on('end', () => {
          controller.close();
        });
        archive.on('error', (err) => {
          controller.error(err);
        });

        archive.directory(dirSalida, false);
        archive.finalize();
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': 'attachment; filename="AssetSlim_Optimizado.zip"',
      },
    });
  } catch (error) {
    console.error('Error en GET /api/descargar:', error);
    return NextResponse.json(
      { error: 'Error al generar el archivo ZIP: ' + error.message },
      { status: 500 }
    );
  }
}
