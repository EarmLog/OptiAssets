'use client';

import { useState } from 'react';
import { X, Sliders, Settings, CheckCircle2, ShieldCheck, FolderOutput, RefreshCw } from 'lucide-react';

export default function ModalConfiguracion({ isOpen, onClose, onEjecutar, totalSeleccionadas, totalGeneral }) {
  const [formatoDestino, setFormatoDestino] = useState('webp');
  const [factorEscala, setFactorEscala] = useState(1);
  const [calidad, setCalidad] = useState(80);
  const [sinPerdida, setSinPerdida] = useState(false);
  const [omitirMismoFormato, setOmitirMismoFormato] = useState(true);
  const [modoSalida, setModoSalida] = useState('carpeta_nueva');
  const [carpetaDestinoCustom, setCarpetaDestinoCustom] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onEjecutar({
      formatoDestino,
      factorEscala: Number(factorEscala),
      calidad: Number(calidad),
      sinPerdida,
      omitirMismoFormato,
      modoSalida,
      carpetaDestinoCustom,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md transition-opacity duration-200">
      <div 
        className="w-full max-w-2xl bg-surface-high text-text-primary rounded-28px shadow-2xl border border-white/10 overflow-hidden flex flex-col max-h-[90vh]"
        style={{ borderRadius: '28px' }}
      >
        {/* Cabecera del Modal */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/10 bg-surface">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-20px bg-primary-container text-on-primary-container">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-text-primary">
                Configuración de Optimización
              </h2>
              <p className="text-xs text-text-secondary">
                Ajusta los parámetros de compresión para {totalSeleccionadas} de {totalGeneral} imágenes seleccionadas
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full text-text-secondary hover:text-text-primary hover:bg-white/5 transition-colors"
            title="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cuerpo con Scroll */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* Formato de salida */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-primary">
              1. Formato de Salida
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {[
                { id: 'webp', label: 'WebP', desc: 'Recomendado' },
                { id: 'avif', label: 'AVIF', desc: 'Máxima compresión' },
                { id: 'png', label: 'PNG', desc: 'Sin pérdida' },
                { id: 'jpeg', label: 'JPEG', desc: 'Estándar foto' },
                { id: 'original', label: 'Mantener', desc: 'Mismo formato' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFormatoDestino(item.id)}
                  className={`flex flex-col items-center justify-center p-3 rounded-20px border text-center transition-all ${
                    formatoDestino === item.id
                      ? 'bg-primary-container border-primary text-on-primary-container font-medium shadow-sm'
                      : 'bg-surface border-white/5 text-text-secondary hover:border-white/10 hover:text-text-primary'
                  }`}
                >
                  <span className="text-sm font-semibold">{item.label}</span>
                  <span className="text-[10px] opacity-75">{item.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Factor de escala / Resolución */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-primary">
              2. Escalado / Resolución
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { val: 1, label: 'Sin escalar (/1)', desc: 'Resolución original' },
                { val: 2, label: 'Mitad (/2)', desc: '50% dimensiones' },
                { val: 3, label: 'Tercio (/3)', desc: '33% dimensiones' },
                { val: 4, label: 'Cuarto (/4)', desc: '25% dimensiones' },
              ].map((item) => (
                <button
                  key={item.val}
                  type="button"
                  onClick={() => setFactorEscala(item.val)}
                  className={`flex flex-col items-center justify-center p-3 rounded-20px border text-center transition-all ${
                    factorEscala === item.val
                      ? 'bg-primary-container border-primary text-on-primary-container font-medium'
                      : 'bg-surface border-white/5 text-text-secondary hover:border-white/10 hover:text-text-primary'
                  }`}
                >
                  <span className="text-sm font-semibold">{item.label}</span>
                  <span className="text-[10px] opacity-75">{item.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Calidad y Compresión */}
          <div className="p-4 rounded-20px bg-surface border border-white/5 space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-primary">
                3. Calidad de Compresión ({calidad}%)
              </label>
              <span className="text-xs px-2 py-1 rounded-full bg-surface-highest text-text-secondary font-mono">
                {calidad === 100 ? 'Máxima calidad' : calidad < 60 ? 'Alta compresión' : 'Balanceado'}
              </span>
            </div>
            <input
              type="range"
              min="1"
              max="100"
              value={calidad}
              onChange={(e) => setCalidad(Number(e.target.value))}
              className="w-full h-2 bg-surface-highest rounded-lg appearance-none cursor-pointer accent-primary"
            />
            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-text-muted">1 (Mínima calidad / Menor peso)</span>
              <span className="text-[11px] text-text-muted">100 (Calidad óptima)</span>
            </div>

            {['webp', 'avif'].includes(formatoDestino) && (
              <div className="flex items-center justify-between pt-2 border-t border-white/5">
                <div className="flex items-center space-x-2">
                  <ShieldCheck className="w-4 h-4 text-success" />
                  <span className="text-xs font-medium text-text-primary">Modo Lossless (Sin pérdida real)</span>
                </div>
                <input
                  type="checkbox"
                  checked={sinPerdida}
                  onChange={(e) => setSinPerdida(e.target.checked)}
                  className="w-4 h-4 rounded accent-primary bg-surface-highest border-white/10 cursor-pointer"
                />
              </div>
            )}
          </div>

          {/* Reglas Inteligentes y Salida */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Omitir mismo formato */}
            <div className="p-4 rounded-20px bg-surface border border-white/5 flex items-start space-x-3">
              <input
                type="checkbox"
                id="omitir"
                checked={omitirMismoFormato}
                onChange={(e) => setOmitirMismoFormato(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded accent-primary bg-surface-highest border-white/10 cursor-pointer"
              />
              <label htmlFor="omitir" className="text-xs cursor-pointer select-none space-y-0.5">
                <span className="font-semibold block text-text-primary">Omisión Inteligente</span>
                <span className="text-text-muted block leading-relaxed">
                  Omitir imágenes que ya están en el formato elegido y sin cambios de escala.
                </span>
              </label>
            </div>

            {/* Modo Salida */}
            <div className="p-4 rounded-20px bg-surface border border-white/5 space-y-2">
              <label className="text-xs font-semibold text-text-primary block">Destino de Archivos</label>
              <select
                value={modoSalida}
                onChange={(e) => setModoSalida(e.target.value)}
                className="w-full bg-surface-highest text-text-primary text-xs rounded-xl px-3 py-2 border border-white/10 outline-none focus:border-primary"
              >
                <option value="carpeta_nueva">Guardar en carpeta nueva (con subcarpetas)</option>
                <option value="reemplazar">Reemplazar originales en origen</option>
              </select>
            </div>
          </div>

          {modoSalida === 'carpeta_nueva' && (
            <div className="space-y-1">
              <label className="text-xs font-medium text-text-secondary">
                Ruta de carpeta destino personalizada (Opcional):
              </label>
              <input
                type="text"
                placeholder="Por defecto se creará una subcarpeta _AssetSlim_Optimizado"
                value={carpetaDestinoCustom}
                onChange={(e) => setCarpetaDestinoCustom(e.target.value)}
                className="w-full px-3 py-2.5 bg-surface rounded-xl border border-white/10 text-xs text-text-primary placeholder:text-text-muted focus:border-primary outline-none font-mono"
              />
            </div>
          )}

          {/* Footer del Modal */}
          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-white/5 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-full text-xs font-semibold bg-primary text-on-primary hover:opacity-90 transition-all shadow-md flex items-center space-x-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Optimizar {totalSeleccionadas} imágenes</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
