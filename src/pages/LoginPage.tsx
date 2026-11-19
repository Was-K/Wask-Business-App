import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  ArrowRight,
  Shield,
  AlertCircle,
  CheckCircle2,
  User,
  Phone,
  Building2,
  Hash,
  MapPin,
  Briefcase,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { ApiError } from '../services/apiClient';
import { authService } from '../services/authService';
import type { UserRole } from '../types/api';

type AuthMode = 'login' | 'register' | 'forgot';

function routeForRole(role?: UserRole): string {
  switch (role) {
    case 'ADMIN':
      return '/admin/dashboard';
    case 'BUSINESS_OWNER':
      return '/business/dashboard';
    default:
      return '/';
  }
}

function translateAuthError(err: unknown): string {
  if (err instanceof Error) {
    return err.message;
  }
  if (err instanceof ApiError) {
    if (err.status === 0) return 'No se pudo contactar al servidor. Verifica tu conexión.';
    if (err.status === 401) return 'Tu cuenta está pendiente de aprobación o las credenciales son incorrectas.';
    if (err.status === 403) return 'No tienes permisos para ingresar a este portal.';
    if (err.status >= 500) return 'El servidor no está disponible. Intenta de nuevo más tarde.';
    return err.message || 'Error al iniciar sesión';
  }
  return 'Error inesperado. Intenta de nuevo.';
}

const INDUSTRY_OPTIONS = [
  'Licorería',
  'Bodega',
  'Tienda de conveniencia',
  'Distribuidora',
  'Restaurante',
  'Bar / Cantina',
  'Supermercado',
  'Otro',
];

const INPUT_CLASS =
  'w-full py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 min-h-[44px]';

const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login, register } = useAuth();
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [forgotStep, setForgotStep] = useState<'request' | 'reset'>('request');
  const [registerForm, setRegisterForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    companyName: '',
    businessIdentifier: '',
    address: '',
    industry: '',
  });

  const handleLoginChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setLoginForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleRegisterChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;
    setRegisterForm((prev) => ({ ...prev, [name]: value }));
  };

  const switchMode = (mode: AuthMode) => {
    setAuthMode(mode);
    setErrorMessage(null);
    setSuccessMessage(null);
    if (mode === 'forgot') {
      setForgotStep('request');
      setForgotEmail((prev) => prev || loginForm.email);
    }
  };

  const handleRequestRecovery = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsLoading(true);
    try {
      await authService.forgotPassword(forgotEmail.trim());
      setSuccessMessage(
        'Si tu correo está registrado, enviamos la solicitud. En prueba piloto pide el código de acceso a soporte WASK o ingrésalo abajo.',
      );
      setForgotStep('reset');
    } catch (err) {
      setErrorMessage(translateAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleCompleteReset = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    if (resetNewPassword.length < 10) {
      setErrorMessage('La nueva contraseña debe tener al menos 10 caracteres.');
      return;
    }
    setIsLoading(true);
    try {
      await authService.resetPassword(resetToken.trim(), resetNewPassword);
      setSuccessMessage('¡Listo! Tu contraseña se actualizó. Ya puedes ingresar.');
      setResetToken('');
      setResetNewPassword('');
      setAuthMode('login');
    } catch (err) {
      setErrorMessage(translateAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsLoading(true);
    try {
      const user = await login(loginForm.email, loginForm.password);
      navigate(routeForRole(user.role));
    } catch (err) {
      setErrorMessage(translateAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    if (registerForm.password !== registerForm.confirmPassword) {
      setErrorMessage('Las contraseñas no coinciden.');
      return;
    }
    if (registerForm.password.length < 10) {
      setErrorMessage('La contraseña debe tener al menos 10 caracteres.');
      return;
    }

    setIsLoading(true);
    try {
      await register({
        firstName: registerForm.firstName,
        lastName: registerForm.lastName,
        email: registerForm.email,
        phone: registerForm.phone || undefined,
        password: registerForm.password,
        companyName: registerForm.companyName,
        businessIdentifier: registerForm.businessIdentifier,
        address: registerForm.address || undefined,
        industry: registerForm.industry || undefined,
      });
      setSuccessMessage(
        'Solicitud enviada correctamente. Un administrador revisará tu negocio antes de habilitar el acceso.',
      );
      setAuthMode('login');
      setRegisterForm({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        password: '',
        confirmPassword: '',
        companyName: '',
        businessIdentifier: '',
        address: '',
        industry: '',
      });
    } catch (err) {
      setErrorMessage(translateAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex items-center justify-center px-4 sm:px-6 lg:px-8 py-10">
      <div className="w-full max-w-md">
        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 sm:px-8 pt-7 pb-6 text-center border-b border-slate-200 bg-slate-50/60">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-blue-600 text-white mb-4 shadow-sm">
              <Shield className="w-6 h-6" aria-hidden="true" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
              {authMode === 'login'
                ? 'Wask Business'
                : authMode === 'forgot'
                ? 'Recuperar contraseña'
                : 'Solicitar cuenta'}
            </h1>
            <p className="text-sm text-slate-600 mt-1.5">
              {authMode === 'login'
                ? 'Portal operativo para comercios y administradores'
                : authMode === 'forgot'
                ? 'Restablece el acceso a tu tienda'
                : 'Licorería · Bodega · Tienda de bebidas'}
            </p>
          </div>

          <div className="px-6 sm:px-8 py-7">
            {/* Mode toggle */}
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200 mb-6">
              {(['login', 'register'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => switchMode(mode)}
                  className={`py-2 px-4 rounded-lg font-semibold text-sm min-h-[40px] ${
                    authMode === mode
                      ? 'bg-white text-slate-900 shadow-sm border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {mode === 'login' ? 'Ingresar' : 'Registrarse'}
                </button>
              ))}
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-3 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800"
              >
                <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
                <p className="text-sm">{errorMessage}</p>
              </div>
            )}

            {successMessage && (
              <div
                role="status"
                className="mb-5 flex items-start gap-3 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800"
              >
                <CheckCircle2 className="w-5 h-5 flex-shrink-0 mt-0.5 text-emerald-600" aria-hidden="true" />
                <p className="text-sm">{successMessage}</p>
              </div>
            )}

            {authMode === 'login' && (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Correo electrónico
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" aria-hidden="true" />
                    <input
                      id="login-email"
                      type="email"
                      name="email"
                      autoComplete="email"
                      value={loginForm.email}
                      onChange={handleLoginChange}
                      placeholder="correo@negocio.com"
                      required
                      className={`${INPUT_CLASS} pl-10 pr-4`}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Contraseña
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" aria-hidden="true" />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      autoComplete="current-password"
                      value={loginForm.password}
                      onChange={handleLoginChange}
                      placeholder="••••••••"
                      required
                      className={`${INPUT_CLASS} pl-10 pr-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-700 py-1"
                  >
                    ¿Olvidaste tu contraseña?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full mt-2 py-3 px-6 rounded-xl font-semibold text-sm bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 min-h-[44px]"
                >
                  {isLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                      Verificando…
                    </>
                  ) : (
                    <>
                      Ingresar al portal
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </>
                  )}
                </button>
              </form>
            )}

            {authMode === 'forgot' && (
              <div className="space-y-4">
                {forgotStep === 'request' ? (
                  <form onSubmit={handleRequestRecovery} className="space-y-4">
                    <p className="text-sm text-slate-700">
                      Ingresa el correo de tu tienda para iniciar el cambio de contraseña.
                    </p>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" aria-hidden="true" />
                      <input
                        type="email"
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        placeholder="correo@negocio.com"
                        required
                        className={`${INPUT_CLASS} pl-10 pr-4`}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full py-3 px-6 rounded-xl font-semibold text-sm bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 min-h-[44px]"
                    >
                      {isLoading ? 'Enviando…' : 'Solicitar recuperación'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setForgotStep('reset')}
                      className="w-full text-xs font-semibold text-blue-600 hover:text-blue-700 py-1"
                    >
                      Ya tengo un código de recuperación
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleCompleteReset} className="space-y-4">
                    <p className="text-sm text-slate-700">
                      Ingresa el código de recuperación y define tu nueva contraseña (mínimo 10 caracteres).
                    </p>
                    <input
                      type="text"
                      value={resetToken}
                      onChange={(e) => setResetToken(e.target.value)}
                      placeholder="Código de recuperación"
                      required
                      className={`${INPUT_CLASS} px-4`}
                    />
                    <input
                      type="password"
                      value={resetNewPassword}
                      onChange={(e) => setResetNewPassword(e.target.value)}
                      placeholder="Nueva contraseña (mínimo 10 caracteres)"
                      required
                      minLength={10}
                      className={`${INPUT_CLASS} px-4`}
                    />
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full py-3 px-6 rounded-xl font-semibold text-sm bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 min-h-[44px]"
                    >
                      {isLoading ? 'Guardando…' : 'Guardar nueva contraseña'}
                    </button>
                  </form>
                )}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="w-full py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  Volver a iniciar sesión
                </button>
              </div>
            )}

            {authMode === 'register' && (
              <form onSubmit={handleRegister} className="space-y-3.5">
                <p className="text-xs font-semibold text-slate-600">Responsable del negocio</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" aria-hidden="true" />
                    <input
                      type="text"
                      name="firstName"
                      autoComplete="given-name"
                      value={registerForm.firstName}
                      onChange={handleRegisterChange}
                      placeholder="Nombre *"
                      required
                      className={`${INPUT_CLASS} pl-10 pr-3`}
                    />
                  </div>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" aria-hidden="true" />
                    <input
                      type="text"
                      name="lastName"
                      autoComplete="family-name"
                      value={registerForm.lastName}
                      onChange={handleRegisterChange}
                      placeholder="Apellido *"
                      required
                      className={`${INPUT_CLASS} pl-10 pr-3`}
                    />
                  </div>
                </div>

                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" aria-hidden="true" />
                  <input
                    type="email"
                    name="email"
                    autoComplete="email"
                    value={registerForm.email}
                    onChange={handleRegisterChange}
                    placeholder="Correo electrónico *"
                    required
                    className={`${INPUT_CLASS} pl-10 pr-4`}
                  />
                </div>

                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" aria-hidden="true" />
                  <input
                    type="tel"
                    name="phone"
                    autoComplete="tel"
                    value={registerForm.phone}
                    onChange={handleRegisterChange}
                    placeholder="Teléfono (opcional)"
                    className={`${INPUT_CLASS} pl-10 pr-4`}
                  />
                </div>

                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" aria-hidden="true" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    autoComplete="new-password"
                    value={registerForm.password}
                    onChange={handleRegisterChange}
                    placeholder="Contraseña (mín. 10 caracteres) *"
                    required
                    minLength={10}
                    className={`${INPUT_CLASS} pl-10 pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" aria-hidden="true" />
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    name="confirmPassword"
                    autoComplete="new-password"
                    value={registerForm.confirmPassword}
                    onChange={handleRegisterChange}
                    placeholder="Confirmar contraseña *"
                    required
                    className={`${INPUT_CLASS} pl-10 pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    aria-label={showConfirm ? 'Ocultar confirmación' : 'Mostrar confirmación'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
                  >
                    {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <p className="text-xs font-semibold text-slate-600 pt-2">Datos del negocio</p>

                <div className="relative">
                  <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" aria-hidden="true" />
                  <input
                    type="text"
                    name="companyName"
                    autoComplete="organization"
                    value={registerForm.companyName}
                    onChange={handleRegisterChange}
                    placeholder="Nombre del negocio *"
                    required
                    className={`${INPUT_CLASS} pl-10 pr-4`}
                  />
                </div>

                <div className="relative">
                  <Hash className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" aria-hidden="true" />
                  <input
                    type="text"
                    name="businessIdentifier"
                    autoComplete="off"
                    value={registerForm.businessIdentifier}
                    onChange={handleRegisterChange}
                    placeholder="RUC o DNI del negocio *"
                    required
                    className={`${INPUT_CLASS} pl-10 pr-4`}
                  />
                </div>

                <div className="relative">
                  <Briefcase className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" aria-hidden="true" />
                  <select
                    name="industry"
                    value={registerForm.industry}
                    onChange={handleRegisterChange}
                    className={`${INPUT_CLASS} pl-10 pr-4`}
                  >
                    <option value="">Tipo de negocio (opcional)</option>
                    {INDUSTRY_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="relative">
                  <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" aria-hidden="true" />
                  <input
                    type="text"
                    name="address"
                    autoComplete="street-address"
                    value={registerForm.address}
                    onChange={handleRegisterChange}
                    placeholder="Dirección (opcional)"
                    className={`${INPUT_CLASS} pl-10 pr-4`}
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full mt-2 py-3 px-6 rounded-xl font-semibold text-sm bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 min-h-[44px]"
                >
                  {isLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                      Enviando solicitud…
                    </>
                  ) : (
                    <>
                      Solicitar cuenta de negocio
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </>
                  )}
                </button>
              </form>
            )}

            <p className="text-center text-sm text-slate-600 mt-6">
              {authMode === 'login' ? (
                <>
                  ¿No tienes cuenta?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className="text-blue-600 hover:text-blue-700 font-semibold"
                  >
                    Registra tu negocio
                  </button>
                </>
              ) : (
                <>
                  ¿Ya tienes cuenta?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="text-blue-600 hover:text-blue-700 font-semibold"
                  >
                    Ingresa aquí
                  </button>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="text-center mt-5 text-xs text-slate-600 flex items-center justify-center gap-2">
          <Shield className="w-4 h-4 text-slate-500" aria-hidden="true" />
          <span>Solo para licorerías, bodegas y tiendas registradas en Wask</span>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
