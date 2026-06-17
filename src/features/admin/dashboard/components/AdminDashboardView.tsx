'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  BarChart3,
  CalendarDays,
  ClipboardList,
  Clock3,
  DollarSign,
  Package,
  Plus,
  RefreshCw,
  Settings,
  ShieldCheck,
  ShoppingCart,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { AdminActivity, AdminDashboardStats, AdminEmployeeSession, SalesByDay } from '@/core/types';
import { getAdminDashboardStats } from '../services/dashboardService';

interface StatCard {
  title: string;
  value: string;
  change: string;
  changeType: 'positive' | 'negative';
  icon: typeof Package;
  href: string;
  helper: string;
  accent: string;
  iconClassName: string;
}

interface QuickAction {
  title: string;
  description: string;
  href: string;
  icon: typeof Plus;
  iconClassName: string;
}

function PanelCard({
  title,
  subtitle,
  icon: Icon,
  children,
  action,
}: {
  title: string;
  subtitle?: string;
  icon?: typeof Activity;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-4">
        <div className="flex min-w-0 items-center gap-3">
          {Icon && (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-700">
              <Icon className="h-4 w-4" />
            </div>
          )}
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-950">{title}</h2>
            {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
          </div>
        </div>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

function KpiSkeleton() {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="h-4 w-32 rounded bg-slate-200" />
        <div className="h-10 w-10 rounded-md bg-slate-100" />
      </div>
      <div className="mt-6 h-8 w-24 rounded bg-slate-200" />
      <div className="mt-5 h-3 w-40 rounded bg-slate-100" />
    </div>
  );
}

function KpiCard({ stat }: { stat: StatCard }) {
  const Icon = stat.icon;
  const TrendIcon = stat.changeType === 'positive' ? TrendingUp : TrendingDown;
  const trendClassName = stat.changeType === 'positive' ? 'text-emerald-700' : 'text-rose-700';

  return (
    <Link
      href={stat.href}
      className="group rounded-lg border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
    >
      <div className={`mb-4 h-1 rounded-full ${stat.accent}`} />
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">{stat.title}</p>
          <p className="mt-2 truncate text-3xl font-semibold tracking-normal text-slate-950">{stat.value}</p>
        </div>
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-md ${stat.iconClassName}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <div className="flex min-w-0 items-center gap-2">
          <TrendIcon className={`h-4 w-4 shrink-0 ${trendClassName}`} />
          <span className={`text-sm font-semibold ${trendClassName}`}>{stat.change}</span>
          <span className="truncate text-sm text-slate-500">vs mes anterior</span>
        </div>
        <ArrowRight className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500" />
      </div>
      <p className="mt-3 text-xs text-slate-500">{stat.helper}</p>
    </Link>
  );
}

export default function AdminDashboard() {
  const [employee, setEmployee] = useState<AdminEmployeeSession | null>(null);
  const [currentTime, setCurrentTime] = useState<string>('');
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [activities, setActivities] = useState<AdminActivity[]>([]);
  const [salesByDay, setSalesByDay] = useState<SalesByDay[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await getAdminDashboardStats();

      if (data.success) {
        setStats(data.stats);
        setActivities(data.activities || []);
        setSalesByDay(data.salesByDay || []);
      }
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const employeeData = localStorage.getItem('employee');
    if (employeeData) {
      setEmployee(JSON.parse(employeeData));
    }

    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleString('es-PE', {
          weekday: 'long',
          day: '2-digit',
          month: 'long',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      );
    };

    updateTime();
    const timeInterval = setInterval(updateTime, 30000);
    fetchStats();
    const statsInterval = setInterval(fetchStats, 30000);

    return () => {
      clearInterval(timeInterval);
      clearInterval(statsInterval);
    };
  }, [fetchStats]);

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('es-PE', {
      style: 'currency',
      currency: 'PEN',
      minimumFractionDigits: 2,
    }).format(price);

  const formatNumber = (num: number) => new Intl.NumberFormat('es-PE').format(num);

  const getActivityIcon = (icon: string) => {
    switch (icon) {
      case 'shopping-cart':
        return <ShoppingCart className="h-4 w-4" />;
      case 'package':
        return <Package className="h-4 w-4" />;
      case 'user':
        return <Users className="h-4 w-4" />;
      default:
        return <Activity className="h-4 w-4" />;
    }
  };

  const getActivityColor = (type: string) => {
    switch (type) {
      case 'sale':
        return 'bg-emerald-50 text-emerald-700 ring-emerald-100';
      case 'product':
        return 'bg-indigo-50 text-indigo-700 ring-indigo-100';
      case 'user':
        return 'bg-sky-50 text-sky-700 ring-sky-100';
      default:
        return 'bg-slate-100 text-slate-600 ring-slate-200';
    }
  };

  const maxRevenue = salesByDay.length > 0 ? Math.max(...salesByDay.map((day) => day.revenue)) : 1;
  const employeeInitial = employee?.name?.charAt(0).toUpperCase() || 'A';

  const statsCards: StatCard[] = stats
    ? [
        {
          title: 'Productos totales',
          value: formatNumber(stats.products.total),
          change: `${stats.products.change >= 0 ? '+' : ''}${stats.products.change.toFixed(1)}%`,
          changeType: stats.products.changeType,
          icon: Package,
          href: '/admin/products',
          helper: 'Catálogo disponible para venta y gestión.',
          accent: 'bg-blue-600',
          iconClassName: 'bg-blue-50 text-blue-700',
        },
        {
          title: 'Clientes registrados',
          value: formatNumber(stats.clients.total),
          change: `${stats.clients.change >= 0 ? '+' : ''}${stats.clients.change.toFixed(1)}%`,
          changeType: stats.clients.changeType,
          icon: Users,
          href: '/admin/clients',
          helper: 'Base activa de usuarios del e-commerce.',
          accent: 'bg-violet-600',
          iconClassName: 'bg-violet-50 text-violet-700',
        },
        {
          title: 'Ventas del mes',
          value: formatPrice(stats.sales.total),
          change: `${stats.sales.change >= 0 ? '+' : ''}${stats.sales.change.toFixed(1)}%`,
          changeType: stats.sales.changeType,
          icon: DollarSign,
          href: '/admin/sales/logradas',
          helper: `${stats.sales.count} ventas contabilizadas.`,
          accent: 'bg-emerald-600',
          iconClassName: 'bg-emerald-50 text-emerald-700',
        },
        {
          title: 'Pedidos pendientes',
          value: formatNumber(stats.pendingOrders.total),
          change: `${stats.pendingOrders.change >= 0 ? '+' : ''}${stats.pendingOrders.change.toFixed(1)}%`,
          changeType: stats.pendingOrders.changeType,
          icon: ClipboardList,
          href: '/admin/pedidos',
          helper: 'Órdenes que requieren revisión operativa.',
          accent: 'bg-orange-500',
          iconClassName: 'bg-orange-50 text-orange-700',
        },
      ]
    : [];

  const quickActions: QuickAction[] = [
    {
      title: 'Agregar producto',
      description: 'Registrar un nuevo SKU en catálogo.',
      href: '/admin/products?action=create',
      icon: Plus,
      iconClassName: 'bg-emerald-50 text-emerald-700',
    },
    {
      title: 'Revisar pedidos',
      description: 'Atender solicitudes del e-commerce.',
      href: '/admin/pedidos',
      icon: ClipboardList,
      iconClassName: 'bg-violet-50 text-violet-700',
    },
    {
      title: 'Venta presencial',
      description: 'Crear una operación desde mostrador.',
      href: '/admin/sales',
      icon: ShoppingCart,
      iconClassName: 'bg-blue-50 text-blue-700',
    },
    {
      title: 'Reportes',
      description: 'Consultar indicadores y rendimiento.',
      href: '/admin/reports',
      icon: BarChart3,
      iconClassName: 'bg-amber-50 text-amber-700',
    },
    {
      title: 'Configuración',
      description: 'Roles, empleados y parámetros internos.',
      href: '/admin/system/employees',
      icon: Settings,
      iconClassName: 'bg-slate-100 text-slate-700',
    },
  ];

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="grid gap-0 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="border-b border-slate-200 p-6 lg:border-b-0 lg:border-r lg:p-7">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <div className="mb-3 inline-flex items-center gap-2 rounded-md border border-blue-100 bg-blue-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-blue-700">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Panel administrativo
                </div>
                <h1 className="text-2xl font-semibold tracking-normal text-slate-950 sm:text-3xl">
                  Buenas noches, {employee?.name || 'Administrador'}
                </h1>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                  Resumen operativo de Palacio Prime para ventas, catálogo, pedidos y soporte.
                </p>
              </div>
              <button
                type="button"
                onClick={fetchStats}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50"
              >
                <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                Actualizar
              </button>
            </div>

            <div className="mt-7 grid gap-3 sm:grid-cols-3">
              <div className="rounded-md border border-slate-200 bg-slate-50 px-4 py-3">
                <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-500">
                  <CalendarDays className="h-3.5 w-3.5" />
                  Fecha
                </p>
                <p className="mt-1 text-sm font-semibold capitalize text-slate-900">{currentTime || 'Sin fecha'}</p>
              </div>
              <div className="rounded-md border border-slate-200 bg-slate-50 px-4 py-3">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Departamento</p>
                <p className="mt-1 truncate text-sm font-semibold text-slate-900">{employee?.department || 'Administración'}</p>
              </div>
              <div className="rounded-md border border-slate-200 bg-slate-50 px-4 py-3">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Empleado</p>
                <p className="mt-1 truncate text-sm font-semibold text-slate-900">{employee?.employeeId || 'ADMIN001'}</p>
              </div>
            </div>
          </div>

          <aside className="flex items-center gap-4 bg-slate-950 p-6 text-white lg:flex-col lg:items-start lg:justify-between lg:p-7">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-white text-2xl font-semibold text-slate-950 shadow-sm lg:h-20 lg:w-20">
              {employeeInitial}
            </div>
            <div className="min-w-0 lg:w-full">
              <p className="text-sm text-slate-300">Sesión activa</p>
              <p className="mt-1 truncate text-lg font-semibold">{employee?.name || 'Administrador Principal'}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="inline-flex items-center rounded-md bg-emerald-400/10 px-2.5 py-1 text-xs font-medium text-emerald-200 ring-1 ring-emerald-300/20">
                  Operativo
                </span>
                <span className="inline-flex items-center rounded-md bg-white/10 px-2.5 py-1 text-xs font-medium text-slate-200 ring-1 ring-white/10">
                  {employee?.role || 'Administrador'}
                </span>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {isLoading && !stats ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <KpiSkeleton key={item} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statsCards.map((stat) => (
            <KpiCard key={stat.title} stat={stat} />
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <PanelCard
          title="Actividad reciente"
          subtitle="Eventos operativos registrados por el sistema"
          icon={Activity}
        >
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3, 4, 5].map((item) => (
                <div key={item} className="flex items-center gap-4">
                  <div className="h-10 w-10 animate-pulse rounded-md bg-slate-100" />
                  <div className="flex-1">
                    <div className="h-4 w-3/4 animate-pulse rounded bg-slate-100" />
                    <div className="mt-2 h-3 w-1/2 animate-pulse rounded bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : activities.length === 0 ? (
            <div className="flex min-h-52 flex-col items-center justify-center rounded-md border border-dashed border-slate-200 bg-slate-50 px-6 py-10 text-center">
              <Activity className="h-10 w-10 text-slate-300" />
              <p className="mt-3 text-sm font-medium text-slate-700">No hay actividad reciente</p>
              <p className="mt-1 text-sm text-slate-500">Los movimientos importantes aparecerán aquí.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {activities.map((activity) => (
                <div key={activity.id} className="flex items-start gap-4 py-3 first:pt-0 last:pb-0">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md ring-1 ${getActivityColor(activity.type)}`}>
                    {getActivityIcon(activity.icon)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-950">{activity.action}</p>
                    <p className="mt-1 truncate text-sm text-slate-500">{activity.item}</p>
                  </div>
                  <span className="shrink-0 text-xs font-medium text-slate-400">{activity.time}</span>
                </div>
              ))}
            </div>
          )}
        </PanelCard>

        <PanelCard title="Accesos rápidos" subtitle="Operaciones frecuentes" icon={Clock3}>
          <div className="space-y-2">
            {quickActions.map((action) => {
              const Icon = action.icon;

              return (
                <Link
                  key={action.title}
                  href={action.href}
                  className="group flex items-center gap-3 rounded-md border border-transparent p-3 transition hover:border-slate-200 hover:bg-slate-50"
                >
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md ${action.iconClassName}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-950">{action.title}</p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">{action.description}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500" />
                </Link>
              );
            })}
          </div>
        </PanelCard>
      </div>

      <PanelCard
        title="Ventas de los últimos 7 días"
        subtitle="Evolución de ingresos diarios"
        icon={BarChart3}
        action={<span className="hidden text-xs font-medium text-slate-500 sm:inline">Moneda PEN</span>}
      >
        {isLoading ? (
          <div className="flex h-72 items-center justify-center rounded-md bg-slate-50">
            <div className="text-center">
              <BarChart3 className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 text-sm text-slate-500">Cargando datos...</p>
            </div>
          </div>
        ) : salesByDay.length === 0 ? (
          <div className="flex h-72 items-center justify-center rounded-md border border-dashed border-slate-200 bg-slate-50">
            <div className="text-center">
              <BarChart3 className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 text-sm font-medium text-slate-700">No hay datos de ventas</p>
              <p className="mt-1 text-sm text-slate-500">Cuando existan ventas, se mostrará la tendencia diaria.</p>
            </div>
          </div>
        ) : (
          <div className="h-72">
            <div className="flex h-60 items-end gap-3 border-b border-slate-200 px-1">
              {salesByDay.map((day) => {
                const height = (day.revenue / maxRevenue) * 100;
                const date = new Date(day._id);
                const dayName = date.toLocaleDateString('es-PE', { weekday: 'short' });
                const dayNumber = date.getDate();

                return (
                  <div key={day._id} className="group flex min-w-0 flex-1 flex-col items-center">
                    <div className="relative flex h-52 w-full items-end">
                      <div
                        className="w-full rounded-t-md bg-blue-600 transition group-hover:bg-blue-700"
                        style={{ height: `${Math.max(height, 6)}%` }}
                      >
                        <div className="pointer-events-none absolute -top-8 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-slate-950 px-2 py-1 text-xs font-medium text-white shadow-sm group-hover:block">
                          {formatPrice(day.revenue)}
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 text-center">
                      <p className="text-xs font-semibold text-slate-900">{dayNumber}</p>
                      <p className="text-xs capitalize text-slate-500">{dayName}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </PanelCard>
    </div>
  );
}
