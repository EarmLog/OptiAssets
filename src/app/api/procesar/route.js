import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import os from 'os';
import sharp from 'sharp';

export async function POST(request) {
  try {
    const body = await request.json();
    const { imagenes, opciones, sessionId } = body;

    if (!imagenes || !Array.isArray(imagenes) || imagenes.length === 0) {
      return NextResponse.json(
        { error: 'No se han proporcionado imágenes para procesar.' },
        { status: 400 }
      );
    }

    const {
      formatoDestino = 'webp',
      factorEscala = 1,
      calidad = 80,
      sinPerdida = false,
      omitirMismoFormato = true,
      modoSalida = 'carpeta_nueva',
      carpetaDestinoCustom = '',
    } = opciones || {};

    const resultados = [];
    let pesoTotalAnterior = 0;
    let pesoTotalNuevo = 0;
    let omitidasCount = 0;
    let procesadasCount = 0;
    let erroresCount = 0;

    const esArrastre = imagenes.some((img) => img.origen === 'arrastre') || Boolean(sessionId);

    // Determinar directorio de salida base
    let dirSalidaBase = '';
    let dirSalidaArrastre = '';

    if (esArrastre) {
      const sessId = sessionId || 'default';
      dirSalidaArrastre = path.join(os.tmpdir(), 'assetslim', sessId, 'salida');
      await fs.promises.mkdir(dirSalidaArrastre, { recursive: true });
      dirSalidaBase = dirSalidaArrastre;
    } else if (modoSalida === 'carpeta_nueva' && imagenes.length > 0) {
      const primerDirectorio = path.dirname(imagenes[0].rutaCompleta);
      dirSalidaBase = carpetaDestinoCustom.trim() || path.join(primerDirectorio, '_AssetSlim_Optimizado');
    }

    for (const img of imagenes) {
      pesoTotalAnterior += img.peso;

      try {
        const formatoActualLower = img.formato.toLowerCase();
        let formatoFinal = formatoDestino === 'original' ? formatoActualLower : formatoDestino;

        const normActual = formatoActualLower === 'jpg' ? 'jpeg' : formatoActualLower;
        const normDestino = formatoFinal === 'jpg' ? 'jpeg' : formatoFinal;

        const debeOmmitir =
          omitirMismoFormato &&
          Number(factorEscala) === 1 &&
          normActual === normDestino;

        if (debeOmmitir) {
          omitidasCount++;
          pesoTotalNuevo += img.peso;

          let rutaSalida = img.rutaCompleta;
          if (esArrastre) {
            // Copiar archivo original omitido a la salida de arrastre para mantener el pack completo
            const subDir = path.dirname(img.rutaRelativa);
            const dirDestinoSub = path.join(/*turbopackIgnore: true*/ dirSalidaArrastre, subDir);
            await fs.promises.mkdir(dirDestinoSub, { recursive: true });
            rutaSalida = path.join(/*turbopackIgnore: true*/ dirDestinoSub, img.nombre);
            await fs.promises.copyFile(img.rutaCompleta, rutaSalida);
          }

          resultados.push({
            ...img,
            estado: 'omitida',
            rutaSalida,
            pesoNuevo: img.peso,
            ahorroBytes: 0,
            ahorroPorcentaje: 0,
            motivo: 'Ya cumple con el formato elegido y sin escala.',
          });
          continue;
        }

        let pipeline = sharp(img.rutaCompleta, { failOnError: false });

        if (Number(factorEscala) > 1) {
          const nuevoAncho = Math.round(img.ancho / Number(factorEscala));
          if (nuevoAncho > 0) {
            pipeline = pipeline.resize({ width: nuevoAncho });
          }
        }

        const numCalidad = Number(calidad) || 80;

        switch (normDestino) {
          case 'webp':
            pipeline = pipeline.webp({ quality: numCalidad, lossless: Boolean(sinPerdida) });
            break;
          case 'avif':
            pipeline = pipeline.avif({ quality: numCalidad, lossless: Boolean(sinPerdida) });
            break;
          case 'png':
            pipeline = pipeline.png({ quality: numCalidad, compressionLevel: 9 });
            break;
          case 'jpeg':
          case 'jpg':
            pipeline = pipeline.jpeg({ quality: numCalidad, mozjpeg: true });
            break;
          default:
            pipeline = pipeline.toFormat(normDestino, { quality: numCalidad });
            break;
        }

        let rutaSalida = img.rutaCompleta;

        if (esArrastre) {
          const subDir = path.dirname(img.rutaRelativa);
          const dirDestinoSub = path.join(/*turbopackIgnore: true*/ dirSalidaArrastre, subDir);
          await fs.promises.mkdir(dirDestinoSub, { recursive: true });

          const extOriginal = path.extname(img.nombre);
          const nombreSinExt = path.basename(img.nombre, extOriginal);
          const nuevaExt = `.${normDestino}`;
          const nombreNuevo = `${nombreSinExt}${nuevaExt}`;
          rutaSalida = path.join(/*turbopackIgnore: true*/ dirDestinoSub, nombreNuevo);
        } else if (modoSalida === 'carpeta_nueva') {
          const subDir = path.dirname(img.rutaRelativa);
          const dirDestinoSub = path.join(/*turbopackIgnore: true*/ dirSalidaBase, subDir);
          await fs.promises.mkdir(dirDestinoSub, { recursive: true });

          const extOriginal = path.extname(img.nombre);
          const nombreSinExt = path.basename(img.nombre, extOriginal);
          const nuevaExt = `.${normDestino}`;
          const nombreNuevo = `${nombreSinExt}${nuevaExt}`;
          rutaSalida = path.join(/*turbopackIgnore: true*/ dirDestinoSub, nombreNuevo);
        } else if (modoSalida === 'reemplazar' && normActual !== normDestino) {
          const extOriginal = path.extname(img.nombre);
          const nombreSinExt = path.basename(img.nombre, extOriginal);
          const nuevaExt = `.${normDestino}`;
          rutaSalida = path.join(/*turbopackIgnore: true*/ path.dirname(img.rutaCompleta), `${nombreSinExt}${nuevaExt}`);
        }

        const buffer = await pipeline.toBuffer();
        await fs.promises.writeFile(rutaSalida, buffer);

        if (!esArrastre && modoSalida === 'reemplazar' && rutaSalida !== img.rutaCompleta) {
          await fs.promises.unlink(img.rutaCompleta).catch(() => {});
        }

        const statsNuevo = await fs.promises.stat(rutaSalida);
        const pesoNuevo = statsNuevo.size;
        pesoTotalNuevo += pesoNuevo;
        procesadasCount++;

        const ahorroBytes = Math.max(0, img.peso - pesoNuevo);
        const ahorroPorcentaje = img.peso > 0 ? Number(((ahorroBytes / img.peso) * 100).toFixed(2)) : 0;

        resultados.push({
          ...img,
          estado: 'completado',
          rutaSalida,
          pesoNuevo,
          ahorroBytes,
          ahorroPorcentaje,
        });
      } catch (err) {
        console.error(`Error procesando ${img.nombre}:`, err);
        erroresCount++;
        pesoTotalNuevo += img.peso;
        resultados.push({
          ...img,
          estado: 'error',
          errorMensaje: err.message,
          pesoNuevo: img.peso,
          ahorroBytes: 0,
          ahorroPorcentaje: 0,
        });
      }
    }

    const ahorroTotalBytes = Math.max(0, pesoTotalAnterior - pesoTotalNuevo);
    const ahorroTotalPorcentaje =
      pesoTotalAnterior > 0 ? Number(((ahorroTotalBytes / pesoTotalAnterior) * 100).toFixed(2)) : 0;

    let zipUrl = null;
    if (esArrastre && sessionId) {
      zipUrl = `/api/descargar?sessionId=${sessionId}`;
    }

    return NextResponse.json({
      success: true,
      resumen: {
        totalImagenes: imagenes.length,
        procesadasCount,
        omitidasCount,
        erroresCount,
        pesoTotalAnterior,
        pesoTotalNuevo,
        ahorroTotalBytes,
        ahorroTotalPorcentaje,
        dirSalidaBase: esArrastre ? 'Carpeta temporal (Descarga ZIP)' : modoSalida === 'carpeta_nueva' ? dirSalidaBase : 'Archivos reemplazados en origen',
        zipUrl,
      },
      resultados,
    });
  } catch (error) {
    console.error('Error en POST /api/procesar:', error);
    return NextResponse.json(
      { error: 'Error crítico al procesar las imágenes: ' + error.message },
      { status: 500 }
    );
  }
}
