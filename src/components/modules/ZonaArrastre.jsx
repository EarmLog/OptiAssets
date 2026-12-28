'use client';

import { useState, useRef } from 'react';
import { FolderUp, UploadCloud, RefreshCw, Layers } from 'lucide-react';

export default function ZonaArrastre({ onImagenesCargadas, cargando }) {
  const [isDragging, setIsDragging] = useState(false);
  const [analizando, setAnalizando] = useState(false);
  const fileInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  // Función recursiva para leer entradas webkitGetAsEntry (Raíz + 1 nivel de subcarpetas)
  const leerEntradaRecursiva = async (entry, rutaRelativaActual = '', nivel = 1, maxNivel = 2, archivosAcumulados = []) => {
    if (!entry) return archivosAcumulados;

    if (entry.isFile) {
      const file = await new Promise((resolve) => entry.file(resolve));
      if (file) {
        archivosAcumulados.push({
          file,
          relativePath: rutaRelativaActual ? `${rutaRelativaActual}/${file.name}` : file.name,
        });
      }
    } else if (entry.isDirectory) {
      if (nivel <= maxNivel) {
        const reader = entry.createReader();
        const leerLote = async () => {
          return new Promise((resolve) => {
            reader.readEntries(async (entries) => {
              if (entries.length === 0) {
                resolve([]);
              } else {
                let subArchivos = [];
                for (const subEntry of entries) {
                  const nuevaRuta = rutaRelativaActual ? `${rutaRelativaActual}/${entry.name}` : entry.name;
                  const res = await leerEntradaRecursiva(subEntry, nuevaRuta, nivel + 1, maxNivel, []);
                  subArchivos.push(...res);
                }
                const siguienteLote = await leerLote();
                resolve([...subArchivos, ...siguienteLote]);
              }
            });
          });
        };
        const loteFiles = await leerLote();
        archivosAcumulados.push(...loteFiles);
      }
    }
    return archivosAcumulados;
  };

  const procesarDropItems = async (items) => {
    setAnalizando(true);
    try {
      let todosArchivos = [];

      for (const item of items) {
        const entry = item.webkitGetAsEntry ? item.webkitGetAsEntry() : null;
        if (entry) {
          const res = await leerEntradaRecursiva(entry, '', 1, 2, []);
          todosArchivos.push(...res);
        } else {
          const file = item.getAsFile();
          if (file) {
            todosArchivos.push({ file, relativePath: file.name });
          }
        }
      }

      if (todosArchivos.length === 0) {
        alert('No se encontraron archivos válidos en el elemento arrastrado.');
        setAnalizando(false);
        return;
      }

      // Preparar FormData
      const formData = new FormData();
      const rutasRelativas = [];

      todosArchivos.forEach((item) => {
        formData.append('archivos', item.file);
        rutasRelativas.push(item.relativePath);
      });

      formData.append('rutasRelativas', JSON.stringify(rutasRelativas));

      const res = await fetch('/api/analizar-arrastre', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Error al analizar los archivos arrastrados.');
      }

      onImagenesCargadas(data);
    } catch (err) {
      console.error('Error en arrastre:', err);
      alert('Error al analizar archivos: ' + err.message);
    } finally {
      setAnalizando(false);
    }
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (e.dataTransfer && e.dataTransfer.items) {
      await procesarDropItems(e.dataTransfer.items);
    }
  };

  const handleFileSelect = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setAnalizando(true);
    try {
      const formData = new FormData();
      const rutasRelativas = [];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        formData.append('archivos', file);
        rutasRelativas.push(file.webkitRelativePath || file.name);
      }

      formData.append('rutasRelativas', JSON.stringify(rutasRelativas));

      const res = await fetch('/api/analizar-arrastre', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al analizar archivos.');

      onImagenesCargadas(data);
    } catch (err) {
      alert('Error: ' + err.message);
    } finally {
      setAnalizando(false);
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => fileInputRef.current?.click()}
      className={`relative rounded-28px border-2 border-dashed p-8 text-center cursor-pointer transition-all ${
        isDragging
          ? 'bg-primary-container/20 border-primary scale-[1.01]'
          : 'bg-surface border-white/10 hover:border-white/20 hover:bg-surface-high'
      }`}
      style={{ borderRadius: '28px' }}
    >
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileSelect}
        webkitdirectory="true"
        directory="true"
        multiple
        className="hidden"
      />

      <div className="flex flex-col items-center space-y-3 pointer-events-none">
        <div className={`p-4 rounded-20px transition-colors ${isDragging ? 'bg-primary text-on-primary' : 'bg-surface-high text-primary'}`}>
          {analizando || cargando ? (
            <RefreshCw className="w-8 h-8 animate-spin" />
          ) : (
            <FolderUp className="w-8 h-8" />
          )}
        </div>
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-text-primary">
            {analizando ? 'Analizando carpeta y subcarpetas...' : 'Arrastra tu carpeta de assets o videojuegos aquí'}
          </h3>
          <p className="text-xs text-text-secondary max-w-md mx-auto">
            Analiza automáticamente el contenido principal y un nivel de subcarpetas. O haz clic para seleccionar carpeta.
          </p>
        </div>
        <div className="flex items-center space-x-2 pt-2">
          <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-surface-highest text-text-muted flex items-center space-x-1">
            <Layers className="w-3 h-3 text-primary" />
            <span>Soporta WebP, AVIF, PNG, JPG, BMP, TIFF</span>
          </span>
        </div>
      </div>
    </div>
  );
}
