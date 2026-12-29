import { NextResponse } from 'next/server';
import { exec } from 'child_process';
import util from 'util';

const execAsync = util.promisify(exec);

export async function POST(request) {
  try {
    // Intentar abrir el selector nativo de carpetas usando python3 y tkinter (compatible con XFCE / GTK)
    const comandoPython = `python3 -c "
import tkinter as tk
from tkinter import filedialog
root = tk.Tk()
root.withdraw()
root.attributes('-topmost', True)
folder = filedialog.askdirectory(title='Seleccionar carpeta de assets / videojuegos')
print(folder)
"`;

    const { stdout, stderr } = await execAsync(comandoPython);
    const rutaSeleccionada = stdout ? stdout.trim() : '';

    if (!rutaSeleccionada) {
      return NextResponse.json(
        { success: false, cancelado: true, error: 'Selección de carpeta cancelada por el usuario.' },
        { status: 200 }
      );
    }

    return NextResponse.json({
      success: true,
      ruta: rutaSeleccionada,
    });
  } catch (error) {
    console.error('Error abriendo selector de carpetas nativo:', error);
    return NextResponse.json(
      { error: 'No se pudo abrir el selector nativo. Asegúrate de tener python3 y tkinter instalados: ' + error.message },
      { status: 500 }
    );
  }
}
