import React, { useState, useRef, useEffect } from 'react';
import {
  Bell,
  User,
  ChevronDown,
  LogOut,
  Settings,
  Menu,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { notificationsService } from '../../services/notificationsService';
import type { Notification } from '../../types/api';

interface BusinessHeaderProps {
  title: string;
  subtitle?: string;
  onOpenMobileMenu: () => void;
  mobileMenuOpen: boolean;
  drawerId: string;
}

export const BusinessHeader: React.FC<BusinessHeaderProps> = ({
  title,
  subtitle,
  onOpenMobileMenu,
  mobileMenuOpen,
  drawerId,
}) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    notificationsService
      .getNotifications()
      .then((list) => {
        if (!cancelled && Array.isArray(list)) {
          setNotifications(list.slice(0, 6));
        }
      })
      .catch(() => {
        // Silently ignore if notifications are unavailable
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setIsNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleLogout = async () => {
    await logout();
    setIsDropdownOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200 no-print">
      <div className="px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Abrir menú de navegación"
            aria-expanded={mobileMenuOpen}
            aria-controls={drawerId}
            className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 flex-shrink-0"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>

          <div className="min-w-0">
            <h1 className="text-lg sm:text-2xl font-bold text-slate-900 tracking-tight truncate">
              {title}
            </h1>
            {subtitle && (
              <p className="text-xs sm:text-sm text-slate-600 truncate">{subtitle}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
          {/* Notifications */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setIsNotifOpen((prev) => !prev)}
              aria-label="Notificaciones"
              aria-expanded={isNotifOpen}
              className="relative min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700"
            >
              <Bell className="w-5 h-5" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-blue-600 rounded-full flex items-center justify-center text-[10px] text-white font-bold tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            {isNotifOpen && (
              <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                  <h2 className="text-sm font-semibold text-slate-900">Notificaciones</h2>
                  <span className="text-xs text-slate-600 tabular-nums">
                    {notifications.length} recientes
                  </span>
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                  {notifications.length === 0 ? (
                    <p className="p-4 text-xs text-slate-600 text-center">
                      No tienes notificaciones nuevas.
                    </p>
                  ) : (
                    notifications.map((notif) => (
                      <div
                        key={notif.id}
                        className={`p-3.5 ${notif.read ? 'bg-white' : 'bg-blue-50/50'}`}
                      >
                        <p className="text-sm font-medium text-slate-900">{notif.title}</p>
                        {notif.body && (
                          <p className="text-xs text-slate-600 mt-0.5">{notif.body}</p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="hidden sm:block w-px h-7 bg-slate-200" aria-hidden="true" />

          {/* User Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setIsDropdownOpen((prev) => !prev)}
              aria-expanded={isDropdownOpen}
              className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 min-h-[44px]"
            >
              <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center flex-shrink-0">
                <User className="w-4 h-4 text-blue-600" aria-hidden="true" />
              </div>
              <div className="hidden md:block text-left min-w-0 max-w-[160px]">
                <p className="text-sm font-semibold text-slate-900 truncate">
                  {user?.business?.companyName || user?.email || 'Comercio'}
                </p>
                <p className="text-xs text-slate-600 truncate">Propietario</p>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-slate-500 transition-transform ${
                  isDropdownOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {isDropdownOpen && (
              <div className="absolute right-0 mt-2 w-60 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
                  <p className="text-xs text-slate-600">Conectado como</p>
                  <p className="text-sm font-semibold text-slate-900 truncate">{user?.email}</p>
                  <span className="inline-flex items-center mt-1.5 px-2 py-0.5 bg-blue-50 border border-blue-200 rounded-md text-xs text-blue-700 font-semibold">
                    Comercio Aliado
                  </span>
                </div>

                <div className="py-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsDropdownOpen(false);
                      navigate('/business/configuracion');
                    }}
                    className="w-full px-4 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-100 hover:text-slate-900 flex items-center gap-2.5 min-h-[42px]"
                  >
                    <Settings className="w-4 h-4 text-slate-500" aria-hidden="true" />
                    Configuración
                  </button>
                </div>

                <div className="border-t border-slate-200">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full px-4 py-2.5 text-left text-sm text-red-700 hover:bg-red-50 flex items-center gap-2.5 font-medium min-h-[42px]"
                  >
                    <LogOut className="w-4 h-4" aria-hidden="true" />
                    Cerrar Sesión
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
