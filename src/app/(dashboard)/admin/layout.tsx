'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { ROUTES } from '@/core/constants';
import { useAppStore } from '@/core/store';
import type { AdminEmployeeSession } from '@/core/types';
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

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const employee = useAppStore((state) => state.employee);
  const setEmployee = useAppStore((state) => state.setEmployee);
  const isSidebarOpen = useAppStore((state) => state.sidebarOpen);
  const setSidebarOpen = useAppStore((state) => state.setSidebarOpen);
  const toggleSidebarStore = useAppStore((state) => state.toggleSidebar);
  const [loading, setLoading] = useState(true);
  const [isSystemMenuOpen, setIsSystemMenuOpen] = useState(false);
  const [isProductsMenuOpen, setIsProductsMenuOpen] = useState(false);
  const [isSalesMenuOpen, setIsSalesMenuOpen] = useState(false);
  const [isOrdersMenuOpen, setIsOrdersMenuOpen] = useState(false);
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
        const parsedEmployee = JSON.parse(employeeData) as AdminEmployeeSession;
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
  }, [pathname, router, setEmployee]);

  // Detectar tamaño de pantalla para responsive
  useEffect(() => {
    const checkScreenSize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile) {
        setSidebarOpen(false);
      } else {
        setSidebarOpen(true);
      }
    };

    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);
    return () => window.removeEventListener('resize', checkScreenSize);
  }, [setSidebarOpen]);

  // Obtener cantidad de pedidos pendientes
  useEffect(() => {
    const fetchPendingOrders = async () => {
      try {
        const response = await fetch(`${ROUTES.api.adminOrders}?status=SOLICITADO`);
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
    setEmployee(null);
    router.push('/admin/login');
  };

  const toggleSidebar = () => {
    toggleSidebarStore();
  };

  // Mostrar loading mientras verifica la autenticación
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-slate-600">Verificando autenticación...</p>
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
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Overlay para móvil */}
      {isMobile && isSidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black bg-opacity-50 transition-opacity"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`fixed inset-y-0 left-0 z-50 flex h-screen w-64 flex-col border-r border-slate-200 bg-white/95 shadow-sm backdrop-blur transform transition-transform duration-300 ease-in-out ${
        isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        {/* Header del sidebar */}
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4">
          <div className="flex items-center space-x-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 shadow-sm">
              <span className="text-sm font-bold text-white">PG</span>
            </div>
            <div>
              <h1 className="mb-0 text-base font-semibold leading-tight text-slate-950">Palacio Prime</h1>
              <p className="text-xs font-medium leading-tight text-slate-500">Sistema gestor</p>
            </div>
          </div>
          {isMobile && (
            <button
              onClick={() => setSidebarOpen(false)}
              className="rounded-md p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-6 w-6" />
            </button>
          )}
        </div>

        {/* Navegación */}
        <nav className="admin-sidebar-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain py-3">
          <div className="space-y-1 px-3">
            {/* Dashboard */}
            <div className="mb-2">
              <Link
                href="/admin/dashboard"
                className={`flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all ${
                  pathname === '/admin/dashboard'
                    ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-100'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                }`}
              >
                <LayoutDashboard className={`mr-3 h-5 w-5 ${pathname === '/admin/dashboard' ? 'text-blue-700' : 'text-slate-500'}`} />
                Dashboard
              </Link>
            </div>

            {/* Separador */}
            <div className="my-3 px-3">
              <div className="h-px bg-slate-200"></div>
              <p className="mt-2 mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Operaciones diarias</p>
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
                  className={`w-full relative flex items-center justify-between px-3 py-2 text-sm font-medium rounded-lg transition-all ${
                    pathname.startsWith('/admin/pedidos')
                      ? 'bg-violet-50 text-violet-700 ring-1 ring-violet-100'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                  }`}
                >
                  <div className="flex items-center">
                    <ClipboardList className={`mr-3 h-5 w-5 ${pathname.startsWith('/admin/pedidos') ? 'text-violet-700' : 'text-violet-600'}`} />
                    <span className="flex-1">Pedidos E-commerce</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {pendingOrdersCount > 0 && (
                      <span className={`px-2 py-0.5 text-xs font-bold rounded-full ${
                        pathname.startsWith('/admin/pedidos')
                          ? 'bg-violet-100 text-violet-700'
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
                  <div className="ml-3 mt-1.5 space-y-1 border-l border-slate-200 pl-3">
                    <Link
                      href="/admin/pedidos"
                      className={`flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all ${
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
                      className={`flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all ${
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
                className={`flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all ${
                  pathname === '/admin/clients'
                    ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                }`}
              >
                <Users className={`mr-3 h-5 w-5 ${pathname === '/admin/clients' ? 'text-indigo-700' : 'text-indigo-600'}`} />
                Clientes
              </Link>

              <div>
                <button
                  onClick={() => setIsSalesMenuOpen(!isSalesMenuOpen)}
                  className={`w-full flex items-center justify-between px-3 py-2 text-sm font-medium rounded-lg transition-all ${
                    pathname.startsWith('/admin/sales')
                      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                  }`}
                >
                  <div className="flex items-center">
                    <ShoppingCart className={`mr-3 h-5 w-5 ${pathname.startsWith('/admin/sales') ? 'text-emerald-700' : 'text-emerald-600'}`} />
                    Ventas
                  </div>
                  {isSalesMenuOpen ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </button>

                {isSalesMenuOpen && (
                  <div className="ml-3 mt-1.5 space-y-1 border-l border-slate-200 pl-3">
                    <Link
                      href="/admin/sales/online"
                      className={`flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all ${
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
                      className={`flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all ${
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
                      className={`flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all ${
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
                className={`flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all ${
                  pathname === '/admin/purchases'
                    ? 'bg-orange-50 text-orange-700 ring-1 ring-orange-100'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                }`}
              >
                <Package className={`mr-3 h-5 w-5 ${pathname === '/admin/purchases' ? 'text-orange-700' : 'text-orange-600'}`} />
                Compras a Proveedores
              </Link>
              <Link
                href="/admin/support-tickets"
                className={`flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all ${
                  pathname === '/admin/support-tickets'
                    ? 'bg-pink-50 text-pink-700 ring-1 ring-pink-100'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                }`}
              >
                <Bell className={`mr-3 h-5 w-5 ${pathname === '/admin/support-tickets' ? 'text-pink-700' : 'text-pink-600'}`} />
                Soporte Técnico
              </Link>
            </div>

            {/* Separador */}
            <div className="my-3 px-3">
              <div className="h-px bg-slate-200"></div>
              <p className="mt-2 mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Catálogo y productos</p>
            </div>

            {/* Catálogo y Productos */}
            <div>
              <button
                onClick={() => setIsProductsMenuOpen(!isProductsMenuOpen)}
                className={`w-full flex items-center justify-between px-3 py-2 text-sm font-medium rounded-lg transition-all ${
                  pathname.startsWith('/admin/products') || pathname.startsWith('/admin/brands') || pathname.startsWith('/admin/categories') || pathname.startsWith('/admin/suppliers')
                    ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                }`}
              >
                <div className="flex items-center">
                  <Package className={`mr-3 h-5 w-5 ${pathname.startsWith('/admin/products') || pathname.startsWith('/admin/brands') || pathname.startsWith('/admin/categories') || pathname.startsWith('/admin/suppliers') ? 'text-indigo-700' : 'text-indigo-600'}`} />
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
                <div className="ml-3 mt-1.5 space-y-1 border-l border-slate-200 pl-3">
                  <Link
                    href="/admin/products"
                    className={`flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all ${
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
                    className={`flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all ${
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
                    className={`flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all ${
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
                    className={`flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all ${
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
            <div className="my-3 px-3">
              <div className="h-px bg-slate-200"></div>
              <p className="mt-2 mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Inventario y control</p>
            </div>

            {/* Inventario y Control */}
            <div className="space-y-1">
              <Link
                href="/admin/inventory"
                className={`flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all ${
                  pathname === '/admin/inventory'
                    ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-100'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                }`}
              >
                <Warehouse className={`mr-3 h-5 w-5 ${pathname === '/admin/inventory' ? 'text-amber-700' : 'text-amber-600'}`} />
                Inventario
              </Link>

              <Link
                href="/admin/reports"
                className={`flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all ${
                  pathname === '/admin/reports'
                    ? 'bg-teal-50 text-teal-700 ring-1 ring-teal-100'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                }`}
              >
                <BarChart3 className={`mr-3 h-5 w-5 ${pathname === '/admin/reports' ? 'text-teal-700' : 'text-teal-600'}`} />
                Reportes y Analytics
              </Link>
            </div>

            {/* Separador */}
            <div className="my-3 px-3">
              <div className="h-px bg-slate-200"></div>
              <p className="mt-2 mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Configuración</p>
            </div>

            {/* Gestión del Sistema */}
            <div>
              <button
                onClick={() => setIsSystemMenuOpen(!isSystemMenuOpen)}
                className={`w-full flex items-center justify-between px-3 py-2 text-sm font-medium rounded-lg transition-all ${
                  pathname.startsWith('/admin/system')
                    ? 'bg-slate-100 text-slate-950 ring-1 ring-slate-200'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                }`}
              >
                <div className="flex items-center">
                  <Settings className={`mr-3 h-5 w-5 ${pathname.startsWith('/admin/system') ? 'text-slate-900' : 'text-slate-600'}`} />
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
                <div className="ml-3 mt-1.5 space-y-1 border-l border-slate-200 pl-3">
                  <Link
                    href="/admin/system/roles"
                    className={`flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all ${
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
                    className={`flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all ${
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
                    className={`flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all ${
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
        <div className="shrink-0 border-t border-slate-200 bg-white p-3">
          <button
            onClick={handleLogout}
            className="flex w-full items-center justify-center rounded-md border border-rose-200 px-3 py-2 text-sm font-medium text-rose-600 transition hover:border-rose-300 hover:bg-rose-50"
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
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur">
          <div className="flex h-14 items-center px-4 sm:px-5">
            <div className="flex w-full items-center justify-between">
              <div className="flex min-w-0 items-center gap-3">
                {/* Botón hamburguesa */}
                <button
                  onClick={toggleSidebar}
                  className="rounded-md p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  aria-label="Alternar menú lateral"
                >
                  <Menu className="h-5 w-5" />
                </button>
                
                <div className="min-w-0">
                  <h2 className="mb-0 truncate text-lg font-semibold leading-tight tracking-normal text-slate-950 sm:text-xl">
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
                  <p className="mt-0.5 hidden text-xs leading-tight text-slate-500 sm:block">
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
              
              <div className="hidden shrink-0 items-center gap-3 sm:flex">
                {pendingOrdersCount > 0 && pathname !== '/admin/pedidos' && (
                  <Link
                    href="/admin/pedidos"
                    className="relative rounded-md border border-rose-200 bg-rose-50 px-3 py-1.5 transition-colors hover:bg-rose-100"
                  >
                    <div className="flex items-center gap-2">
                      <Bell className="h-4 w-4 text-rose-600" />
                      <span className="text-xs font-semibold text-rose-700">
                        {pendingOrdersCount} pedido{pendingOrdersCount > 1 ? 's' : ''} pendiente{pendingOrdersCount > 1 ? 's' : ''}
                      </span>
                    </div>
                  </Link>
                )}
                <div className="text-right">
                  <p className="text-xs font-medium leading-tight text-slate-900">{employee.department}</p>
                  <p className="text-[11px] leading-tight text-slate-500">ID: {employee.employeeId}</p>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Contenido de la página */}
        <main className="p-4 sm:p-6 xl:p-7">
          {children}
        </main>
      </div>
    </div>
  );
}
