'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiClient } from './api';

export interface Usuario {
  id: string;
  nombre: string;
  email: string;
  rol: 'Administrador' | 'Cajero';
  estado?: string;
  ultimoAcceso?: string;
}

interface AuthContextType {
  usuario: Usuario | null;
  isLoading: boolean;
  login: (email: string, contraseña: string) => Promise<void>;
  logout: () => void;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      apiClient.setToken(token);
      obtenerPerfil();
    } else {
      setIsLoading(false);
    }
  }, []);

  const obtenerPerfil = async () => {
    try {
      const response = await apiClient.get('/auth/perfil');
      setUsuario(response.usuario);
    } catch (error: any) {
      const isAuthError = error.message && (
        error.message.includes('expirado') || 
        error.message.includes('inválido') || 
        error.message.includes('autorizado')
      );
      if (isAuthError) {
        console.warn('Sesión expirada o inválida, limpiando credenciales locales.');
      } else {
        console.error('Error fetching profile:', error);
      }
      localStorage.removeItem('token');
      apiClient.clearToken();
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, contraseña: string) => {
    try {
      const response = await apiClient.post('/auth/login', { email, contraseña });
      apiClient.setToken(response.token);
      setUsuario(response.usuario);
    } catch (error) {
      throw error;
    }
  };

  const logout = () => {
    apiClient.clearToken();
    setUsuario(null);
  };

  return (
    <AuthContext.Provider
      value={{
        usuario,
        isLoading,
        login,
        logout,
        isAdmin: usuario?.rol === 'Administrador',
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
