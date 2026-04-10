'use client';

import { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';

export interface Client {
  _id: string;
  name: string;
  documentType: 'DNI' | 'RUC' | 'CE' | 'PASSPORT';
  documentNumber: string;
  phone: string;
  email: string;
  address?: string;
  city?: string;
  district?: string;
  isActive: boolean;
  totalPurchases: number;
  lastPurchaseDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

interface AuthState {
  client: Client | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

type AuthAction =
  | { type: 'LOGIN'; payload: Client }
  | { type: 'LOGOUT' }
  | { type: 'UPDATE_CLIENT'; payload: Client }
  | { type: 'SET_LOADING'; payload: boolean };

const initialState: AuthState = {
  client: null,
  isAuthenticated: false,
  isLoading: true,
};

function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'LOGIN':
      return {
        ...state,
        client: action.payload,
        isAuthenticated: true,
        isLoading: false,
      };
    case 'LOGOUT':
      return {
        ...state,
        client: null,
        isAuthenticated: false,
        isLoading: false,
      };
    case 'UPDATE_CLIENT':
      return {
        ...state,
        client: action.payload,
      };
    case 'SET_LOADING':
      return {
        ...state,
        isLoading: action.payload,
      };
    default:
      return state;
  }
}

interface AuthContextType {
  state: AuthState;
  login: (email: string, password: string) => Promise<{ success: boolean; message?: string }>;
  register: (clientData: RegisterData) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;
  updateClient: (clientData: Client) => void;
  refreshClient: () => Promise<void>;
}

export interface RegisterData {
  name: string;
  documentType: 'DNI' | 'RUC' | 'CE' | 'PASSPORT';
  documentNumber: string;
  phone: string;
  email: string;
  password: string;
  address?: string;
  city?: string;
  district?: string;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Cargar cliente desde localStorage al iniciar
  useEffect(() => {
    const loadClient = async () => {
      try {
        const storedClient = localStorage.getItem('client');
        if (storedClient) {
          const client = JSON.parse(storedClient);
          // Verificar que el cliente sigue siendo válido
          const response = await fetch('/api/auth/client/me', {
            headers: {
              'x-client-id': client._id,
            },
          });
          
          if (response.ok) {
            const data = await response.json();
            if (data.success) {
              dispatch({ type: 'LOGIN', payload: data.client });
              // Actualizar localStorage con datos actualizados
              localStorage.setItem('client', JSON.stringify(data.client));
            } else {
              // Cliente inválido, limpiar
              localStorage.removeItem('client');
              dispatch({ type: 'LOGOUT' });
            }
          } else {
            // Error al verificar, limpiar
            localStorage.removeItem('client');
            dispatch({ type: 'LOGOUT' });
          }
        } else {
          dispatch({ type: 'SET_LOADING', payload: false });
        }
      } catch (error) {
        console.error('Error loading client:', error);
        localStorage.removeItem('client');
        dispatch({ type: 'LOGOUT' });
      }
    };

    loadClient();
  }, []);

  const login = async (email: string, password: string) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      
      const response = await fetch('/api/auth/client/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (data.success && data.client) {
        dispatch({ type: 'LOGIN', payload: data.client });
        localStorage.setItem('client', JSON.stringify(data.client));
        return { success: true };
      } else {
        dispatch({ type: 'SET_LOADING', payload: false });
        return { success: false, message: data.message || 'Error al iniciar sesión' };
      }
    } catch {
      dispatch({ type: 'SET_LOADING', payload: false });
      return { success: false, message: 'Error de conexión' };
    }
  };

  const register = async (clientData: RegisterData) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      
      const response = await fetch('/api/auth/client/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(clientData),
      });

      const data = await response.json();

      if (data.success && data.client) {
        dispatch({ type: 'LOGIN', payload: data.client });
        localStorage.setItem('client', JSON.stringify(data.client));
        return { success: true };
      } else {
        dispatch({ type: 'SET_LOADING', payload: false });
        return { success: false, message: data.message || 'Error al registrar' };
      }
    } catch {
      dispatch({ type: 'SET_LOADING', payload: false });
      return { success: false, message: 'Error de conexión' };
    }
  };

  const logout = () => {
    try {
      localStorage.removeItem('client');
      // Limpiar carrito al cerrar sesión
      localStorage.removeItem('cart');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('cart:clear'));
      }
    } catch {}
    dispatch({ type: 'LOGOUT' });
  };

  const updateClient = (clientData: Client) => {
    dispatch({ type: 'UPDATE_CLIENT', payload: clientData });
    localStorage.setItem('client', JSON.stringify(clientData));
  };

  const refreshClient = async () => {
    if (!state.client) return;
    
    try {
      const response = await fetch('/api/auth/client/me', {
        headers: {
          'x-client-id': state.client._id,
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          dispatch({ type: 'UPDATE_CLIENT', payload: data.client });
          localStorage.setItem('client', JSON.stringify(data.client));
        }
      }
    } catch (error) {
      console.error('Error refreshing client:', error);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        state,
        login,
        register,
        logout,
        updateClient,
        refreshClient,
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

