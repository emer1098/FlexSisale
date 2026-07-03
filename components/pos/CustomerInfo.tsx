'use client';

import { useState, useRef, useEffect } from 'react';
import { apiClient } from '@/lib/api';
import { Cliente } from './POSInterface';

interface CustomerInfoProps {
  cliente: Cliente | null;
  onClienteChange: (cliente: Cliente | null) => void;
  tipoComprobante: 'Boleta' | 'Factura';
  onTipoComprobanteChange: (tipo: 'Boleta' | 'Factura') => void;
}

export default function CustomerInfo({
  cliente,
  onClienteChange,
  tipoComprobante,
  onTipoComprobanteChange,
}: CustomerInfoProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchingAPI, setIsSearchingAPI] = useState(false);
  const [noResults, setNoResults] = useState(false);
  const [suggestions, setSuggestions] = useState<Cliente[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleTipoComprobanteChange = (tipo: 'Boleta' | 'Factura') => {
    if (tipo !== tipoComprobante) {
      onTipoComprobanteChange(tipo);
      setSearchQuery('');
      onClienteChange(null);
      setNoResults(false);
      setSuggestions([]);
      setShowDropdown(false);
    }
  };


  const handleSearchDNIRUC = (query: string) => {
    // Only accept numeric inputs
    const numericQuery = query.replace(/\D/g, '');
    const maxLength = tipoComprobante === 'Factura' ? 11 : 8;
    const truncated = numericQuery.slice(0, maxLength);
    
    setSearchQuery(truncated);
    setNoResults(false);
    
    if (truncated.length < 4) {
      setSuggestions([]);
      setShowDropdown(false);
      if (truncated.length === 0) onClienteChange(null);
    }

    if (searchTimeout.current) {
      clearTimeout(searchTimeout.current);
    }

    if (truncated.length < 4) {
      return;
    }

    setIsSearchingAPI(true);
    searchTimeout.current = setTimeout(async () => {
      try {
        const response = await apiClient.get(`/clientes/buscar?q=${truncated}`);
        
        if (response.clientes && response.clientes.length > 0) {
          const mappedSuggestions = response.clientes.map((c: any) => ({
            id: c._id,
            nombre: c.nombre,
            dni: c.dni,
            ruc: c.ruc,
            email: c.email,
          }));
          
          setSuggestions(mappedSuggestions);
          setShowDropdown(true);
          setNoResults(false);

          if (truncated.length === maxLength && !cliente) {
             const exactMatch = mappedSuggestions.find((c: Cliente) => (tipoComprobante === 'Factura' ? c.ruc === truncated : c.dni === truncated));
             if (exactMatch) {
                onClienteChange(exactMatch);
                setShowDropdown(false);
             }
          }
        } else {
          setSuggestions([]);
          setShowDropdown(false);
          if (truncated.length === maxLength) {
            onClienteChange(null);
            setNoResults(true);
          }
        }
      } catch (error) {
        console.error('Error searching client:', error);
        setSuggestions([]);
        setShowDropdown(false);
        if (truncated.length === maxLength) {
          setNoResults(true);
        }
      } finally {
        setIsSearchingAPI(false);
      }
    }, 400);
  };

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-md font-bold text-gray-800 flex items-center gap-2">
          <span>👤 Datos del Cliente</span>
        </h2>
        <span className="text-xs font-semibold text-gray-400 bg-gray-50 px-2 py-0.5 rounded">
          POS Caja
        </span>
      </div>

      <div className="space-y-4">
        {/* Type of Receipt Selector */}
        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
            Tipo de Comprobante
          </label>
          <div className="flex gap-2 p-1 bg-gray-50 rounded-lg border border-gray-100">
            {(['Boleta', 'Factura'] as const).map((tipo) => (
              <button
                key={tipo}
                type="button"
                onClick={() => handleTipoComprobanteChange(tipo)}
                className={`flex-1 py-2 px-3 rounded-md text-xs font-bold transition-all duration-200 ${
                  tipoComprobante === tipo
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                {tipo}
              </button>
            ))}
          </div>
        </div>

        {/* DNI/RUC Input */}
        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 flex items-center justify-between">
            <span>
              {tipoComprobante === 'Factura' ? 'RUC (Obligatorio)' : 'DNI (Opcional)'}
            </span>
            {isSearchingAPI && (
              <span className="text-blue-500 font-medium text-[11px] animate-pulse">
                Buscando en Sunat/Reniec...
              </span>
            )}
          </label>
          <div className="relative" ref={dropdownRef}>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearchDNIRUC(e.target.value)}
              onFocus={() => { if (suggestions.length > 0) setShowDropdown(true); }}
              maxLength={tipoComprobante === 'Factura' ? 11 : 8}
              placeholder={
                tipoComprobante === 'Factura'
                  ? 'Ingresa RUC (mínimo 4 dígitos)'
                  : 'Ingresa DNI (mínimo 4 dígitos)'
              }
              className={`w-full pl-3 pr-10 py-2 border rounded-lg text-sm transition-all focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                tipoComprobante === 'Factura' && !cliente
                  ? 'border-amber-300 bg-amber-50/20'
                  : 'border-gray-200'
              }`}
            />
            <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
              {tipoComprobante === 'Factura' ? '🏢' : '🆔'}
            </div>
            
            {showDropdown && suggestions.length > 0 && (
              <ul className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                {suggestions.map((sug) => (
                  <li
                    key={sug.id}
                    onClick={() => {
                      onClienteChange(sug);
                      setSearchQuery(tipoComprobante === 'Factura' ? (sug.ruc || '') : (sug.dni || ''));
                      setShowDropdown(false);
                    }}
                    className="px-3 py-2 text-sm hover:bg-blue-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                  >
                    <div className="font-semibold text-gray-800">{sug.nombre}</div>
                    <div className="text-xs text-gray-500">
                      {sug.dni && `DNI: ${sug.dni}`} {sug.ruc && `RUC: ${sug.ruc}`}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {noResults && (
            <p className="text-[11px] text-red-500 mt-1 font-medium">
              ⚠️ No se encontró ningún cliente con ese documento.
            </p>
          )}
        </div>

        {/* Selected Customer Panel */}
        {cliente ? (
          <div className="bg-emerald-50/50 border border-emerald-100 rounded-lg p-3.5 space-y-1 relative">
            <div className="absolute right-2 top-2">
              <span className="text-emerald-600 bg-emerald-100 text-[10px] font-bold px-1.5 py-0.5 rounded">
                Seleccionado
              </span>
            </div>
            <p className="text-xs font-bold text-emerald-900 pr-16">{cliente.nombre}</p>
            {cliente.dni && (
              <p className="text-[11px] text-emerald-700">DNI: {cliente.dni}</p>
            )}
            {cliente.ruc && (
              <p className="text-[11px] text-emerald-700">RUC: {cliente.ruc}</p>
            )}
            {cliente.email && (
              <p className="text-[11px] text-emerald-600 truncate">{cliente.email}</p>
            )}
            <button
              type="button"
              onClick={() => {
                onClienteChange(null);
                setSearchQuery('');
              }}
              className="text-[11px] text-red-600 hover:text-red-800 mt-2 font-semibold block transition-colors"
            >
              Remover Cliente
            </button>
          </div>
        ) : (
          tipoComprobante === 'Factura' && (
            <div className="bg-amber-50 border border-amber-100 text-amber-800 text-[11px] p-3 rounded-lg flex gap-2">
              <span className="text-md">⚠️</span>
              <div>
                <p className="font-bold">Facturación requiere RUC</p>
                <p className="opacity-90">Debe buscar y asociar un cliente con RUC válido para completar la venta.</p>
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}
