import React from 'react';
import {
  Home,
  Warehouse,
  Package,
  ClipboardList,
  Truck,
  TrendingUp,
  BarChart3,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Briefcase,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { MobileNavDrawer, type NavItem } from '../ui/MobileNavDrawer';

const BUSINESS_NAV_ITEMS: NavItem[] = [
  { icon: Home, label: 'Inicio', path: '/business/dashboard' },
  { icon: Warehouse, label: 'Inventario', path: '/business/inventario' },
  { icon: Package, label: 'Productos', path: '/business/productos' },
  { icon: ClipboardList, label: 'Pedidos', path: '/business/pedidos' },
  { icon: Truck, label: 'Entregas', path: '/business/entregas' },
  { icon: TrendingUp, label: 'Ventas', path: '/business/ventas' },
  { icon: BarChart3, label: 'Reportes', path: '/business/reportes' },
  { icon: Settings, label: 'Configuración', path: '/business/configuracion' },
];

interface BusinessSidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  drawerId: string;
}

export const BusinessSidebar: React.FC<BusinessSidebarProps> = ({
  isCollapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  drawerId,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const storeSubtitle = user?.business?.companyName || 'Panel de comercio';

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside
        aria-label="Navegación del comercio"
        className={`hidden lg:flex fixed left-0 top-0 h-screen bg-white border-r border-slate-200 flex-col z-40 transition-all duration-200 ${
          isCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="px-4 py-4 border-b border-slate-200 flex items-center justify-between gap-2 min-h-[72px]">
          <div className={`flex items-center gap-3 min-w-0 ${isCollapsed ? 'mx-auto' : ''}`}>
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center flex-shrink-0 shadow-sm">
              <Briefcase className="w-5 h-5 text-white" aria-hidden="true" />
            </div>
            {!isCollapsed && (
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 truncate">Wask Business</p>
                <p className="text-xs text-slate-600 truncate">{storeSubtitle}</p>
              </div>
            )}
          </div>
          {!isCollapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Colapsar menú lateral"
              className="p-2 hover:bg-slate-100 rounded-lg text-slate-600 hover:text-slate-900 flex-shrink-0"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {isCollapsed && (
          <div className="flex justify-center py-2.5 border-b border-slate-200">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expandir menú lateral"
              className="p-2 hover:bg-slate-100 rounded-lg text-slate-600 hover:text-slate-900"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {BUSINESS_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                title={isCollapsed ? item.label : undefined}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm border min-h-[42px] ${
                  active
                    ? 'bg-blue-50 text-blue-700 border-blue-200 font-semibold'
                    : 'border-transparent text-slate-700 hover:text-slate-900 hover:bg-slate-100 font-medium'
                } ${isCollapsed ? 'justify-center px-2' : ''}`}
              >
                <Icon
                  className={`w-5 h-5 flex-shrink-0 ${active ? 'text-blue-600' : 'text-slate-500'}`}
                  aria-hidden="true"
                />
                {!isCollapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200">
          <button
            type="button"
            onClick={handleLogout}
            title={isCollapsed ? 'Cerrar Sesión' : undefined}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-sm font-semibold min-h-[42px] ${
              isCollapsed ? 'justify-center px-2' : ''
            }`}
          >
            <LogOut className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
            {!isCollapsed && <span>Cerrar Sesión</span>}
          </button>
        </div>
      </aside>

      {/* Mobile slide-over drawer */}
      <MobileNavDrawer
        id={drawerId}
        open={mobileOpen}
        onClose={onCloseMobile}
        title="Wask Business"
        subtitle={storeSubtitle}
        brandIcon={
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center flex-shrink-0">
            <Briefcase className="w-5 h-5 text-white" aria-hidden="true" />
          </div>
        }
        navItems={BUSINESS_NAV_ITEMS}
        onLogout={handleLogout}
      />
    </>
  );
};
