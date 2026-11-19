import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardList,
  Package,
  ShoppingCart,
  BarChart3,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Shield,
} from 'lucide-react';
import { useAuth } from '../../context/useAuth';
import { MobileNavDrawer, type NavItem } from '../ui/MobileNavDrawer';

const ADMIN_NAV_ITEMS: NavItem[] = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/admin/dashboard' },
  { icon: ClipboardList, label: 'Solicitudes', path: '/admin/solicitudes' },
  { icon: ShoppingCart, label: 'Negocios', path: '/admin/proveedores' },
  { icon: Package, label: 'Productos', path: '/admin/productos' },
  { icon: BarChart3, label: 'Reportes', path: '/admin/reportes' },
  { icon: Settings, label: 'Configuración', path: '/admin/configuracion' },
];

interface SidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  drawerId: string;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isCollapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  drawerId,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <>
      <aside
        aria-label="Navegación de administración"
        className={`hidden lg:flex fixed left-0 top-0 h-screen bg-white border-r border-slate-200 flex-col z-40 transition-all duration-200 ${
          isCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="px-4 py-4 border-b border-slate-200 flex items-center justify-between gap-2 min-h-[72px]">
          <div className={`flex items-center gap-3 min-w-0 ${isCollapsed ? 'mx-auto' : ''}`}>
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center flex-shrink-0 shadow-sm">
              <Shield className="w-5 h-5 text-white" aria-hidden="true" />
            </div>
            {!isCollapsed && (
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 truncate">Wask Admin</p>
                <p className="text-xs text-slate-600 truncate">Control central</p>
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
          {ADMIN_NAV_ITEMS.map((item) => {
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

      <MobileNavDrawer
        id={drawerId}
        open={mobileOpen}
        onClose={onCloseMobile}
        title="Wask Admin"
        subtitle="Control central"
        brandIcon={
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center flex-shrink-0">
            <Shield className="w-5 h-5 text-white" aria-hidden="true" />
          </div>
        }
        navItems={ADMIN_NAV_ITEMS}
        onLogout={handleLogout}
      />
    </>
  );
};
