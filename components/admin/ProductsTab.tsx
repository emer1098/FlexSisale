'use client';

import { useEffect, useState, useRef } from 'react';
import { apiClient } from '@/lib/api';
import { Button } from '@/components/ui/button';

const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:5000';

interface Producto {
  _id: string;
  codigo: string;
  nombre: string;
  imagen?: string;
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
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [uploadingImg, setUploadingImg] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const editFileInputRef = useRef<HTMLInputElement>(null);
  const [formData, setFormData] = useState({
    codigo: '',
    nombre: '',
    imagen: '',
    precioUnitario: '',
    precioMayorista: '',
    costoUnitario: '',
    stock: '',
    categoria: '',
  });
  const [editImagen, setEditImagen] = useState('');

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

  const handleUpload = async (file: File, onUrl: (url: string) => void) => {
    setUploadingImg(true);
    try {
      const form = new FormData();
      form.append('imagen', file);
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_URL}/api/upload`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'No se pudo subir la imagen');
      }

      onUrl(data.url);
    } catch (err) {
      console.error('Upload error:', err);
      alert(err instanceof Error ? err.message : 'No se pudo subir la imagen');
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/productos', {
        codigo: formData.codigo,
        nombre: formData.nombre,
        imagen: formData.imagen || undefined,
        precioUnitario: parseFloat(formData.precioUnitario),
        precioMayorista: formData.precioMayorista ? parseFloat(formData.precioMayorista) : undefined,
        costoUnitario: parseFloat(formData.costoUnitario || '0'),
        stock: parseInt(formData.stock),
        categoria: formData.categoria,
      });
      setFormData({ codigo: '', nombre: '', imagen: '', precioUnitario: '', precioMayorista: '', costoUnitario: '', stock: '', categoria: '' });
      setShowForm(false);
      loadProductos();
    } catch (error: any) {
      alert(error.message);
    }
  };

  const handleEditClick = (producto: Producto) => {
    setEditingId(producto._id);
    setEditImagen(producto.imagen || '');
    setEditForm({
      precioUnitario: producto.precioUnitario.toString(),
      precioMayorista: (producto.precioMayorista ?? '').toString(),
      costoUnitario: (producto.costoUnitario || 0).toString(),
      stock: producto.stock.toString(),
    });
  };

  const handleSaveEdit = async (id: string) => {
    try {
      const data: any = {
        precioUnitario: parseFloat(editForm.precioUnitario),
        precioMayorista: editForm.precioMayorista ? parseFloat(editForm.precioMayorista) : null,
        costoUnitario: parseFloat(editForm.costoUnitario || '0'),
        stock: parseInt(editForm.stock),
      };
      if (editImagen) data.imagen = editImagen;
      await apiClient.put(`/productos/${id}`, data);
      setEditingId(null);
      loadProductos();
    } catch (error: any) {
      alert(error.message);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiClient.delete(`/productos/${id}`);
      setDeletingId(null);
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
            <div className="col-span-2">
              <div className="flex gap-2 items-center">
                <input
                  type="text"
                  placeholder="URL de imagen (opcional)"
                  value={formData.imagen}
                  onChange={(e) => setFormData({ ...formData, imagen: e.target.value })}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleUpload(file, (url) => setFormData({ ...formData, imagen: url }));
                  }}
                />
                <Button type="button" variant="secondary" onClick={() => fileInputRef.current?.click()} disabled={uploadingImg}>
                  {uploadingImg ? 'Subiendo...' : 'Subir'}
                </Button>
              </div>
              {formData.imagen && (
                <div className="mt-2">
                  <img src={formData.imagen.startsWith('http') ? formData.imagen : `${API_URL}${formData.imagen}`} alt="Preview" className="w-16 h-16 object-cover rounded border" />
                </div>
              )}
            </div>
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
              <th className="px-6 py-3 text-left font-semibold text-gray-700">Imagen</th>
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
                <td className="px-6 py-4">
                  <div className="w-12 h-12 rounded-lg overflow-hidden border border-gray-200 bg-gray-50 flex items-center justify-center">
                    {producto.imagen ? (
                      <img
                        src={producto.imagen.startsWith('http') ? producto.imagen : `${API_URL}${producto.imagen}`}
                        alt={producto.nombre}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-lg text-gray-300">📦</span>
                    )}
                  </div>
                </td>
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
                    <div className="flex flex-col gap-2 items-center">
                      <div className="flex gap-2 items-center">
                        <input
                          type="text"
                          placeholder="URL imagen"
                          value={editImagen}
                          onChange={(e) => setEditImagen(e.target.value)}
                          className="w-24 px-2 py-1 text-xs border border-blue-500 rounded"
                        />
                        <input
                          ref={editFileInputRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleUpload(file, (url) => setEditImagen(url));
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => editFileInputRef.current?.click()}
                          className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded hover:bg-blue-200 border border-blue-200 font-medium"
                        >
                          Subir Archivo
                        </button>
                      </div>
                      {editImagen && (
                        <img src={editImagen.startsWith('http') ? editImagen : `${API_URL}${editImagen}`} alt="" className="w-10 h-10 object-cover rounded border" />
                      )}
                      <div className="flex gap-3">
                        <button onClick={() => handleSaveEdit(producto._id)} className="text-green-600 hover:text-green-800 text-sm font-semibold">Guardar</button>
                        <button onClick={() => setEditingId(null)} className="text-gray-500 hover:text-gray-700 text-sm font-medium">Cancelar</button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex gap-3 justify-center">
                      <button onClick={() => handleEditClick(producto)} className="text-blue-600 hover:text-blue-800 text-sm font-medium">Editar</button>
                      {deletingId === producto._id ? (
                        <div className="flex gap-2 items-center">
                          <span className="text-xs text-red-600 font-medium">¿Eliminar?</span>
                          <button onClick={() => handleDelete(producto._id)} className="text-red-600 hover:text-red-800 text-sm font-semibold">Sí</button>
                          <button onClick={() => setDeletingId(null)} className="text-gray-500 hover:text-gray-700 text-sm font-medium">No</button>
                        </div>
                      ) : (
                        <button onClick={() => setDeletingId(producto._id)} className="text-red-500 hover:text-red-700 text-sm font-medium">Eliminar</button>
                      )}
                    </div>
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
