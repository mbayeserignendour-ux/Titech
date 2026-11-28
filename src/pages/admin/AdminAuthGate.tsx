import React, { useState } from 'react';
import { ArrowLeft, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { TitechLogo } from '../../components/TitechLogo';
import { useStore } from '../../context/StoreContext';

export const AdminAuthGate: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const {
    user,
    authToken,
    authLoading,
    loginAdmin,
    loginWithGoogle,
    setUserSession,
    logout,
    navigate,
    showToast,
  } = useStore();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changing, setChanging] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const loggedUser = await loginAdmin(username, password);
      if (loggedUser.mustChangePassword) {
        setCurrentPassword(password);
        showToast(
          'Connexion réussie. Veuillez définir votre nouveau mot de passe.',
          'info'
        );
      } else {
        showToast('Bienvenue dans l’administration TITECH.');
      }
      setPassword('');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleGoogleAdmin = async () => {
    setError('');
    try {
      const u = await loginWithGoogle();
      if (u.role !== 'admin') {
        await logout();
        setError(
          'Ce compte Google ne dispose pas des droits administrateur TITECH.'
        );
      }
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleMandatoryPasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 8) {
      setError('Le nouveau mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Les deux mots de passe ne correspondent pas.');
      return;
    }
    setChanging(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur');
      setUserSession(authToken!, data.user);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Mot de passe administrateur mis à jour avec succès.');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setChanging(false);
    }
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen bg-[#121C26] flex flex-col items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white rounded-xl border border-[#E5E7EB] p-8 space-y-6 shadow-2xl">
          <div className="flex items-center justify-between">
            <TitechLogo variant="dark" size="md" />
            <button
              type="button"
              onClick={() => navigate('/')}
              className="text-xs font-medium text-[#364A5F] hover:text-[#0A91B1] inline-flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Boutique</span>
            </button>
          </div>

          <div>
            <h1 className="font-display font-bold text-2xl text-[#121C26]">
              Administration TITECH
            </h1>
            <p className="text-sm text-[#364A5F]/80 mt-1">
              Accès sécurisé réservé à la gestion de la boutique.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#364A5F] mb-1">
                Identifiant ou e-mail
              </label>
              <input
                required
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
                className="w-full h-11 px-3.5 rounded-lg border border-[#E5E7EB] text-sm outline-none focus:border-[#17C6EA]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#364A5F] mb-1">
                Mot de passe
              </label>
              <input
                required
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-11 px-3.5 rounded-lg border border-[#E5E7EB] text-sm outline-none focus:border-[#17C6EA]"
              />
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full h-11 rounded-lg bg-[#121C26] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#17C6EA] hover:text-[#121C26] transition-colors"
            >
              <Lock className="w-4 h-4" />
              <span>
                {authLoading ? 'Vérification...' : 'Accéder au tableau de bord'}
              </span>
            </button>
          </form>

          <div className="pt-2 border-t border-[#F3F7FA]">
            <button
              type="button"
              onClick={handleGoogleAdmin}
              disabled={authLoading}
              className="w-full h-10 rounded-lg border border-[#E5E7EB] text-xs font-semibold text-[#121C26] hover:bg-[#F3F7FA] transition-colors"
            >
              Connexion Administrateur via Google
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (user.mustChangePassword) {
    return (
      <div className="min-h-screen bg-[#121C26] flex flex-col items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white rounded-xl border border-[#E5E7EB] p-8 space-y-6 shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display font-bold text-xl text-[#121C26]">
                Sécurisation obligatoire
              </h1>
              <p className="text-xs text-[#364A5F]/75">
                Première connexion avec identifiants provisoires
              </p>
            </div>
          </div>

          <p className="text-sm text-[#364A5F] leading-relaxed">
            Pour protéger la boutique TITECH, vous devez remplacer immédiatement le mot de passe provisoire par un mot de passe personnel fort (8 caractères minimum).
          </p>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleMandatoryPasswordChange} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#364A5F] mb-1">
                Mot de passe actuel
              </label>
              <input
                required
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full h-11 px-3.5 rounded-lg border border-[#E5E7EB] text-sm outline-none focus:border-[#17C6EA]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#364A5F] mb-1">
                Nouveau mot de passe (min. 8 caractères)
              </label>
              <input
                required
                minLength={8}
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full h-11 px-3.5 rounded-lg border border-[#E5E7EB] text-sm outline-none focus:border-[#17C6EA]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#364A5F] mb-1">
                Confirmer le nouveau mot de passe
              </label>
              <input
                required
                minLength={8}
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full h-11 px-3.5 rounded-lg border border-[#E5E7EB] text-sm outline-none focus:border-[#17C6EA]"
              />
            </div>

            <button
              type="submit"
              disabled={changing}
              className="w-full h-11 rounded-lg bg-[#17C6EA] text-[#121C26] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#121C26] hover:text-white transition-colors"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>
                {changing
                  ? 'Enregistrement...'
                  : 'Enregistrer et ouvrir le tableau de bord'}
              </span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
