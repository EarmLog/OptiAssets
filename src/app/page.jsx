'use client';

import { useState } from 'react';
import { 
  FolderSearch, 
  FolderOpen,
  Image as ImageIcon, 
  Sliders, 
  Play, 
  CheckCircle2, 
  AlertCircle, 
  HardDrive, 
  CheckSquare, 
  Square,
  RefreshCw,
  FileCheck,
  Sparkles,
  Download,
  Trash2
} from 'lucide-react';
import ModalConfiguracion from '@/components/ui/ModalConfiguracion';
import ZonaArrastre from '@/components/modules/ZonaArrastre';

export default function Home() {
  const [rutaCarpeta, setRutaCarpeta] = useState('');
  const [cargandoEscaneo, setCargandoEscaneo] = useState(false);
  const [cargandoProceso, setCargandoProceso] = useState(false);
  const [imagenes, setImagenes] = useState([]);
  const [seleccionadas, setSeleccionadas] = useState({});
  const [error, setError] = useState('');
  const [notificacion, setNotificacion] = useState(null);
  const [advertencias, setAdvertencias] = useState([]);
  const [mensajeDiagnostico, setMensajeDiagnostico] = useState('');
  const [sessionId, setSessionId] = useState(null);
  
  // Modal de configuración y resultados
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [resultadoProceso, setResultadoProceso] = useState(null);
  const [abriendoSelector, setAbriendoSelector] = useState(false);

  // Abrir buscador nativo de carpetas (XFCE / Linux GTK)
  const handleAbrirSelector = async () => {
    setAbriendoSelector(true);
    setError('');
    try {
      const res = await fetch('/api/seleccionar-carpeta', {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al abrir el selector.');
      if (data.ruta) {
        setRutaCarpeta(data.ruta);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setAbriendoSelector(false);
    }
  };

  // Formatear bytes a KB o MB legible
  const formatearBytes = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Manejar carga desde ZonaArrastre
  const handleImagenesArrastradas = (data) => {
    setError('');
    setAdvertencias(data.advertencias || []);
    setMensajeDiagnostico(data.total === 0 ? 'No se encontraron imágenes soportadas en la carpeta arrastrada.' : '');
    setImagenes(data.imagenes || []);
    setSessionId(data.sessionId || null);
    setResultadoProceso(null);

    const selInicial = {};
    (data.imagenes || []).forEach((img) => {
      selInicial[img.id] = true;
    });
    setSeleccionadas(selInicial);
    setNotificacion(`Se analizaron ${data.total} imágenes mediante arrastre.`);
  };

  // Escanear carpeta por ruta absoluta
  const handleEscanear = async (e) => {
    e.preventDefault();
    if (!rutaCarpeta.trim()) {
      setError('Por favor, introduce o pega la ruta absoluta de la carpeta.');
      return;
    }

    setError('');
    setAdvertencias([]);
    setMensajeDiagnostico('');
    setCargandoEscaneo(true);
    setResultadoProceso(null);
    setSessionId(null);

    try {
      const res = await fetch('/api/escanear', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ruta: rutaCarpeta, profundidadMaxima: 2 }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Error al escanear el directorio.');
      }

      setImagenes(data.imagenes || []);
      setAdvertencias(data.advertencias || []);
      setMensajeDiagnostico(data.mensajeDiagnostico || '');
      
      const selInicial = {};
      (data.imagenes || []).forEach((img) => {
        selInicial[img.id] = true;
      });
      setSeleccionadas(selInicial);
      setNotificacion(`Se encontraron ${data.total} imágenes en la carpeta.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargandoEscaneo(false);
    }
  };

  const toggleSeleccionarTodas = () => {
    const todasSeleccionadas = Object.values(seleccionadas).every(Boolean);
    const nuevoEstado = {};
    imagenes.forEach((img) => {
      nuevoEstado[img.id] = !todasSeleccionadas;
    });
    setSeleccionadas(nuevoEstado);
  };

  const toggleSeleccionImagen = (id) => {
    setSeleccionadas((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleEjecutarProceso = async (opciones) => {
    const idsSeleccionados = Object.keys(seleccionadas).filter((id) => seleccionadas[id]);
    const imgsAProcesar = imagenes.filter((img) => idsSeleccionados.includes(img.id));

    if (imgsAProcesar.length === 0) {
      setError('No hay imágenes seleccionadas para procesar.');
      return;
    }

    setCargandoProceso(true);
    setError('');

    try {
      const res = await fetch('/api/procesar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imagenes: imgsAProcesar, opciones, sessionId }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Error durante el procesamiento.');
      }

      setResultadoProceso(data.resumen);
      setNotificacion(`¡Optimización completada con éxito! Ahorro total: ${data.resumen.ahorroTotalPorcentaje}%`);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargandoProceso(false);
    }
  };

  const reiniciarSesion = () => {
    setImagenes([]);
    setSeleccionadas({});
    setSessionId(null);
    setResultadoProceso(null);
    setAdvertencias([]);
    setMensajeDiagnostico('');
    setNotificacion(null);
    setRutaCarpeta('');
  };

  const cantidadSeleccionadas = Object.values(seleccionadas).filter(Boolean).length;
  const pesoTotalSeleccionadas = imagenes
    .filter((img) => seleccionadas[img.id])
    .reduce((acc, img) => acc + img.peso, 0);

  return (
    <div className="min-h-screen bg-bg text-text-primary flex flex-col">
      {/* Top App Bar (Material 3 style) */}
      <header className="sticky top-0 z-40 bg-surface-low/90 backdrop-blur-md border-b border-white/5 px-6 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 rounded-20px bg-primary-container text-on-primary-container shadow-sm">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-text-primary flex items-center space-x-2">
              <span>AssetSlim</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-surface-highest text-primary">
                v0.0.2
              </span>
            </h1>
            <p className="text-xs text-text-secondary">
              Optimización y conversión por lotes con soporte para arrastre y subcarpetas
            </p>
          </div>
        </div>

        {/* Input de Ruta y Botón Escanear */}
        <form onSubmit={handleEscanear} className="flex items-center space-x-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-96">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-text-muted">
              <FolderSearch className="w-4 h-4" />
            </div>
            <input
              type="text"
              placeholder="Ruta absoluta (ej. /home/usuario/proyectos/assets)"
              value={rutaCarpeta}
              onChange={(e) => setRutaCarpeta(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-surface-highest text-text-primary text-xs rounded-full border border-white/10 outline-none focus:border-primary font-mono placeholder:text-text-muted transition-all shadow-inner"
            />
          </div>
          <button
            type="button"
            onClick={handleAbrirSelector}
            disabled={abriendoSelector}
            className="px-4 py-2.5 rounded-full text-xs font-semibold bg-surface-highest text-text-primary hover:bg-surface-high transition-all flex items-center space-x-1.5 border border-white/10 shrink-0 disabled:opacity-50"
            title="Abrir explorador de carpetas nativo (Linux XFCE)"
          >
            {abriendoSelector ? (
              <RefreshCw className="w-4 h-4 animate-spin text-primary" />
            ) : (
              <FolderOpen className="w-4 h-4 text-primary" />
            )}
            <span>Examinar</span>
          </button>
          <button
            type="submit"
            disabled={cargandoEscaneo}
            className="px-5 py-2.5 rounded-full text-xs font-semibold bg-primary text-on-primary hover:opacity-90 transition-all flex items-center space-x-2 shadow-md shrink-0 disabled:opacity-50"
          >
            {cargandoEscaneo ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <FolderSearch className="w-4 h-4" />
            )}
            <span>{cargandoEscaneo ? 'Escaneando...' : 'Escanear'}</span>
          </button>
          {imagenes.length > 0 && (
            <button
              type="button"
              onClick={reiniciarSesion}
              className="p-2.5 rounded-full bg-surface-highest text-text-secondary hover:text-danger hover:bg-danger/10 transition-colors"
              title="Limpiar sesión"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </form>
      </header>

      {/* Cuerpo principal */}
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-6 space-y-6 flex-1">
        {/* Zona de Arrastre (si no hay imágenes cargadas) */}
        {imagenes.length === 0 && (
          <ZonaArrastre onImagenesCargadas={handleImagenesArrastradas} cargando={cargandoEscaneo} />
        )}

        {/* Alertas, Diagnósticos y Advertencias */}
        {error && (
          <div className="p-4 rounded-20px bg-danger/10 border border-danger/20 text-danger flex items-center space-x-3 text-xs">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {mensajeDiagnostico && !error && (
          <div className="p-4 rounded-20px bg-warning/10 border border-warning/20 text-warning flex items-start space-x-3 text-xs">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{mensajeDiagnostico}</span>
          </div>
        )}

        {advertencias.length > 0 && (
          <div className="p-4 rounded-20px bg-warning/10 border border-warning/20 text-warning space-y-1 text-xs">
            <p className="font-semibold flex items-center space-x-2">
              <AlertCircle className="w-4 h-4" />
              <span>Advertencias durante el análisis:</span>
            </p>
            <ul className="list-disc list-inside space-y-0.5 opacity-90 pl-1">
              {advertencias.map((adv, idx) => (
                <li key={idx}>{adv}</li>
              ))}
            </ul>
          </div>
        )}

        {notificacion && !error && !mensajeDiagnostico && (
          <div className="p-4 rounded-20px bg-success/10 border border-success/20 text-success flex items-center space-x-3 text-xs">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{notificacion}</span>
          </div>
        )}

        {/* Panel de Estadísticas y Acciones (Si hay imágenes) */}
        {imagenes.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-20px bg-surface border border-white/5 flex items-center space-x-4">
              <div className="p-3 rounded-20px bg-surface-high text-primary">
                <ImageIcon className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs text-text-secondary">Imágenes encontradas</p>
                <p className="text-xl font-bold text-text-primary">{imagenes.length}</p>
              </div>
            </div>

            <div className="p-5 rounded-20px bg-surface border border-white/5 flex items-center space-x-4">
              <div className="p-3 rounded-20px bg-surface-high text-warning">
                <CheckSquare className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs text-text-secondary">Seleccionadas</p>
                <p className="text-xl font-bold text-text-primary">{cantidadSeleccionadas}</p>
              </div>
            </div>

            <div className="p-5 rounded-20px bg-surface border border-white/5 flex items-center space-x-4">
              <div className="p-3 rounded-20px bg-surface-high text-secondary">
                <HardDrive className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs text-text-secondary">Peso seleccionadas</p>
                <p className="text-xl font-bold text-text-primary">{formatearBytes(pesoTotalSeleccionadas)}</p>
              </div>
            </div>

            <div className="p-5 rounded-20px bg-surface border border-white/5 flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="p-3 rounded-20px bg-primary-container text-on-primary-container">
                  <Sliders className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs text-text-secondary">Acción masiva</p>
                  <p className="text-xs font-semibold text-primary">Listo para optimizar</p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(true)}
                disabled={cantidadSeleccionadas === 0 || cargandoProceso}
                className="px-5 py-3 rounded-full text-xs font-semibold bg-primary text-on-primary hover:opacity-95 transition-all shadow-lg flex items-center space-x-2 disabled:opacity-50"
              >
                {cargandoProceso ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Play className="w-4 h-4 fill-current" />
                )}
                <span>{cargandoProceso ? 'Procesando...' : 'Optimizar'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Resumen del último proceso */}
        {resultadoProceso && (
          <div className="p-6 rounded-28px bg-surface-high border border-success/30 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 rounded-20px bg-success/20 text-success">
                  <FileCheck className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-text-primary">Resultado de Optimización</h3>
                  <p className="text-xs text-text-secondary">{resultadoProceso.dirSalidaBase}</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-4">
                <div className="text-right">
                  <span className="text-2xl font-black text-success">
                    -{resultadoProceso.ahorroTotalPorcentaje}%
                  </span>
                  <p className="text-xs text-text-secondary">
                    Ahorro de {formatearBytes(resultadoProceso.ahorroTotalBytes)}
                  </p>
                </div>

                {resultadoProceso.zipUrl && (
                  <a
                    href={resultadoProceso.zipUrl}
                    className="px-5 py-3 rounded-full text-xs font-semibold bg-success text-on-primary hover:opacity-90 transition-all shadow-lg flex items-center space-x-2"
                  >
                    <Download className="w-4 h-4" />
                    <span>Descargar ZIP</span>
                  </a>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              <div className="p-3 rounded-xl bg-surface border border-white/5 text-center">
                <span className="text-xs text-text-secondary block">Procesadas</span>
                <span className="text-lg font-bold text-text-primary">{resultadoProceso.procesadasCount}</span>
              </div>
              <div className="p-3 rounded-xl bg-surface border border-white/5 text-center">
                <span className="text-xs text-text-secondary block">Omitidas</span>
                <span className="text-lg font-bold text-warning">{resultadoProceso.omitidasCount}</span>
              </div>
              <div className="p-3 rounded-xl bg-surface border border-white/5 text-center">
                <span className="text-xs text-text-secondary block">Errores</span>
                <span className="text-lg font-bold text-danger">{resultadoProceso.erroresCount}</span>
              </div>
              <div className="p-3 rounded-xl bg-surface border border-white/5 text-center">
                <span className="text-xs text-text-secondary block">Peso Final</span>
                <span className="text-lg font-bold text-secondary">{formatearBytes(resultadoProceso.pesoTotalNuevo)}</span>
              </div>
            </div>
          </div>
        )}

        {/* Tabla Interactiva de Imágenes */}
        {imagenes.length > 0 && (
          <div className="bg-surface rounded-28px border border-white/5 overflow-hidden shadow-xl mb-12">
            <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between bg-surface-low">
              <div className="flex items-center space-x-3">
                <button
                  onClick={toggleSeleccionarTodas}
                  className="flex items-center space-x-2 text-xs font-semibold text-primary hover:underline"
                >
                  <CheckSquare className="w-4 h-4" />
                  <span>Invertir / Seleccionar Todo</span>
                </button>
                <span className="text-xs text-text-muted">|</span>
                <span className="text-xs text-text-secondary">
                  Mostrando {imagenes.length} archivos
                </span>
              </div>
              <span className="text-xs font-mono text-text-muted">
                {cantidadSeleccionadas} seleccionadas ({formatearBytes(pesoTotalSeleccionadas)})
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/5 text-[11px] font-semibold uppercase tracking-wider text-text-muted bg-surface-low/50">
                    <th className="py-3 px-6 w-12 text-center">Sel</th>
                    <th className="py-3 px-6">Archivo</th>
                    <th className="py-3 px-6">Ruta Relativa</th>
                    <th className="py-3 px-6">Formato</th>
                    <th className="py-3 px-6">Resolución</th>
                    <th className="py-3 px-6 text-right">Peso</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-xs">
                  {imagenes.map((img) => {
                    const isSelected = Boolean(seleccionadas[img.id]);
                    return (
                      <tr
                        key={img.id}
                        onClick={() => toggleSeleccionImagen(img.id)}
                        className={`hover:bg-white/[0.02] cursor-pointer transition-colors ${
                          isSelected ? 'bg-primary-container/10' : ''
                        }`}
                      >
                        <td className="py-3 px-6 text-center" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => toggleSeleccionImagen(img.id)}
                            className="text-primary hover:scale-110 transition-transform"
                          >
                            {isSelected ? (
                              <CheckSquare className="w-4 h-4 text-primary" />
                            ) : (
                              <Square className="w-4 h-4 text-text-muted" />
                            )}
                          </button>
                        </td>
                        <td className="py-3 px-6 font-medium text-text-primary flex items-center space-x-2">
                          <ImageIcon className="w-4 h-4 text-primary shrink-0" />
                          <span className="truncate max-w-xs">{img.nombre}</span>
                        </td>
                        <td className="py-3 px-6 text-text-secondary font-mono text-[11px] truncate max-w-xs">
                          {img.rutaRelativa}
                        </td>
                        <td className="py-3 px-6">
                          <span className="px-2 py-0.5 rounded-md bg-surface-highest text-text-secondary uppercase font-mono text-[10px]">
                            {img.formato}
                          </span>
                        </td>
                        <td className="py-3 px-6 font-mono text-text-secondary">
                          {img.ancho} × {img.alto} px
                        </td>
                        <td className="py-3 px-6 text-right font-mono font-medium text-text-primary">
                          {formatearBytes(img.peso)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Modal Flotante Centrado de Configuración */}
      <ModalConfiguracion
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onEjecutar={handleEjecutarProceso}
        totalSeleccionadas={cantidadSeleccionadas}
        totalGeneral={imagenes.length}
      />
    </div>
  );
}
