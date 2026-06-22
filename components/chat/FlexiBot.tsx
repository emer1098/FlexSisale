'use client';

// ============================================================
// FlexiBot — Chatbot flotante de consultas del sistema
// Aparece globalmente en todas las páginas autenticadas
// Usa Google Gemini 2.0 Flash (gratuito y permanente)
// ============================================================

import { useState, useRef, useEffect } from 'react';
import { apiClient } from '@/lib/api';

// ── Tipos ─────────────────────────────────────────────────────
interface Mensaje {
  id: string;
  rol: 'user' | 'assistant';
  texto: string;
  timestamp: Date;
}

// ── Sugerencias rápidas iniciales ─────────────────────────────
const SUGERENCIAS = [
  '¿Cuánto vendí hoy?',
  '¿Qué productos tienen poco stock?',
  '¿Cuál es el producto más rentable?',
  '¿Cuántos clientes tengo?',
];

// ── Componente principal ───────────────────────────────────────
export default function FlexiBot() {
  const [isOpen, setIsOpen] = useState(false);
  const [mensajes, setMensajes] = useState<Mensaje[]>([
    {
      id: 'welcome',
      rol: 'assistant',
      texto: '¡Hola! Soy **FlexiBot** 🤖, tu asistente inteligente de FlexiSale.\n\nTengo acceso a los datos en tiempo real de tu negocio: inventario, ventas, clientes y más. ¡Pregúntame lo que necesites!',
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll al último mensaje
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [mensajes]);

  // Enfocar input al abrir
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  // ── Enviar mensaje ─────────────────────────────────────────
  const enviarMensaje = async (textoMensaje?: string) => {
    const texto = (textoMensaje || input).trim();
    if (!texto || isLoading) return;

    const nuevoMensajeUsuario: Mensaje = {
      id: Date.now().toString(),
      rol: 'user',
      texto,
      timestamp: new Date(),
    };

    setMensajes(prev => [...prev, nuevoMensajeUsuario]);
    setInput('');
    setIsLoading(true);

    // Construir historial (excluyendo el mensaje de bienvenida y el actual)
    const historial = mensajes
      .filter(m => m.id !== 'welcome')
      .map(m => ({ rol: m.rol, texto: m.texto }));

    try {
      const response = await apiClient.post('/chat', {
        mensaje: texto,
        historial,
      });

      const mensajeBot: Mensaje = {
        id: (Date.now() + 1).toString(),
        rol: 'assistant',
        texto: response.respuesta,
        timestamp: new Date(),
      };

      setMensajes(prev => [...prev, mensajeBot]);
    } catch (error: any) {
      const mensajeError: Mensaje = {
        id: (Date.now() + 1).toString(),
        rol: 'assistant',
        texto: '❌ Ocurrió un error al procesar tu consulta. Verifica que el backend esté activo y que la API key de Gemini esté configurada.',
        timestamp: new Date(),
      };
      setMensajes(prev => [...prev, mensajeError]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      enviarMensaje();
    }
  };

  const limpiarChat = () => {
    setMensajes([{
      id: 'welcome',
      rol: 'assistant',
      texto: '¡Chat limpiado! Estoy listo para nuevas consultas 🤖',
      timestamp: new Date(),
    }]);
  };

  // ── Renderizado de texto con formato básico ────────────────
  const renderTexto = (texto: string) => {
    const lineas = texto.split('\n');
    return lineas.map((linea, i) => {
      // Negritas **texto**
      const parts = linea.split(/(\*\*[^*]+\*\*)/g);
      const rendered = parts.map((part, j) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={j}>{part.slice(2, -2)}</strong>;
        }
        return part;
      });
      return (
        <span key={i}>
          {rendered}
          {i < lineas.length - 1 && <br />}
        </span>
      );
    });
  };

  // ── Render ──────────────────────────────────────────────────
  return (
    <>
      {/* ── Botón Flotante ── */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Abrir chatbot FlexiBot"
        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full shadow-2xl flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95"
        style={{
          background: 'linear-gradient(135deg, #1e40af 0%, #7c3aed 100%)',
        }}
      >
        {isOpen ? (
          /* X para cerrar */
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        ) : (
          /* Ícono de bot */
          <svg width="26" height="26" viewBox="0 0 24 24" fill="white">
            <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h3a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-8a3 3 0 0 1 3-3h3V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2zm-4 9a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm8 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm-4 4c-1.5 0-2.8.68-3.5 1.71A6 6 0 0 0 12 18a6 6 0 0 0 3.5-1.29C14.8 15.68 13.5 15 12 15z"/>
          </svg>
        )}
        {/* Badge de notificación pulsante */}
        {!isOpen && (
          <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-green-400 border-2 border-white animate-pulse" />
        )}
      </button>

      {/* ── Ventana del Chat ── */}
      {isOpen && (
        <div
          className="fixed bottom-24 right-6 z-50 flex flex-col rounded-2xl shadow-2xl overflow-hidden"
          style={{
            width: '380px',
            height: '520px',
            background: '#ffffff',
            border: '1px solid #e5e7eb',
            animation: 'slideUp 0.25s ease-out',
          }}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between px-4 py-3"
            style={{ background: 'linear-gradient(135deg, #1e40af 0%, #7c3aed 100%)' }}
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="white">
                  <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h3a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-8a3 3 0 0 1 3-3h3V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2zm-4 9a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm8 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm-4 4c-1.5 0-2.8.68-3.5 1.71A6 6 0 0 0 12 18a6 6 0 0 0 3.5-1.29C14.8 15.68 13.5 15 12 15z"/>
                </svg>
              </div>
              <div>
                <p className="text-white font-bold text-sm">FlexiBot</p>
                <p className="text-blue-200 text-xs">Asistente IA · En línea</p>
              </div>
            </div>
            <button
              onClick={limpiarChat}
              title="Limpiar chat"
              className="text-white/70 hover:text-white text-xs transition-colors px-2 py-1 rounded hover:bg-white/10"
            >
              Limpiar
            </button>
          </div>

          {/* Mensajes */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3" style={{ background: '#f8fafc' }}>
            {mensajes.map(msg => (
              <div
                key={msg.id}
                className={`flex ${msg.rol === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.rol === 'assistant' && (
                  <div
                    className="w-7 h-7 rounded-full flex-shrink-0 mr-2 flex items-center justify-center"
                    style={{ background: 'linear-gradient(135deg, #1e40af 0%, #7c3aed 100%)' }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="white">
                      <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h3a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-8a3 3 0 0 1 3-3h3V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2zm-4 9a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm8 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm-4 4c-1.5 0-2.8.68-3.5 1.71A6 6 0 0 0 12 18a6 6 0 0 0 3.5-1.29C14.8 15.68 13.5 15 12 15z"/>
                    </svg>
                  </div>
                )}
                <div
                  className={`max-w-[78%] px-3 py-2 rounded-2xl text-sm leading-relaxed ${
                    msg.rol === 'user'
                      ? 'text-white rounded-br-sm'
                      : 'text-gray-800 rounded-bl-sm border border-gray-100'
                  }`}
                  style={
                    msg.rol === 'user'
                      ? { background: 'linear-gradient(135deg, #1e40af 0%, #7c3aed 100%)' }
                      : { background: '#ffffff', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }
                  }
                >
                  {renderTexto(msg.texto)}
                </div>
              </div>
            ))}

            {/* Indicador de escritura */}
            {isLoading && (
              <div className="flex justify-start">
                <div
                  className="w-7 h-7 rounded-full flex-shrink-0 mr-2 flex items-center justify-center"
                  style={{ background: 'linear-gradient(135deg, #1e40af 0%, #7c3aed 100%)' }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="white">
                    <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h3a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-8a3 3 0 0 1 3-3h3V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2zm-4 9a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm8 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm-4 4c-1.5 0-2.8.68-3.5 1.71A6 6 0 0 0 12 18a6 6 0 0 0 3.5-1.29C14.8 15.68 13.5 15 12 15z"/>
                  </svg>
                </div>
                <div className="px-4 py-3 rounded-2xl rounded-bl-sm bg-white border border-gray-100 shadow-sm">
                  <div className="flex gap-1 items-center">
                    <span className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Sugerencias rápidas (solo al inicio) */}
          {mensajes.length <= 1 && !isLoading && (
            <div className="px-3 py-2 flex gap-2 overflow-x-auto border-t border-gray-100" style={{ background: '#f8fafc' }}>
              {SUGERENCIAS.map(s => (
                <button
                  key={s}
                  onClick={() => enviarMensaje(s)}
                  className="flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border transition-all hover:scale-105"
                  style={{
                    background: '#eff6ff',
                    color: '#1e40af',
                    border: '1px solid #bfdbfe',
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <div className="px-3 py-3 border-t border-gray-100 bg-white flex gap-2">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Escribe tu consulta..."
              disabled={isLoading}
              className="flex-1 px-4 py-2.5 rounded-xl text-sm border border-gray-200 focus:outline-none focus:ring-2 focus:border-transparent transition-all disabled:opacity-50"
              style={{ '--tw-ring-color': '#1e40af' } as React.CSSProperties}
            />
            <button
              onClick={() => enviarMensaje()}
              disabled={!input.trim() || isLoading}
              className="w-10 h-10 rounded-xl flex items-center justify-center transition-all hover:scale-105 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ background: 'linear-gradient(135deg, #1e40af 0%, #7c3aed 100%)' }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Animación de entrada */}
      <style jsx>{`
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>
    </>
  );
}
