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
import { Account } from '../lib/types';
import { hashPassword } from '../lib/helpers';

interface LoginViewProps {
  accounts: Account[];
  needsBootstrap: boolean;
  bootstrapping: boolean;
  offline: boolean;
  onBootstrap: () => Promise<Account[] | null>;
  onLoginSuccess: (user: Account) => void;
}

const DEMO_ACCOUNTS = [
  { u: 'admin', p: 'admin123', label: 'Admin', note: 'admin / admin123', tone: 'border-emerald-200 bg-emerald-50/70 hover:bg-emerald-50 text-emerald-950' },
  { u: 'kepala', p: 'kepala123', label: 'Kepala Pondok', note: 'kepala / kepala123', tone: 'border-amber-200 bg-amber-50/70 hover:bg-amber-50 text-amber-950' },
  { u: 'ustaz', p: 'ustaz123', label: 'Ustaz / Ustazah', note: 'ustaz / ustaz123', tone: 'border-sky-200 bg-sky-50/70 hover:bg-sky-50 text-sky-950' },
  { u: 'wali', p: 'wali123', label: 'Wali Kelas', note: 'wali / wali123', tone: 'border-indigo-200 bg-indigo-50/70 hover:bg-indigo-50 text-indigo-950' },
  { u: 'santri', p: 'santri123', label: 'Santri / Orang Tua', note: 'santri / santri123 (Ahmad Fauzi)', tone: 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-900 col-span-2' },
];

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
      onLoginSuccess(matched);
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void performLogin(username, password);
  }

  function handleQuickLogin(u: string, p: string) {
    setUsername(u);
    setPassword(p);
    void performLogin(u, p);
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
              Gunakan username dan kata sandi akun Anda tanpa perlu menautkan akun Google.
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
                  placeholder="Contoh: admin"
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
              Akses Cepat Akun Demo (5 Hak Akses)
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.u}
                  type="button"
                  disabled={submitting || bootstrapping}
                  onClick={() => handleQuickLogin(acc.u, acc.p)}
                  className={`rounded-xl border px-3 py-2 text-left transition disabled:opacity-60 ${acc.tone} ${
                    acc.u === 'santri' ? 'col-span-2 sm:col-span-2' : ''
                  }`}
                >
                  <div className="text-xs font-bold leading-tight">{acc.label}</div>
                  <div className="mt-0.5 font-mono text-[10px] opacity-75">{acc.note}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
