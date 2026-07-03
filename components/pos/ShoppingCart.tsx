'use client';

import { CartItem } from './POSInterface';

const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:5000';

interface ShoppingCartProps {
  items: CartItem[];
  onRemove: (productoId: string) => void;
  onUpdateQuantity: (productoId: string, cantidad: number) => void;
}

export default function ShoppingCart({ items, onRemove, onUpdateQuantity }: ShoppingCartProps) {
  const imgSrc = (imagen?: string) => {
    if (!imagen) return '';
    return imagen.startsWith('http') ? imagen : `${API_URL}${imagen}`;
  };

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 flex flex-col h-full overflow-hidden">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
          <span>🛒 Carrito de Compras</span>
          <span className="text-xs bg-blue-50 text-blue-600 font-bold px-2 py-0.5 rounded-full">
            {items.reduce((sum, item) => sum + item.cantidad, 0)} items
          </span>
        </h2>
        {items.length > 0 && (
          <span className="text-xs text-gray-400 font-medium">
            * Más de 3 unidades aplica Precio por Mayor
          </span>
        )}
      </div>

      {items.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-16 text-center">
          <span className="text-4xl mb-3">🧺</span>
          <p className="text-gray-400 text-sm font-medium">El carrito está vacío</p>
          <p className="text-gray-300 text-xs mt-1">Busca y agrega productos para comenzar la venta</p>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 text-xs font-bold text-gray-400 uppercase tracking-wider">
                <th className="pb-3 pl-2">Producto</th>
                <th className="pb-3 text-center">Cantidad</th>
                <th className="pb-3 text-right">Precio Unit.</th>
                <th className="pb-3 text-right">Subtotal</th>
                <th className="pb-3 text-center w-12">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-sm">
              {items.map((item) => {
                const isWholesale = item.cantidad > 3;
                const originalPrice = item.producto.precioUnitario;
                
                return (
                  <tr key={item.producto.id} className="hover:bg-gray-50/50 group transition-colors">
                    {/* Product Name, Image & Code */}
                    <td className="py-3 pl-2">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg overflow-hidden border border-gray-100 bg-gray-50 flex-shrink-0 flex items-center justify-center">
                          {item.producto.imagen ? (
                            <img src={imgSrc(item.producto.imagen)} alt={item.producto.nombre} className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-sm text-gray-300">📦</span>
                          )}
                        </div>
                        <div>
                          <p className="font-bold text-gray-800 group-hover:text-blue-600 transition-colors">
                            {item.producto.nombre}
                          </p>
                          <p className="text-[11px] text-gray-400 font-mono mt-0.5">
                            Cód: {item.producto.codigo}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Quantity Input */}
                    <td className="py-3 text-center">
                      <div className="inline-flex items-center border border-gray-200 rounded-lg overflow-hidden bg-white shadow-sm">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.producto.id, item.cantidad - 1)}
                          className="px-2 py-1 text-gray-500 hover:bg-gray-100 font-bold transition-colors"
                        >
                          -
                        </button>
                        <input
                          type="number"
                          min="1"
                          value={item.cantidad}
                          onChange={(e) => onUpdateQuantity(item.producto.id, parseInt(e.target.value) || 1)}
                          className="w-10 text-center font-semibold text-gray-800 text-xs focus:outline-none border-x border-gray-100"
                        />
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.producto.id, item.cantidad + 1)}
                          className="px-2 py-1 text-gray-500 hover:bg-gray-100 font-bold transition-colors"
                        >
                          +
                        </button>
                      </div>
                    </td>

                    {/* Price and Wholesale Badge */}
                    <td className="py-3 text-right">
                      {isWholesale ? (
                        <div className="flex flex-col items-end">
                          <span className="text-xs text-gray-400 line-through">
                            S/ {originalPrice.toFixed(2)}
                          </span>
                          <span className="font-bold text-emerald-600">
                            S/ {item.precioUnitario.toFixed(2)}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-[9px] font-extrabold bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded-full mt-1 border border-emerald-100 animate-fade-in">
                            ✨ Mayorista
                          </span>
                        </div>
                      ) : (
                        <span className="font-semibold text-gray-700">
                          S/ {item.precioUnitario.toFixed(2)}
                        </span>
                      )}
                    </td>

                    {/* Subtotal */}
                    <td className="py-3 text-right font-bold text-gray-900">
                      S/ {item.subtotal.toFixed(2)}
                    </td>

                    {/* Delete button */}
                    <td className="py-3 text-center">
                      <button
                        type="button"
                        onClick={() => onRemove(item.producto.id)}
                        className="text-red-400 hover:text-red-600 hover:bg-red-50 p-1.5 rounded-lg transition-all"
                        title="Eliminar producto"
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
