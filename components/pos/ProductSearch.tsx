'use client';

import { useState, useEffect, useRef } from 'react';
import { apiClient } from '@/lib/api';
import { Button } from '@/components/ui/button';

interface Producto {
  _id: string;
  nombre: string;
  codigo: string;
  precioUnitario: number;
  stock: number;
}

interface ProductSearchProps {
  onAddToCart: (producto: Producto) => void;
}

export default function ProductSearch({ onAddToCart }: ProductSearchProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Producto[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [recentProducts, setRecentProducts] = useState<Producto[]>([]);
  const searchTimeout = useRef<NodeJS.Timeout>();

  useEffect(() => {
    loadRecentProducts();
  }, []);

  const loadRecentProducts = async () => {
    try {
      const response = await apiClient.get('/productos?limit=8');
      setRecentProducts(response.productos);
    } catch (error) {
      console.error('Error loading products:', error);
    }
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    clearTimeout(searchTimeout.current);

    if (query.length < 2) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);

    // Debounce search
    searchTimeout.current = setTimeout(async () => {
      try {
        const response = await apiClient.get(`/productos/buscar?q=${encodeURIComponent(query)}`);
        setSearchResults(response.productos);
      } catch (error) {
        console.error('Error searching products:', error);
      } finally {
        setIsSearching(false);
      }
    }, 200);
  };

  const productsToDisplay = searchQuery.length > 0 ? searchResults : recentProducts;

  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <div className="mb-6">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => handleSearch(e.target.value)}
          placeholder="Buscar por código o nombre de producto..."
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        {isSearching && <p className="text-xs text-gray-500 mt-2">Buscando...</p>}
      </div>

      <div className="grid grid-cols-4 gap-4">
        {productsToDisplay.map((producto) => (
          <div
            key={producto._id}
            className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
          >
            <div className="mb-3">
              <p className="font-semibold text-sm text-gray-900">{producto.nombre}</p>
              <p className="text-xs text-gray-600">{producto.codigo}</p>
            </div>

            <div className="mb-4">
              <p className="text-lg font-bold text-blue-600">S/ {producto.precioUnitario.toFixed(2)}</p>
              <p className="text-xs text-gray-600">Stock: {producto.stock}</p>
            </div>

            <Button
              onClick={() => onAddToCart(producto)}
              disabled={producto.stock === 0}
              className="w-full text-sm"
            >
              {producto.stock === 0 ? 'Sin stock' : 'Agregar'}
            </Button>
          </div>
        ))}
      </div>

      {productsToDisplay.length === 0 && searchQuery.length > 0 && (
        <div className="text-center py-8">
          <p className="text-gray-500">No se encontraron productos</p>
        </div>
      )}
    </div>
  );
}
