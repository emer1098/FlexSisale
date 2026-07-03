'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { apiClient } from '@/lib/api';

export default function UsuariosTab() {
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [contraseña, setContraseña] = useState('');
  const [rol, setRol] = useState('Cajero');
  const [isLoading, setIsLoading] = useState(false);
  const [mensaje, setMensaje] = useState({ tipo: '', texto: '' });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setMensaje({ tipo: '', texto: '' });

    try {
      await apiClient.post('/auth/registro', {
        nombre,
        email,
        contraseña,
        rol,
      });
      setMensaje({ tipo: 'success', texto: 'Usuario creado exitosamente' });
      setNombre('');
      setEmail('');
      setContraseña('');
      setRol('Cajero');
    } catch (error: any) {
      setMensaje({ tipo: 'error', texto: error.message || 'Error al crear usuario' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Gestión de Usuarios</h1>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-blue-900">
          Usa el siguiente formulario para crear nuevos usuarios.
        </p>
      </div>

      <div className="mt-6 bg-white rounded-lg shadow-sm p-6">
        <h2 className="text-lg font-bold text-gray-900 mb-4">Crear Nuevo Usuario</h2>
        {mensaje.texto && (
          <div className={`mb-4 p-3 rounded ${mensaje.tipo === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
            {mensaje.texto}
          </div>
        )}
        <form
          onSubmit={handleSubmit}
          className="space-y-4 max-w-md"
        >
          <input
            type="text"
            placeholder="Nombre completo"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            required
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <input 
            type="email" 
            placeholder="Email" 
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required 
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" 
          />
          <input
            type="password"
            placeholder="Contraseña"
            value={contraseña}
            onChange={(e) => setContraseña(e.target.value)}
            required
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <select 
            value={rol}
            onChange={(e) => setRol(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="Cajero">Cajero</option>
            <option value="Administrador">Administrador</option>
          </select>
          <Button type="submit" disabled={isLoading} className="w-full">
            {isLoading ? 'Creando...' : 'Crear Usuario'}
          </Button>
        </form>
      </div>
    </div>
  );
}

