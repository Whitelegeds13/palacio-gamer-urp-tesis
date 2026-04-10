'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { 
  ChevronDown, 
  ChevronRight, 
  Menu, 
  X,
  LayoutDashboard,
  ShoppingCart,
  ClipboardList,
  Package,
  Tag,
  FolderTree,
  Building2,
  Warehouse,
  BarChart3,
  Settings,
  Users,
  Briefcase,
  LogOut,
  Bell,
  CheckCircle
} from 'lucide-react';

interface Employee {
  _id?: string;
  id?: string; // El API devuelve 'id' en lugar de '_id'
  employeeId: string;
  name: string;
  email: string;
  role: string;
  department: string;
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSystemMenuOpen, setIsSystemMenuOpen] = useState(false);
  const [isProductsMenuOpen, setIsProductsMenuOpen] = useState(false);
  const [isSalesMenuOpen, setIsSalesMenuOpen] = useState(false);
  const [isOrdersMenuOpen, setIsOrdersMenuOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // Verificar si hay un usuario logueado
    const employeeData = localStorage.getItem('employee');
    
    if (!employeeData && pathname !== '/admin/login') {
      // Si no hay usuario y no está en login, redirigir al login
      router.push('/admin/login');
      return;
    }

    if (employeeData) {
      try {
        const parsedEmployee = JSON.parse(employeeData);
        setEmployee(parsedEmployee);
        
        // Si está en login y ya está logueado, redirigir al dashboard
        if (pathname === '/admin/login') {
          router.push('/admin/dashboard');
          return;
        }
      } catch (error) {
        console.error('Error parsing employee data:', error);
        localStorage.removeItem('employee');
        router.push('/admin/login');
        return;
      }
    }

    setLoading(false);
  }, [pathname, router]);

  // Detectar tamaño de pantalla para responsive
  useEffect(() => {
    const checkScreenSize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile) {
        setIsSidebarOpen(false);
      } else {
        setIsSidebarOpen(true);
      }
    };

    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);
    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  // Obtener cantidad de pedidos pendientes
  useEffect(() => {
    const fetchPendingOrders = async () => {
      try {
        const response = await fetch('/api/admin/orders?status=SOLICITADO');
        const data = await response.json();
        if (data.success) {
          const solicitados = data.stats?.solicitados || 0;
          const pendientes = data.stats?.pendientes || 0;
          setPendingOrdersCount(solicitados + pendientes);
        }
      } catch (error) {
        console.error('Error fetching pending orders:', error);
      }
    };

    if (employee) {
      fetchPendingOrders();
      // Actualizar cada 30 segundos
      const interval = setInterval(fetchPendingOrders, 30000);
      return () => clearInterval(interval);
    }
  }, [employee]);

  const handleLogout = () => {
    localStorage.removeItem('employee');
    router.push('/admin/login');
  };

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  // Mostrar loading mientras verifica la autenticación
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Verificando autenticación...</p>
        </div>
      </div>
    );
  }

  // Si está en la página de login, mostrar solo el contenido sin layout
  if (pathname === '/admin/login') {
    return <>{children}</>;
  }

  // Si no hay empleado logueado, no mostrar nada (se redirigirá)
  if (!employee) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Overlay para móvil */}
      {isMobile && isSidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black bg-opacity-50 transition-opacity"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-xl transform transition-transform duration-300 ease-in-out flex flex-col h-screen ${
        isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        {/* Header del sidebar */}
        <div className="flex items-center justify-between h-16 bg-gradient-to-r from-blue-600 to-blue-700 px-4 shadow-md">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center">
              <span className="text-blue-600 font-bold text-sm">PG</span>
            </div>
            <h1 className="text-white text-lg font-bold">Palacio Prime</h1>
          </div>
          {isMobile && (
            <button
              onClick={() => setIsSidebarOpen(false)}
              className="text-white hover:text-gray-200 transition-colors"
            >
              <X className="h-6 w-6" />
            </button>
          )}
        </div>

        {/* Información del usuario */}
        <div className="p-4 border-b border-gray-200 bg-gradient-to-r from-gray-50 to-white">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center shadow-md">
              <span className="text-white font-bold text-base">
                {employee.name.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="ml-3 flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-900 truncate">{employee.name}</p>
              <p className="text-xs text-gray-500 truncate">{employee.role}</p>
              <p className="text-xs text-gray-400 mt-0.5">ID: {employee.employeeId}</p>
            </div>
          </div>
        </div>

        {/* Navegación */}
        <nav className="mt-4 overflow-y-auto flex-1 pb-20">
          <div className="px-4 space-y-1">
            {/* Dashboard */}
            <div className="mb-2">
              <Link
                href="/admin/dashboard"
                className={`flex items-center px-4 py-2.5 text-sm font-medium rounded-lg transition-all ${
                  pathname === '/admin/dashboard'
                    ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-md'
                    : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                <LayoutDashboard className={`mr-3 h-5 w-5 ${pathname === '/admin/dashboard' ? 'text-white' : 'text-gray-500'}`} />
                Dashboard
              </Link>
            </div>

            {/* Separador */}
            <div className="my-4 px-4">
              <div className="h-px bg-gray-200"></div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mt-3 mb-2">Operaciones Diarias</p>
            </div>

            {/* Operaciones Diarias */}
            <div className="space-y-1">
              {/* Pedidos - Con badge de notificación */}
              <div>
                <button
                  onClick={() => {
                    setIsSystemMenuOpen(false);
                    setIsProductsMenuOpen(false);
                    setIsSalesMenuOpen(false);
                    setIsOrdersMenuOpen(prev => !prev);
                  }}
                  className={`w-full relative flex items-center justify-between px-4 py-2.5 text-sm font-medium rounded-lg transition-all ${
                    pathname.startsWith('/admin/pedidos')
                      ? 'bg-gradient-to-r from-purple-600 to-purple-700 text-white shadow-md'
                      : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                  }`}
                >
                  <div className="flex items-center">
                    <ClipboardList className={`mr-3 h-5 w-5 ${pathname.startsWith('/admin/pedidos') ? 'text-white' : 'text-purple-600'}`} />
                    <span className="flex-1">Pedidos E-commerce</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {pendingOrdersCount > 0 && (
                      <span className={`px-2 py-0.5 text-xs font-bold rounded-full ${
                        pathname.startsWith('/admin/pedidos')
                          ? 'bg-white text-purple-600'
                          : 'bg-red-500 text-white animate-pulse'
                      }`}>
                        {pendingOrdersCount}
                      </span>
                    )}
                    {isOrdersMenuOpen ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </div>
                </button>

                {isOrdersMenuOpen && (
                  <div className="ml-4 mt-2 space-y-1 border-l-2 border-gray-200 pl-4">
                    <Link
                      href="/admin/pedidos"
                      className={`flex items-center px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                        pathname === '/admin/pedidos'
                          ? 'bg-purple-50 text-purple-700 border-l-2 border-purple-600'
                          : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                      }`}
                    >
                      <ClipboardList className="mr-3 h-4 w-4 text-purple-600" />
                      Pedidos actuales
                    </Link>
                    <Link
                      href="/admin/pedidos/confirmados"
                      className={`flex items-center px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                        pathname === '/admin/pedidos/confirmados'
                          ? 'bg-purple-50 text-purple-700 border-l-2 border-purple-600'
                          : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                      }`}
                    >
                      <CheckCircle className="mr-3 h-4 w-4 text-purple-600" />
                      Pedidos pagados
                    </Link>
                  </div>
                )}
              </div>

              <Link
                href="/admin/clients"
                className={`flex items-center px-4 py-2.5 text-sm font-medium rounded-lg transition-all ${
                  pathname === '/admin/clients'
                    ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-md'
                    : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                <Users className={`mr-3 h-5 w-5 ${pathname === '/admin/clients' ? 'text-white' : 'text-indigo-600'}`} />
                Clientes
              </Link>

              <div>
                <button
                  onClick={() => setIsSalesMenuOpen(!isSalesMenuOpen)}
                  className={`w-full flex items-center justify-between px-4 py-2.5 text-sm font-medium rounded-lg transition-all ${
                    pathname.startsWith('/admin/sales')
                      ? 'bg-gradient-to-r from-green-600 to-green-700 text-white shadow-md'
                      : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                  }`}
                >
                  <div className="flex items-center">
                    <ShoppingCart className={`mr-3 h-5 w-5 ${pathname.startsWith('/admin/sales') ? 'text-white' : 'text-green-600'}`} />
                    Ventas
                  </div>
                  {isSalesMenuOpen ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </button>

                {isSalesMenuOpen && (
                  <div className="ml-4 mt-2 space-y-1 border-l-2 border-gray-200 pl-4">
                    <Link
                      href="/admin/sales/online"
                      className={`flex items-center px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                        pathname === '/admin/sales/online'
                          ? 'bg-green-50 text-green-700 border-l-2 border-green-600'
                          : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                      }`}
                    >
                      <ShoppingCart className="mr-3 h-4 w-4 text-green-600" />
                      Ventas Online
                    </Link>

                    <Link
                      href="/admin/sales"
                      className={`flex items-center px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                        pathname === '/admin/sales'
                          ? 'bg-green-50 text-green-700 border-l-2 border-green-600'
                          : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                      }`}
                    >
                      <ShoppingCart className="mr-3 h-4 w-4 text-green-600" />
                      Ventas Presenciales
                    </Link>

                    <Link
                      href="/admin/sales/logradas"
                      className={`flex items-center px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                        pathname === '/admin/sales/logradas'
                          ? 'bg-green-50 text-green-700 border-l-2 border-green-600'
                          : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                      }`}
                    >
                      <CheckCircle className="mr-3 h-4 w-4 text-green-600" />
                      Ventas logradas
                    </Link>
                  </div>
                )}
              </div>

              <Link
                href="/admin/purchases"
                className={`flex items-center px-4 py-2.5 text-sm font-medium rounded-lg transition-all ${
                  pathname === '/admin/purchases'
                    ? 'bg-gradient-to-r from-orange-600 to-orange-700 text-white shadow-md'
                    : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                <Package className={`mr-3 h-5 w-5 ${pathname === '/admin/purchases' ? 'text-white' : 'text-orange-600'}`} />
                Compras a Proveedores
              </Link>
              <Link
                href="/admin/support-tickets"
                className={`flex items-center px-4 py-2.5 text-sm font-medium rounded-lg transition-all ${
                  pathname === '/admin/support-tickets'
                    ? 'bg-gradient-to-r from-pink-600 to-pink-700 text-white shadow-md'
                    : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                <Bell className={`mr-3 h-5 w-5 ${pathname === '/admin/support-tickets' ? 'text-white' : 'text-pink-600'}`} />
                Soporte Técnico
              </Link>
            </div>

            {/* Separador */}
            <div className="my-4 px-4">
              <div className="h-px bg-gray-200"></div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mt-3 mb-2">Catálogo y Productos</p>
            </div>

            {/* Catálogo y Productos */}
            <div>
              <button
                onClick={() => setIsProductsMenuOpen(!isProductsMenuOpen)}
                className={`w-full flex items-center justify-between px-4 py-2.5 text-sm font-medium rounded-lg transition-all ${
                  pathname.startsWith('/admin/products') || pathname.startsWith('/admin/brands') || pathname.startsWith('/admin/categories') || pathname.startsWith('/admin/suppliers')
                    ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-md'
                    : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                <div className="flex items-center">
                  <Package className={`mr-3 h-5 w-5 ${pathname.startsWith('/admin/products') || pathname.startsWith('/admin/brands') || pathname.startsWith('/admin/categories') || pathname.startsWith('/admin/suppliers') ? 'text-white' : 'text-indigo-600'}`} />
                  Catálogo
                </div>
                {isProductsMenuOpen ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </button>

              {/* Submenú */}
              {isProductsMenuOpen && (
                <div className="ml-4 mt-2 space-y-1 border-l-2 border-gray-200 pl-4">
                  <Link
                    href="/admin/products"
                    className={`flex items-center px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                      pathname === '/admin/products'
                        ? 'bg-indigo-50 text-indigo-700 border-l-2 border-indigo-600'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    }`}
                  >
                    <Package className="mr-3 h-4 w-4 text-indigo-500" />
                    Productos
                  </Link>

                  <Link
                    href="/admin/brands"
                    className={`flex items-center px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                      pathname === '/admin/brands'
                        ? 'bg-indigo-50 text-indigo-700 border-l-2 border-indigo-600'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    }`}
                  >
                    <Tag className="mr-3 h-4 w-4 text-indigo-500" />
                    Marcas
                  </Link>

                  <Link
                    href="/admin/categories"
                    className={`flex items-center px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                      pathname === '/admin/categories'
                        ? 'bg-indigo-50 text-indigo-700 border-l-2 border-indigo-600'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    }`}
                  >
                    <FolderTree className="mr-3 h-4 w-4 text-indigo-500" />
                    Categorías
                  </Link>

                  <Link
                    href="/admin/suppliers"
                    className={`flex items-center px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                      pathname === '/admin/suppliers'
                        ? 'bg-indigo-50 text-indigo-700 border-l-2 border-indigo-600'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    }`}
                  >
                    <Building2 className="mr-3 h-4 w-4 text-indigo-500" />
                    Proveedores
                  </Link>
                </div>
              )}
            </div>

            {/* Separador */}
            <div className="my-4 px-4">
              <div className="h-px bg-gray-200"></div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mt-3 mb-2">Inventario y Control</p>
            </div>

            {/* Inventario y Control */}
            <div className="space-y-1">
              <Link
                href="/admin/inventory"
                className={`flex items-center px-4 py-2.5 text-sm font-medium rounded-lg transition-all ${
                  pathname === '/admin/inventory'
                    ? 'bg-gradient-to-r from-amber-600 to-amber-700 text-white shadow-md'
                    : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                <Warehouse className={`mr-3 h-5 w-5 ${pathname === '/admin/inventory' ? 'text-white' : 'text-amber-600'}`} />
                Inventario
              </Link>

              <Link
                href="/admin/reports"
                className={`flex items-center px-4 py-2.5 text-sm font-medium rounded-lg transition-all ${
                  pathname === '/admin/reports'
                    ? 'bg-gradient-to-r from-teal-600 to-teal-700 text-white shadow-md'
                    : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                <BarChart3 className={`mr-3 h-5 w-5 ${pathname === '/admin/reports' ? 'text-white' : 'text-teal-600'}`} />
                Reportes y Analytics
              </Link>
            </div>

            {/* Separador */}
            <div className="my-4 px-4">
              <div className="h-px bg-gray-200"></div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mt-3 mb-2">Configuración</p>
            </div>

            {/* Gestión del Sistema */}
            <div>
              <button
                onClick={() => setIsSystemMenuOpen(!isSystemMenuOpen)}
                className={`w-full flex items-center justify-between px-4 py-2.5 text-sm font-medium rounded-lg transition-all ${
                  pathname.startsWith('/admin/system')
                    ? 'bg-gradient-to-r from-gray-700 to-gray-800 text-white shadow-md'
                    : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                <div className="flex items-center">
                  <Settings className={`mr-3 h-5 w-5 ${pathname.startsWith('/admin/system') ? 'text-white' : 'text-gray-600'}`} />
                  Gestión del Sistema
                </div>
                {isSystemMenuOpen ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </button>

              {/* Submenú */}
              {isSystemMenuOpen && (
                <div className="ml-4 mt-2 space-y-1 border-l-2 border-gray-200 pl-4">
                  <Link
                    href="/admin/system/roles"
                    className={`flex items-center px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                      pathname === '/admin/system/roles'
                        ? 'bg-gray-50 text-gray-900 border-l-2 border-gray-600'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    }`}
                  >
                    <Briefcase className="mr-3 h-4 w-4 text-gray-500" />
                    Roles
                  </Link>

                  <Link
                    href="/admin/system/departments"
                    className={`flex items-center px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                      pathname === '/admin/system/departments'
                        ? 'bg-gray-50 text-gray-900 border-l-2 border-gray-600'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    }`}
                  >
                    <Building2 className="mr-3 h-4 w-4 text-gray-500" />
                    Departamentos
                  </Link>

                  <Link
                    href="/admin/system/employees"
                    className={`flex items-center px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                      pathname === '/admin/system/employees'
                        ? 'bg-gray-50 text-gray-900 border-l-2 border-gray-600'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    }`}
                  >
                    <Users className="mr-3 h-4 w-4 text-gray-500" />
                    Empleados
                  </Link>
                </div>
              )}
            </div>
          </div>
        </nav>

        {/* Botón de logout */}
        <div className="absolute bottom-0 w-full p-4 bg-white border-t border-gray-200">
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 rounded-lg transition-all border border-red-200 hover:border-red-300"
          >
            <LogOut className="mr-2 h-5 w-5" />
            Cerrar Sesión
          </button>
        </div>
      </div>

      {/* Contenido principal */}
      <div className={`transition-all duration-300 ease-in-out ${
        isSidebarOpen && !isMobile ? 'ml-64' : 'ml-0'
      }`}>
        {/* Header superior */}
        <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-30">
          <div className="px-4 sm:px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                {/* Botón hamburguesa */}
                <button
                  onClick={toggleSidebar}
                  className="p-2 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                >
                  <Menu className="h-6 w-6" />
                </button>
                
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                    {pathname === '/admin/dashboard' && 'Dashboard'}
                    {pathname === '/admin/pedidos' && 'Gestión de Pedidos'}
                    {pathname === '/admin/pedidos/confirmados' && 'Pedidos Pagados'}
                    {pathname === '/admin/products' && 'Gestión de Productos'}
                    {pathname === '/admin/brands' && 'Gestión de Marcas'}
                    {pathname === '/admin/categories' && 'Gestión de Categorías'}
                    {pathname === '/admin/suppliers' && 'Gestión de Proveedores'}
                    {pathname === '/admin/sales' && 'Sistema de Ventas'}
                    {pathname === '/admin/sales/logradas' && 'Ventas Logradas'}
                    {pathname === '/admin/purchases' && 'Sistema de Compras'}
                    {pathname === '/admin/inventory' && 'Control de Inventario'}
                    {pathname === '/admin/reports' && 'Reportes y Analytics'}
                    {pathname === '/admin/usuarios' && 'Gestión de Usuarios'}
                    {pathname === '/admin/empleados' && 'Gestión de Empleados'}
                    {pathname === '/admin/reportes' && 'Reportes'}
                    {pathname === '/admin/system/roles' && 'Gestión de Roles'}
                    {pathname === '/admin/system/departments' && 'Gestión de Departamentos'}
                    {pathname === '/admin/system/employees' && 'Gestión de Empleados'}
                  </h2>
                  <p className="text-sm text-gray-500 mt-1 hidden sm:block">
                    {pathname === '/admin/dashboard' && 'Vista general del sistema'}
                    {pathname === '/admin/pedidos' && 'Gestiona los pedidos del e-commerce'}
                    {pathname === '/admin/pedidos/confirmados' && 'Pedidos del e-commerce pagados'}
                    {pathname === '/admin/products' && 'Administra el catálogo de productos'}
                    {pathname === '/admin/sales' && 'Gestiona las ventas presenciales'}
                    {pathname === '/admin/sales/logradas' && 'Ventas completadas contabilizadas en reportes'}
                    {pathname === '/admin/purchases' && 'Gestiona las compras a proveedores'}
                    {pathname === '/admin/inventory' && 'Control de stock y movimientos'}
                    {pathname === '/admin/reports' && 'Análisis y estadísticas del negocio'}
                  </p>
                </div>
              </div>
              
              <div className="hidden sm:flex items-center space-x-4">
                {pendingOrdersCount > 0 && pathname !== '/admin/pedidos' && (
                  <Link
                    href="/admin/pedidos"
                    className="relative px-4 py-2 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors"
                  >
                    <div className="flex items-center space-x-2">
                      <Bell className="h-5 w-5 text-red-600" />
                      <span className="text-sm font-semibold text-red-700">
                        {pendingOrdersCount} pedido{pendingOrdersCount > 1 ? 's' : ''} pendiente{pendingOrdersCount > 1 ? 's' : ''}
                      </span>
                    </div>
                  </Link>
                )}
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900">{employee.department}</p>
                  <p className="text-xs text-gray-500">ID: {employee.employeeId}</p>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Contenido de la página */}
        <main className="p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
