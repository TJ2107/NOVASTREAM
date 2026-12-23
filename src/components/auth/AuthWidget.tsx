import React, { useState } from 'react';
import { User, LogIn, LogOut, CheckCircle2 } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';

interface Props {
  collapsed?: boolean;
}

export function AuthWidget({ collapsed = false }: Props) {
  const { user, isAdmin, signInWithGoogle, signOut } = useAuthStore();
  const [loading, setLoading] = useState(false);

  const handleAuthAction = async () => {
    setLoading(true);
    try {
      if (user) {
        await signOut();
      } else {
        await signInWithGoogle();
      }
    } catch {
      // handled in auth store
    } finally {
      setLoading(false);
    }
  };

  if (collapsed) {
    return (
      <button
        onClick={handleAuthAction}
        disabled={loading}
        className="w-10 h-10 mx-auto rounded-lg flex items-center justify-center bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] text-white transition-colors overflow-hidden"
        title={user ? `Connecté : ${user.displayName || user.email}` : 'Connexion Google'}
        aria-label={user ? 'Se déconnecter' : 'Connexion Google'}
      >
        {user?.photoURL ? (
          <img
            src={user.photoURL}
            alt={user.displayName || 'Profil'}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        ) : user ? (
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
        ) : (
          <LogIn className="w-4 h-4 text-zinc-300" />
        )}
      </button>
    );
  }

  return (
    <div className="px-2.5 py-2 rounded-lg bg-white/[0.03] border border-white/[0.06]">
      {user ? (
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg overflow-hidden shrink-0 bg-zinc-800 border border-white/[0.1] flex items-center justify-center">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Profil'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-white font-semibold text-xs">
                  {user.displayName?.[0]?.toUpperCase() || 'U'}
                </span>
              )}
            </div>
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-xs font-semibold text-white truncate">
                  {user.displayName || 'Utilisateur'}
                </span>
                {isAdmin && (
                  <span className="text-[11px] font-medium text-amber-400 shrink-0">
                    Admin
                  </span>
                )}
              </div>
              <span className="text-[11px] text-zinc-500 truncate block">
                {user.email}
              </span>
            </div>
          </div>

          <button
            onClick={handleAuthAction}
            disabled={loading}
            className="p-2 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-white/[0.06] transition-colors shrink-0"
            title="Se déconnecter"
            aria-label="Se déconnecter"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <button
          onClick={handleAuthAction}
          disabled={loading}
          className="w-full py-2 px-3 rounded-lg bg-[#E50914] hover:bg-[#F40612] text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
        >
          <User className="w-3.5 h-3.5" />
          <span>{loading ? 'Connexion...' : 'Connexion Google'}</span>
        </button>
      )}
    </div>
  );
}
