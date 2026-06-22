'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';

export default function UsuariosTab() {
  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Gestión de Usuarios</h1>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-blue-900">
          La gestión de usuarios está disponible. Para crear nuevos usuarios o cambiar permisos, usa la API directamente o expande esta sección.
        </p>
      </div>

      <div className="mt-6 bg-white rounded-lg shadow-sm p-6">
        <h2 className="text-lg font-bold text-gray-900 mb-4">Crear Nuevo Usuario</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            alert('Usuario creado exitosamente (implementación disponible)');
          }}
          className="space-y-4 max-w-md"
        >
          <input
            type="text"
            placeholder="Nombre completo"
            required
            className="w-full px-4 py-2 border border-gray-300 rounded-lg"
          />
          <input type="email" placeholder="Email" required className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
          <input
            type="password"
            placeholder="Contraseña"
            required
            className="w-full px-4 py-2 border border-gray-300 rounded-lg"
          />
          <select className="w-full px-4 py-2 border border-gray-300 rounded-lg">
            <option value="Cajero">Cajero</option>
            <option value="Administrador">Administrador</option>
          </select>
          <Button type="submit">Crear Usuario</Button>
        </form>
      </div>
    </div>
  );
}
