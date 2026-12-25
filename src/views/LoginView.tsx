import React, { useState } from 'react';
import {
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  User,
} from 'lucide-react';
import { signInWithPopup, signOut } from 'firebase/auth';
import { Account } from '../lib/types';
import { hashPassword } from '../lib/helpers';
import { ADMIN_GOOGLE_EMAIL, auth, googleProvider } from '../lib/firebase';

interface LoginViewProps {
  accounts: Account[];
  needsBootstrap: boolean;
  bootstrapping: boolean;
  offline: boolean;
  onBootstrap: () => Promise<Account[] | null>;
  onLoginSuccess: (user: Account) => void;
}


export function LoginView({
  accounts,
  needsBootstrap,
  bootstrapping,
  offline,
  onBootstrap,
  onLoginSuccess,
}: LoginViewProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function performLogin(u: string, p: string) {
    setError('');
    setSubmitting(true);
    try {
      let pool = accounts;
      if (needsBootstrap || pool.length === 0) {
        const seeded = await onBootstrap();
        if (!seeded || seeded.length === 0) {
          setError('Gagal menyiapkan data awal ke Firebase Firestore. Coba beberapa saat lagi.');
          return;
        }
        pool = seeded;
      }

      const normalizedUser = u.trim().toLowerCase();
      const hashed = await hashPassword(p);
      const matched = pool.find(
        (acc) => acc.username.toLowerCase() === normalizedUser && acc.passwordHash === hashed
      );

      if (!matched) {
        setError('Username atau kata sandi tidak sesuai.');
        return;
      }
      if (matched.role === 'admin') {
        setError('Khusus akun Admin, silakan masuk menggunakan tombol Masuk Admin dengan Google di bawah.');
        return;
      }
      onLoginSuccess(matched);
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void performLogin(username, password);
  }

  async function handleAdminGoogleLogin() {
    setError('');
    setSubmitting(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const email = result.user.email?.trim().toLowerCase() || '';
      if (!result.user.emailVerified || email !== ADMIN_GOOGLE_EMAIL.toLowerCase()) {
        try {
          await signOut(auth);
        } catch {
          // ignore cleanup failure
        }
        setError('Akses ditolak. Hanya akun Google Admin resmi yang dapat masuk sebagai Administrator.');
        return;
      }

      let pool = accounts;
      if (needsBootstrap || pool.length === 0) {
        const seeded = await onBootstrap();
        if (!seeded || seeded.length === 0) {
          setError('Gagal menyiapkan data awal ke Firebase Firestore. Coba beberapa saat lagi.');
          return;
        }
        pool = seeded;
      }

      const existingAdmin = pool.find((acc) => acc.role === 'admin');
      const adminUser: Account = existingAdmin || {
        id: 'u1',
        username: 'admin',
        passwordHash: '',
        name: result.user.displayName || 'Administrator Sistem',
        role: 'admin',
        linkedId: '',
      };
      onLoginSuccess(adminUser);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      if (code === 'auth/popup-blocked') {
        setError('Popup login Google diblokir oleh browser. Izinkan popup untuk situs ini lalu coba kembali.');
      } else if (code === 'auth/unauthorized-domain') {
        setError('Domain situs ini belum diizinkan pada konfigurasi Firebase Authentication.');
      } else if (code === 'auth/operation-not-allowed') {
        setError('Metode masuk Google belum diaktifkan di proyek Firebase Anda.');
      } else if (code === 'auth/network-request-failed') {
        setError('Koneksi jaringan bermasalah saat menghubungi Google. Periksa internet lalu coba kembali.');
      } else {
        setError('Gagal masuk dengan akun Google. Pastikan popup tidak diblokir dan coba kembali.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="pesantren-pattern flex min-h-screen items-center justify-center p-4 sm:p-8">
      <div className="grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-3xl border border-amber-300/25 bg-white shadow-2xl md:grid-cols-12">
        <div className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#042f24] via-[#064e3b] to-[#065f46] p-8 text-white md:col-span-5">
          <div className="pointer-events-none absolute -bottom-20 -right-20 h-56 w-56 rounded-full border-4 border-amber-400/15" />
          <div className="pointer-events-none absolute -top-12 -left-12 h-32 w-32 rounded-full border-2 border-amber-400/10" />

          <div className="relative z-10">
            <div className="mb-8 flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-amber-400/60 bg-amber-400/15 text-amber-300">
                <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 3c-2.5 2-4 4.5-4 7h8c0-2.5-1.5-5-4-7Z" />
                  <path d="M4 21V11a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v10" />
                  <path d="M9 21v-5a3 3 0 0 1 6 0v5" />
                  <path d="M2 21h20" />
                  <path d="M12 1v2" />
                </svg>
              </div>
              <div>
                <p className="text-[11px] font-medium tracking-wide text-amber-300">Sistem Informasi Akademik</p>
                <h1 className="font-display text-lg font-bold leading-tight text-white">E-Raport Pesantren</h1>
              </div>
            </div>

            <p className="font-arabic mb-2 text-2xl font-bold tracking-wide text-amber-300">
              مفتاح العلوم كاليسات
            </p>
            <h2 className="font-display text-xl font-bold leading-snug text-white">
              PP Miftahul Ulum Kalisat
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-emerald-100/85">
              Sistem penilaian santri digital berbasis cloud untuk pengelolaan nilai akademik, akhlak, kehadiran, dan cetak E-Raport A4 secara terpusat.
            </p>
          </div>

          <div className="relative z-10 mt-8 border-t border-emerald-700/70 pt-5">
            <p className="mb-2.5 text-xs font-semibold text-amber-200">Fitur Utama</p>
            <ul className="space-y-2 text-xs text-emerald-100/90">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span>Otomatisasi nilai akhir, predikat, dan deskripsi</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span>Penilaian akhlak dan poin kedisiplinan santri</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span>Cetak E-Raport resmi format PDF A4</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span>Tersimpan langsung di Firebase Firestore</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col justify-center p-8 md:col-span-7 md:p-10">
          <div className="mb-6">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
              Masuk ke Sistem
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Gunakan username dan kata sandi untuk Kepala Pondok, Ustaz/Ustazah, Wali Kelas, atau Santri. Khusus Admin, masuk menggunakan akun Google.
            </p>
          </div>

          {offline && (
            <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
              Koneksi ke Firebase sedang terputus. Periksa jaringan internet Anda lalu muat ulang halaman.
            </div>
          )}

          {needsBootstrap && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-950">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 shrink-0 text-emerald-800" />
                <span>Database Firebase masih kosong. Siapkan data awal untuk mulai masuk.</span>
              </div>
              <button
                type="button"
                disabled={bootstrapping}
                onClick={() => void onBootstrap()}
                className="whitespace-nowrap rounded-lg bg-[#064e3b] px-3 py-1.5 font-semibold text-white transition hover:bg-[#065f46] disabled:opacity-60"
              >
                {bootstrapping ? 'Menyiapkan...' : 'Siapkan Data Awal'}
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-username" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Username
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="login-username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Contoh: ustaz / wali / santri"
                  autoComplete="username"
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-[#064e3b] focus:ring-2 focus:ring-[#064e3b]/15"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="login-password"
                  type={showPass ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  autoComplete="current-password"
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 outline-none transition focus:border-[#064e3b] focus:ring-2 focus:ring-[#064e3b]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition hover:text-slate-700"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || bootstrapping}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#064e3b] py-3 text-sm font-semibold text-white transition hover:bg-[#065f46] disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" />
              <span>{submitting || bootstrapping ? 'Memproses...' : 'Masuk Sekarang'}</span>
            </button>
          </form>

          <div className="mt-6 border-t border-slate-200 pt-5">
            <p className="mb-3 text-xs font-semibold text-slate-500">
              Khusus Administrator Sistem
            </p>
            <button
              type="button"
              disabled={submitting || bootstrapping}
              onClick={() => void handleAdminGoogleLogin()}
              className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:border-slate-400 hover:bg-slate-50 disabled:opacity-60"
            >
              <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              <span>Masuk Admin dengan Google</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
