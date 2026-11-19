import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { usePageHeaderContext } from '../../contexts/PageHeaderContext';
import { Menu, LogOut, Settings, UserCircle, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { PrivateImage } from '@/components/shared/PrivateImage';

interface HeaderProps {
  onMenuClick: () => void;
}

const roleLabels: Record<string, string> = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Administrador',
  DOCTOR: 'Doctor',
  RECEPTIONIST: 'Recepcionista',
};



/* ============================================================
   HEADER
   ============================================================ */
export const Header = ({ onMenuClick }: HeaderProps) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { header } = usePageHeaderContext();

  const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header
      className={cn(
        'shrink-0 bg-white z-30',
        'border-b border-teal-100',
        'bg-gradient-to-r from-teal-50/40 via-white to-white',
      )}
    >
      <div className="flex h-16 items-center justify-between gap-3 px-4 lg:px-6">
        {/* ═════════ IZQUIERDA: menú (mobile) + título dinámico ═════════ */}
        <div className="flex items-center gap-2 lg:gap-3 min-w-0 flex-1">
          {/* Botón hamburguesa — solo mobile */}
          <Button
            variant="ghost"
            size="icon"
            onClick={onMenuClick}
            className="lg:hidden text-gray-600 hover:text-teal-600 hover:bg-teal-50 shrink-0"
            aria-label="Abrir menú"
          >
            <Menu className="h-5 w-5" />
          </Button>

          {/* Título + descripción dinámicos */}
          <div className="min-w-0 flex flex-col justify-center">
            <h1 className="text-base lg:text-lg font-semibold text-gray-900 truncate leading-tight">
              {header?.title || 'Clínica Dental'}
            </h1>
            {header?.description && (
              <p className="text-xs text-gray-500 truncate leading-tight hidden sm:block">
                {header.description}
              </p>
            )}
          </div>
        </div>

        {/* ═════════ DERECHA: acciones de usuario ═════════ */}
        <div className="flex items-center gap-2 shrink-0">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className={cn(
                  'flex items-center gap-2 pl-1 pr-2 py-1 rounded-full',
                  'hover:bg-teal-50 transition-colors',
                  'focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 focus-visible:ring-offset-1',
                )}
                aria-label="Menú de usuario"
              >
                {/* Info del usuario (oculta en pantallas chicas) */}
                <div className="hidden sm:flex flex-col items-end mr-1">
                  <span className="text-sm font-medium text-gray-800 leading-tight">
                    {user?.name || 'Usuario'}
                  </span>
                  <span className="text-[11px] text-teal-600 leading-tight">
                    {roleLabels[user?.role || ''] || user?.role || '—'}
                  </span>
                </div>

                {/* Avatar con foto real o fallback a iniciales */}
                <PrivateImage
                  imageKey={user?.photoUrl}
                  alt={user?.name || 'Usuario'}
                  className="h-10 w-10 rounded-full"
                />

                <ChevronDown className="h-3.5 w-3.5 text-gray-400 hidden sm:block" />
              </button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-64">
              {/* Header del dropdown */}
              <DropdownMenuLabel className="font-normal">
                <div className="flex items-center gap-3 py-1">
                  <PrivateImage
                    imageKey={user?.photoUrl}
                    alt={user?.name || 'Usuario'}
                    className="h-10 w-10 rounded-full"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-gray-900 truncate">
                      {user?.name || 'Usuario'}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                      {user?.email || ''}
                    </p>
                    <p className="text-[11px] text-teal-600 mt-0.5">
                      {roleLabels[user?.role || ''] || user?.role || '—'}
                    </p>
                  </div>
                </div>
              </DropdownMenuLabel>

              <DropdownMenuSeparator />

              <DropdownMenuItem
                onClick={() => navigate('/profile')}
                className="cursor-pointer gap-2 focus:bg-teal-50 focus:text-teal-700"
              >
                <UserCircle className="h-4 w-4" />
                <span>Mi perfil</span>
              </DropdownMenuItem>

              {isAdmin && (
                <DropdownMenuItem
                  onClick={() => navigate('/settings')}
                  className="cursor-pointer gap-2 focus:bg-teal-50 focus:text-teal-700"
                >
                  <Settings className="h-4 w-4" />
                  <span>Configuración</span>
                </DropdownMenuItem>
              )}

              <DropdownMenuSeparator />

              <DropdownMenuItem
                onClick={handleLogout}
                className="cursor-pointer gap-2 text-red-600 focus:bg-red-50 focus:text-red-700"
              >
                <LogOut className="h-4 w-4" />
                <span>Cerrar sesión</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
};