import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

export async function POST(request) {
  try {
    const body = await request.json();
    const { imagenes, opciones } = body;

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

    // Determinar ruta base para carpeta nueva si aplica
    let dirSalidaBase = '';
    if (modoSalida === 'carpeta_nueva' && imagenes.length > 0) {
      const primerDirectorio = path.dirname(imagenes[0].rutaCompleta);
      dirSalidaBase = carpetaDestinoCustom.trim() || path.join(primerDirectorio, '_AssetSlim_Optimizado');
    }

    for (const img of imagenes) {
      pesoTotalAnterior += img.peso;

      try {
        const formatoActualLower = img.formato.toLowerCase();
        let formatoFinal = formatoDestino === 'original' ? formatoActualLower : formatoDestino;

        // Normalizar nombres de formato para comparaciones
        const normActual = formatoActualLower === 'jpg' ? 'jpeg' : formatoActualLower;
        const normDestino = formatoFinal === 'jpg' ? 'jpeg' : formatoFinal;

        // Comprobar regla inteligente de omisión
        const debeOmmitir =
          omitirMismoFormato &&
          Number(factorEscala) === 1 &&
          normActual === normDestino;

        if (debeOmmitir) {
          omitidasCount++;
          pesoTotalNuevo += img.peso;
          resultados.println?.({ ...img, estado: 'omitida', motivo: 'Mismo formato y sin escalado' });
          resultados.push({
            ...img,
            estado: 'omitida',
            pesoNuevo: img.peso,
            ahorroBytes: 0,
            ahorroPorcentaje: 0,
            motivo: 'Ya cumple con el formato elegido y sin escala.',
          });
          continue;
        }

        // Procesar imagen con Sharp
        let pipeline = sharp(img.rutaCompleta, { failOnError: false });

        // Aplicar redimensionamiento si factorEscala > 1
        if (Number(factorEscala) > 1) {
          const nuevoAncho = Math.round(img.ancho / Number(factorEscala));
          if (nuevoAncho > 0) {
            pipeline = pipeline.resize({ width: nuevoAncho });
          }
        }

        // Aplicar formato y compresión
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

        // Determinar ruta de salida
        let rutaSalida = img.rutaCompleta;
        if (modoSalida === 'carpeta_nueva') {
          // Mantener estructura relativa de subcarpetas
          const subDir = path.dirname(img.rutaRelativa);
          const dirDestinoSub = path.join(dirSalidaBase, subDir);
          await fs.promises.mkdir(dirDestinoSub, { recursive: true });

          const extOriginal = path.extname(img.nombre);
          const nombreSinExt = path.basename(img.nombre, extOriginal);
          const nuevaExt = `.${normDestino}`;
          const nombreNuevo = `${nombreSinExt}${nuevaExt}`;
           rutaSalida = path.join(/*turbopackIgnore: true*/ dirDestinoSub, nombreNuevo);
         } else if (modoSalida === 'reemplazar' && normActual !== normDestino) {
           // Si cambia de formato y reemplaza, el archivo anterior se cambiará de extensión
           const extOriginal = path.extname(img.nombre);
           const nombreSinExt = path.basename(img.nombre, extOriginal);
           const nuevaExt = `.${normDestino}`;
           rutaSalida = path.join(/*turbopackIgnore: true*/ path.dirname(img.rutaCompleta), `${nombreSinExt}${nuevaExt}`);
        }

        // Ejecutar procesamiento y guardar buffer/archivo
        const buffer = await pipeline.toBuffer();
        await fs.promises.writeFile(rutaSalida, buffer);

        // Si cambió el nombre/extensión al reemplazar, eliminar el antiguo si son distintos
        if (modoSalida === 'reemplazar' && rutaSalida !== img.rutaCompleta) {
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
        pesoTotalNuevo += img.peso; // Sumar peso original en caso de fallo para mantener coherencia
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
        dirSalidaBase: modoSalida === 'carpeta_nueva' ? dirSalidaBase : 'Archivos reemplazados en origen',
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
