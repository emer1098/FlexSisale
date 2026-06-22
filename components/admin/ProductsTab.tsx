'use client';

import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api';
import { Button } from '@/components/ui/button';

interface Producto {
  _id: string;
  codigo: string;
  nombre: string;
  precioUnitario: number;
  precioMayorista?: number;
  costoUnitario: number;
  stock: number;
  categoria: string;
  estado: string;
}

export default function ProductsTab() {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ precioUnitario: '', precioMayorista: '', costoUnitario: '', stock: '' });
  const [formData, setFormData] = useState({
    codigo: '',
    nombre: '',
    precioUnitario: '',
    precioMayorista: '',
    costoUnitario: '',
    stock: '',
    categoria: '',
  });

  useEffect(() => {
    loadProductos();
  }, []);

  const loadProductos = async () => {
    try {
      const response = await apiClient.get('/productos?limit=100');
      setProductos(response.productos);
    } catch (error) {
      console.error('Error loading products:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/productos', {
        codigo: formData.codigo,
        nombre: formData.nombre,
        precioUnitario: parseFloat(formData.precioUnitario),
        precioMayorista: formData.precioMayorista ? parseFloat(formData.precioMayorista) : undefined,
        costoUnitario: parseFloat(formData.costoUnitario || '0'),
        stock: parseInt(formData.stock),
        categoria: formData.categoria,
      });
      setFormData({ codigo: '', nombre: '', precioUnitario: '', precioMayorista: '', costoUnitario: '', stock: '', categoria: '' });
      setShowForm(false);
      loadProductos();
    } catch (error: any) {
      alert(error.message);
    }
  };

  const handleEditClick = (producto: Producto) => {
    setEditingId(producto._id);
    setEditForm({
      precioUnitario: producto.precioUnitario.toString(),
      precioMayorista: (producto.precioMayorista ?? '').toString(),
      costoUnitario: (producto.costoUnitario || 0).toString(),
      stock: producto.stock.toString(),
    });
  };

  const handleSaveEdit = async (id: string) => {
    try {
      await apiClient.put(`/productos/${id}`, {
        precioUnitario: parseFloat(editForm.precioUnitario),
        precioMayorista: editForm.precioMayorista ? parseFloat(editForm.precioMayorista) : null,
        costoUnitario: parseFloat(editForm.costoUnitario || '0'),
        stock: parseInt(editForm.stock),
      });
      setEditingId(null);
      loadProductos();
    } catch (error: any) {
      alert(error.message);
    }
  };

  const categorias = ['Todas', ...Array.from(new Set(productos.map((p) => p.categoria)))];
  const filteredProductos = selectedCategory === 'Todas' ? productos : productos.filter((p) => p.categoria === selectedCategory);

  if (isLoading) return <div className="p-8">Cargando...</div>;

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Gestión de Productos</h1>
        <Button onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancelar' : 'Nuevo Producto'}
        </Button>
      </div>

      {showForm && (
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
            <input
              type="text"
              placeholder="Código"
              value={formData.codigo}
              onChange={(e) => setFormData({ ...formData, codigo: e.target.value })}
              required
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="text"
              placeholder="Nombre"
              value={formData.nombre}
              onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
              required
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="number"
              step="0.01"
              placeholder="Precio Venta"
              value={formData.precioUnitario}
              onChange={(e) => setFormData({ ...formData, precioUnitario: e.target.value })}
              required
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="number"
              step="0.01"
              placeholder="Precio por Mayor (Opcional)"
              value={formData.precioMayorista}
              onChange={(e) => setFormData({ ...formData, precioMayorista: e.target.value })}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="number"
              step="0.01"
              placeholder="Costo"
              value={formData.costoUnitario}
              onChange={(e) => setFormData({ ...formData, costoUnitario: e.target.value })}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="number"
              placeholder="Stock"
              value={formData.stock}
              onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
              required
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="text"
              placeholder="Categoría"
              value={formData.categoria}
              onChange={(e) => setFormData({ ...formData, categoria: e.target.value })}
              required
              className="col-span-2 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
            <Button type="submit" className="col-span-2">
              Crear Producto
            </Button>
          </form>
        </div>
      )}

      {/* Category Filter */}
      <div className="mb-6 flex gap-2 overflow-x-auto pb-2">
        {categorias.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
              selectedCategory === cat
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200 shadow-sm'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-3 text-left font-semibold text-gray-700">Código</th>
              <th className="px-6 py-3 text-left font-semibold text-gray-700">Nombre</th>
              <th className="px-6 py-3 text-right font-semibold text-gray-700">Costo</th>
              <th className="px-6 py-3 text-right font-semibold text-gray-700">Precio Venta</th>
              <th className="px-6 py-3 text-right font-semibold text-gray-700">P. Mayorista</th>
              <th className="px-6 py-3 text-right font-semibold text-gray-700">Stock</th>
              <th className="px-6 py-3 text-left font-semibold text-gray-700">Categoría</th>
              <th className="px-6 py-3 text-center font-semibold text-gray-700">Estado</th>
              <th className="px-6 py-3 text-center font-semibold text-gray-700">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {filteredProductos.map((producto) => (
              <tr key={producto._id} className="hover:bg-gray-50">
                <td className="px-6 py-4">{producto.codigo}</td>
                <td className="px-6 py-4 font-medium text-gray-900">{producto.nombre}</td>
                <td className="px-6 py-4 text-right">
                  {editingId === producto._id ? (
                    <input
                      type="number"
                      step="0.01"
                      className="w-20 px-2 py-1 border border-blue-500 rounded text-right focus:outline-none focus:ring-1 focus:ring-blue-500"
                      value={editForm.costoUnitario}
                      onChange={(e) => setEditForm({ ...editForm, costoUnitario: e.target.value })}
                    />
                  ) : (
                    `S/ ${(producto.costoUnitario || 0).toFixed(2)}`
                  )}
                </td>
                <td className="px-6 py-4 text-right">
                  {editingId === producto._id ? (
                    <input
                      type="number"
                      step="0.01"
                      className="w-20 px-2 py-1 border border-blue-500 rounded text-right focus:outline-none focus:ring-1 focus:ring-blue-500"
                      value={editForm.precioUnitario}
                      onChange={(e) => setEditForm({ ...editForm, precioUnitario: e.target.value })}
                    />
                  ) : (
                    `S/ ${producto.precioUnitario.toFixed(2)}`
                  )}
                </td>
                <td className="px-6 py-4 text-right">
                  {editingId === producto._id ? (
                    <input
                      type="number"
                      step="0.01"
                      placeholder="N/A"
                      className="w-20 px-2 py-1 border border-blue-500 rounded text-right focus:outline-none focus:ring-1 focus:ring-blue-500"
                      value={editForm.precioMayorista}
                      onChange={(e) => setEditForm({ ...editForm, precioMayorista: e.target.value })}
                    />
                  ) : (
                    producto.precioMayorista ? `S/ ${producto.precioMayorista.toFixed(2)}` : 'N/A'
                  )}
                </td>
                <td
                  className={`px-6 py-4 text-right font-medium ${
                    !editingId && producto.stock === 0 ? 'text-red-600' : (!editingId ? 'text-green-600' : '')
                  }`}
                >
                  {editingId === producto._id ? (
                    <input
                      type="number"
                      className="w-20 px-2 py-1 border border-blue-500 rounded text-right text-gray-900 font-normal focus:outline-none focus:ring-1 focus:ring-blue-500"
                      value={editForm.stock}
                      onChange={(e) => setEditForm({ ...editForm, stock: e.target.value })}
                    />
                  ) : (
                    producto.stock
                  )}
                </td>
                <td className="px-6 py-4">{producto.categoria}</td>
                <td className="px-6 py-4 text-center">
                  <span
                    className={`px-2 py-1 rounded text-xs font-medium ${
                      producto.estado === 'Activo'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    {producto.estado}
                  </span>
                </td>
                <td className="px-6 py-4 text-center">
                  {editingId === producto._id ? (
                    <div className="flex gap-3 justify-center">
                      <button onClick={() => handleSaveEdit(producto._id)} className="text-green-600 hover:text-green-800 text-sm font-semibold">Guardar</button>
                      <button onClick={() => setEditingId(null)} className="text-gray-500 hover:text-gray-700 text-sm font-medium">Cancelar</button>
                    </div>
                  ) : (
                    <button onClick={() => handleEditClick(producto)} className="text-blue-600 hover:text-blue-800 text-sm font-medium">Editar</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
