'use client';

import { Button } from '@/components/ui/button';

interface CheckoutPanelProps {
  subtotal: number;
  igv: number;
  descuento: number;
  total: number;
  metodoPago: 'Efectivo' | 'Tarjeta' | 'Transferencia';
  onMetodoPagoChange: (metodo: 'Efectivo' | 'Tarjeta' | 'Transferencia') => void;
  descuentoManual: number;
  onDescuentoChange: (descuento: number) => void;
  tipoDescuento: 'monto' | 'porcentaje';
  onTipoDescuentoChange: (tipo: 'monto' | 'porcentaje') => void;
  tipoComprobante: 'Boleta' | 'Factura';
  onCompleteVenta: () => void;
  isProcessing: boolean;
}

export default function CheckoutPanel({
  subtotal,
  igv,
  descuento,
  total,
  metodoPago,
  onMetodoPagoChange,
  descuentoManual,
  onDescuentoChange,
  tipoDescuento,
  onTipoDescuentoChange,
  tipoComprobante,
  onCompleteVenta,
  isProcessing,
}: CheckoutPanelProps) {
  const subtotalTotal = total + descuento;

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-md font-bold text-gray-800 flex items-center gap-2">
          <span>💳 Pago y Totales</span>
        </h2>
      </div>

      <div className="space-y-4">
        {/* Discount input */}
        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
            Descuento
          </label>
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <input
                type="number"
                value={descuentoManual === 0 ? '' : descuentoManual}
                onChange={(e) => onDescuentoChange(Math.max(0, parseFloat(e.target.value) || 0))}
                min="0"
                placeholder="0.00"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400">
                {tipoDescuento === 'porcentaje' ? '%' : 'S/.'}
              </span>
            </div>
            <div className="flex rounded-lg border border-gray-200 overflow-hidden">
              <button
                type="button"
                onClick={() => onTipoDescuentoChange('monto')}
                className={`px-2.5 py-2 text-xs font-bold transition-colors ${
                  tipoDescuento === 'monto'
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-500 hover:text-gray-700'
                }`}
              >
                S/.
              </button>
              <button
                type="button"
                onClick={() => onTipoDescuentoChange('porcentaje')}
                className={`px-2.5 py-2 text-xs font-bold transition-colors ${
                  tipoDescuento === 'porcentaje'
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-500 hover:text-gray-700'
                }`}
              >
                %
              </button>
            </div>
          </div>
        </div>

        {/* Payment Method */}
        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
            Método de Pago
          </label>
          <select
            value={metodoPago}
            onChange={(e) =>
              onMetodoPagoChange(e.target.value as 'Efectivo' | 'Tarjeta' | 'Transferencia')
            }
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="Efectivo">💵 Efectivo</option>
            <option value="Tarjeta">💳 Tarjeta de Crédito/Débito</option>
            <option value="Transferencia">📲 Transferencia Bancaria</option>
          </select>
        </div>

        {/* Totals Breakdown */}
        <div className="bg-gray-50/50 rounded-xl p-4 border border-gray-100 space-y-3.5 mt-2">
          <div className="flex justify-between text-xs text-gray-500 font-bold uppercase tracking-wider">
            <span>Resumen del Cobro</span>
            <span>Montos</span>
          </div>

          <div className="space-y-2 text-sm pt-2 border-t border-gray-200/60">
            <div className="flex justify-between text-gray-600">
              <span>Subtotal:</span>
              <span className="font-semibold">S/ {subtotalTotal.toFixed(2)}</span>
            </div>
            {descuento > 0 && (
              <div className="flex justify-between text-emerald-600 font-medium">
                <span>Descuento aplicado:</span>
                <span>-S/ {descuento.toFixed(2)}</span>
              </div>
            )}
            {tipoComprobante === 'Factura' && (
              <div className="flex justify-between text-gray-600">
                <span>IGV (18%):</span>
                <span className="font-semibold">S/ {igv.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-extrabold border-t border-gray-200/80 pt-3 text-gray-800">
              <span>Total a Pagar:</span>
              <span className="text-xl text-blue-600">S/ {total.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Complete Sale Button */}
        <Button
          onClick={onCompleteVenta}
          disabled={isProcessing}
          className={`w-full text-white py-3.5 rounded-xl font-extrabold text-md shadow-md transition-all duration-200 ${
            isProcessing
              ? 'bg-gray-400 cursor-not-allowed'
              : 'bg-emerald-600 hover:bg-emerald-700 hover:shadow-lg'
          }`}
        >
          {isProcessing ? (
            <span className="flex items-center justify-center gap-2">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              Procesando venta...
            </span>
          ) : (
            'Completar y Generar Venta'
          )}
        </Button>
      </div>
    </div>
  );
}
