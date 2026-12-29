import { execFile } from 'child_process';
import util from 'util';
import fs from 'fs';

const execFileAsync = util.promisify(execFile);

// Script en Python usando GTK3 (PyGObject) compatible por defecto con XFCE
const SCRIPT_PYTHON_GTK3 = `
import sys
try:
    import gi
    gi.require_version('Gtk', '3.0')
    from gi.repository import Gtk
    
    dialog = Gtk.FileChooserDialog(
        title="Seleccionar carpeta de assets / videojuegos",
        action=Gtk.FILE_CHOOSER_ACTION_SELECT_FOLDER
    )
    dialog.add_buttons("Cancelar", Gtk.ResponseType.CANCEL, "Seleccionar", Gtk.ResponseType.OK)
    dialog.set_modal(True)
    
    response = dialog.run()
    folder = dialog.get_filename() if response == Gtk.ResponseType.OK else ""
    dialog.destroy()
    print(folder if folder else "")
except Exception as e:
    sys.stderr.write(str(e))
    sys.exit(1)
`;

export async function abrirSelectorNativo() {
  let errores = [];

  // 1. Intentar con Zenity si está instalado
  try {
    const { stdout } = await execFileAsync('zenity', ['--file-selection', '--directory', '--title=Seleccionar carpeta de assets / videojuegos']);
    const ruta = stdout ? stdout.trim() : '';
    if (ruta) {
      return { ruta, cancelado: false };
    }
  } catch (err) {
    if (err.code !== 'ENOENT') {
      errores.push(`Zenity: ${err.message}`);
    }
  }

  // 2. Intentar con Python GTK3 (PyGObject) - Nativo en XFCE / GNOME
  try {
    const { stdout, stderr } = await execFileAsync('python3', ['-c', SCRIPT_PYTHON_GTK3]);
    const ruta = stdout ? stdout.trim() : '';
    if (ruta) {
      return { ruta, cancelado: false };
    } else {
      // Si stdout está vacío, el usuario canceló el diálogo
      return { ruta: null, cancelado: true };
    }
  } catch (err) {
    errores.push(`Python GTK3: ${stderr || err.message}`);
  }

  // 3. Intentar con Python Tkinter como último recurso
  const SCRIPT_PYTHON_TK = `
import sys
try:
    import tkinter as tk
    from tkinter import filedialog
    root = tk.Tk()
    root.withdraw()
    root.attributes('-topmost', True)
    folder = filedialog.askdirectory(title='Seleccionar carpeta de assets / videojuegos')
    print(folder if folder else '')
except Exception as e:
    sys.stderr.write(str(e))
    sys.exit(1)
`;

  try {
    const { stdout, stderr } = await execFileAsync('python3', ['-c', SCRIPT_PYTHON_TK]);
    const ruta = stdout ? stdout.trim() : '';
    if (ruta) {
      return { ruta, cancelado: false };
    } else {
      return { ruta: null, cancelado: true };
    }
  } catch (err) {
    errores.push(`Python Tkinter: ${stderr || err.message}`);
  }

  throw new Error(`No se pudo abrir ningún selector gráfico nativo en este sistema. Detalles: ${errores.join(' | ')}. Puedes instalar soporte GTK con: sudo apt install python3-gi gir1.2-gtk-3.0`);
}
