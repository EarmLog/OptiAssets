import { NextResponse } from 'next/server';
import { abrirSelectorNativo } from '@/lib/selectorCarpeta';

export async function POST(request) {
  try {
    const resultado = await abrirSelectorNativo();

    if (resultado.cancelado || !resultado.ruta) {
      return NextResponse.json(
        { success: false, cancelado: true, error: 'Selección de carpeta cancelada por el usuario.' },
        { status: 200 }
      );
    }

    return NextResponse.json({
      success: true,
      ruta: resultado.ruta,
    });
  } catch (error) {
    console.error('Error abriendo selector de carpetas nativo:', error);
    return NextResponse.json(
      { error: error.message || 'No se pudo abrir el selector de carpetas nativo.' },
      { status: 500 }
    );
  }
}
