import React, { useEffect, useState } from 'react';
import {
  Cloud,
  Download,
  History,
  Lock,
  LockOpen,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
  UserPlus,
} from 'lucide-react';
import { Account, AppSettings, DatabaseSnapshot, Semester, UserRole } from '../lib/types';
import { getRoleLabel, hashPassword, makeId } from '../lib/helpers';
import { firebaseMeta } from '../lib/firebase';
import { Modal } from '../components/Modal';

interface SettingsViewProps {
  db: DatabaseSnapshot;
  currentUser: Account;
  onSaveSettings: (settings: AppSettings) => Promise<void>;
  onToggleLock: () => Promise<void>;
  onRefresh: () => Promise<void>;
  onRestore: (snapshot: DatabaseSnapshot) => Promise<void>;
  onReset: () => void;
  onSaveAccount: (account: Account, isNew: boolean) => Promise<void>;
  onDeleteAccount: (account: Account) => void;
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function SettingsView({
  db,
  currentUser,
  onSaveSettings,
  onToggleLock,
  onRefresh,
  onRestore,
  onReset,
  onSaveAccount,
  onDeleteAccount,
  onToast,
}: SettingsViewProps) {
  const isAdmin = currentUser.role === 'admin';
  const [schoolName, setSchoolName] = useState(db.settings.schoolName);
  const [headmaster, setHeadmaster] = useState(db.settings.headmaster);
  const [address, setAddress] = useState(db.settings.address);
  const [city, setCity] = useState(db.settings.city);
  const [academicYear, setAcademicYear] = useState(db.settings.academicYear);
  const [semester, setSemester] = useState<Semester>(db.settings.semester);
  const [savingSettings, setSavingSettings] = useState(false);

  const [accOpen, setAccOpen] = useState(false);
  const [editingAcc, setEditingAcc] = useState<Account | null>(null);
  const [accUser, setAccUser] = useState('');
  const [accPass, setAccPass] = useState('');
  const [accName, setAccName] = useState('');
  const [accRole, setAccRole] = useState<UserRole>('ustaz');
  const [accLinkedId, setAccLinkedId] = useState('');
  const [savingAcc, setSavingAcc] = useState(false);

  useEffect(() => {
    setSchoolName(db.settings.schoolName);
    setHeadmaster(db.settings.headmaster);
    setAddress(db.settings.address);
    setCity(db.settings.city);
    setAcademicYear(db.settings.academicYear);
    setSemester(db.settings.semester);
  }, [db.settings]);

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await onSaveSettings({
        ...db.settings,
        schoolName: schoolName.trim(),
        headmaster: headmaster.trim(),
        address: address.trim(),
        city: city.trim(),
        academicYear: academicYear.trim(),
        semester,
      });
    } finally {
      setSavingSettings(false);
    }
  }

  function handleBackup() {
    const content = JSON.stringify(db, null, 2);
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Backup_ERaport_PPMU_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onToast('Backup JSON berhasil diunduh.');
  }

  function handleRestoreFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || '{}')) as Partial<DatabaseSnapshot>;
        if (!parsed.settings || typeof parsed.settings !== 'object' || !Array.isArray(parsed.students) || !Array.isArray(parsed.accounts)) {
          throw new Error('Struktur JSON tidak valid');
        }
        const normalized: DatabaseSnapshot = {
          settings: parsed.settings,
          accounts: parsed.accounts,
          teachers: Array.isArray(parsed.teachers) ? parsed.teachers : [],
          classes: Array.isArray(parsed.classes) ? parsed.classes : [],
          subjects: Array.isArray(parsed.subjects) ? parsed.subjects : [],
          students: parsed.students,
          grades: Array.isArray(parsed.grades) ? parsed.grades : [],
          akhlak: Array.isArray(parsed.akhlak) ? parsed.akhlak : [],
          attendance: Array.isArray(parsed.attendance) ? parsed.attendance : [],
          records: Array.isArray(parsed.records) ? parsed.records : [],
          waliNotes: Array.isArray(parsed.waliNotes) ? parsed.waliNotes : [],
          announcements: Array.isArray(parsed.announcements) ? parsed.announcements : [],
          auditLog: Array.isArray(parsed.auditLog) ? parsed.auditLog : [],
        };
        await onRestore(normalized);
      } catch {
        onToast('File backup JSON tidak valid.', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  function openCreateAccountModal() {
    if (!isAdmin) return;
    setEditingAcc(null);
    setAccName('');
    setAccUser('');
    setAccPass('');
    setAccRole('ustaz');
    setAccLinkedId('');
    setAccOpen(true);
  }

  function openEditAccountModal(acc: Account) {
    if (!isAdmin) return;
    setEditingAcc(acc);
    setAccName(acc.name);
    setAccUser(acc.username);
    setAccPass('');
    setAccRole(acc.role);
    setAccLinkedId(acc.linkedId || '');
    setAccOpen(true);
  }

  function closeAccountModal() {
    setAccOpen(false);
    setEditingAcc(null);
    setAccPass('');
  }

  async function handleSaveAccount(e: React.FormEvent) {
    e.preventDefault();
    if (!isAdmin) {
      onToast('Hanya Administrator yang dapat mengelola akun.', 'error');
      return;
    }
    const cleanUser = accUser.trim().toLowerCase();
    const cleanName = accName.trim();
    const isEditingAdmin = editingAcc?.role === 'admin';
    const nextRole: UserRole = isEditingAdmin ? 'admin' : accRole;
    if (!cleanUser || !cleanName) return;
    if ((!editingAcc || !editingAcc.passwordHash) && !accPass) {
      onToast('Kata sandi wajib diisi.', 'error');
      return;
    }
    if (accPass && accPass.length < 4) {
      onToast('Kata sandi minimal 4 karakter.', 'error');
      return;
    }
    if (!isEditingAdmin && (cleanUser === 'admin' || nextRole === 'admin')) {
      onToast('Peran dan username Administrator tidak dapat dibuat untuk akun lain.', 'error');
      return;
    }
    const exists = db.accounts.some(
      (a) => a.id !== editingAcc?.id && a.username.toLowerCase() === cleanUser
    );
    if (exists) {
      onToast('Username sudah digunakan.', 'error');
      return;
    }
    setSavingAcc(true);
    try {
      const passwordHash = accPass
        ? await hashPassword(accPass)
        : editingAcc!.passwordHash;
      await onSaveAccount(
        {
          id: editingAcc ? editingAcc.id : makeId('u'),
          username: cleanUser,
          passwordHash,
          name: cleanName,
          role: nextRole,
          linkedId: nextRole === 'kepala' || nextRole === 'admin' ? '' : accLinkedId,
        },
        !editingAcc
      );
      setEditingAcc(null);
      setAccUser('');
      setAccPass('');
      setAccName('');
      setAccLinkedId('');
      setAccOpen(false);
    } catch {
      // error toast handled by App
    } finally {
      setSavingAcc(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="mb-4 font-display text-sm font-bold text-slate-900">
          Pengaturan Pondok & Tahun Ajaran
        </h3>
        <form onSubmit={handleSaveSettings} className="space-y-3.5 text-sm">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Nama Pondok</label>
            <input disabled={!isAdmin} value={schoolName} onChange={(e) => setSchoolName(e.target.value)} maxLength={150} className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-[#064e3b] disabled:bg-slate-50" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Kepala Pondok</label>
            <input disabled={!isAdmin} value={headmaster} onChange={(e) => setHeadmaster(e.target.value)} maxLength={120} className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-[#064e3b] disabled:bg-slate-50" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Alamat</label>
            <input disabled={!isAdmin} value={address} onChange={(e) => setAddress(e.target.value)} maxLength={300} className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-[#064e3b] disabled:bg-slate-50" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Kota</label>
              <input disabled={!isAdmin} value={city} onChange={(e) => setCity(e.target.value)} maxLength={80} className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-[#064e3b] disabled:bg-slate-50" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Tahun Ajaran</label>
              <input disabled={!isAdmin} value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} maxLength={20} className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono outline-none focus:border-[#064e3b] disabled:bg-slate-50" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Semester</label>
              <select disabled={!isAdmin} value={semester} onChange={(e) => setSemester(e.target.value as Semester)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 outline-none focus:border-[#064e3b] disabled:bg-slate-50">
                <option value="Ganjil">Ganjil</option>
                <option value="Genap">Genap</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={() => void onToggleLock()}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
                db.settings.raportLocked
                  ? 'border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100'
                  : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
              }`}
            >
              {db.settings.raportLocked ? <LockOpen className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
              {db.settings.raportLocked ? 'Buka Kunci Rapor' : 'Validasi & Kunci Rapor'}
            </button>
            {isAdmin && (
              <button type="submit" disabled={savingSettings} className="rounded-lg bg-[#064e3b] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#065f46] disabled:opacity-60">
                {savingSettings ? 'Menyimpan...' : 'Simpan Pengaturan'}
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-3 flex items-center gap-2">
          <Cloud className="h-4 w-4 text-emerald-800" />
          <h3 className="font-display text-sm font-bold text-slate-900">
            Database Firebase Firestore & Backup
          </h3>
        </div>
        <p className="mb-4 text-xs leading-relaxed text-slate-500">
          Seluruh data tersimpan di Cloud Firestore (<span className="font-mono text-slate-700">{firebaseMeta.projectId}</span>). Akses Administrator diamankan melalui akun Google resmi.
        </p>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => void onRefresh()}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-semibold text-slate-800 transition hover:bg-slate-100"
          >
            <RefreshCw className="h-4 w-4" />
            Sinkronkan Ulang dari Firebase
          </button>

          <button
            type="button"
            onClick={handleBackup}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs font-semibold text-emerald-950 transition hover:bg-emerald-50"
          >
            <Download className="h-4 w-4" />
            Unduh Backup Database (JSON)
          </button>

          {isAdmin && (
            <>
              <label className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-sky-200 bg-sky-50/70 p-3 text-xs font-semibold text-sky-950 transition hover:bg-sky-50">
                <Upload className="h-4 w-4" />
                Restore Database JSON ke Firebase
                <input type="file" accept=".json" onChange={handleRestoreFile} className="hidden" />
              </label>

              <button
                type="button"
                onClick={onReset}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50/70 p-3 text-xs font-semibold text-red-800 transition hover:bg-red-50"
              >
                <RotateCcw className="h-4 w-4" />
                Reset ke Data Contoh Awal
              </button>
            </>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-2">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-emerald-800" />
            <h3 className="font-display text-sm font-bold text-slate-900">
              Manajemen Akun Pengguna (Username & Kata Sandi)
            </h3>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={openCreateAccountModal}
              className="inline-flex items-center gap-1 rounded-lg bg-[#064e3b] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#065f46]"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Akun
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-y border-slate-200 bg-slate-50 font-semibold text-slate-600">
              <tr>
                <th className="px-3 py-2.5">Nama</th>
                <th className="px-3 py-2.5">Username</th>
                <th className="px-3 py-2.5">Peran</th>
                {isAdmin && <th className="px-3 py-2.5 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {db.accounts.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50/70">
                  <td className="px-3 py-2.5 text-sm font-medium text-slate-900">{a.name}</td>
                  <td className="px-3 py-2.5 font-mono text-slate-700">{a.username}</td>
                  <td className="px-3 py-2.5 text-slate-600">{getRoleLabel(a.role)}</td>
                  {isAdmin && (
                    <td className="px-3 py-2.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        {a.role === 'admin' && (
                          <span className="mr-1 text-[11px] font-medium text-emerald-700">
                            Google &amp; Sandi
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditAccountModal(a)}
                          aria-label={`Edit akun ${a.username}`}
                          title={a.role === 'admin' ? 'Edit akun & kata sandi admin' : 'Edit akun'}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-emerald-50 hover:text-[#064e3b]"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        {a.role !== 'admin' && a.id !== currentUser.id && (
                          <button
                            type="button"
                            onClick={() => onDeleteAccount(a)}
                            aria-label={`Hapus akun ${a.username}`}
                            title="Hapus akun"
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-2">
        <div className="mb-3 flex items-center gap-2">
          <History className="h-4 w-4 text-slate-600" />
          <h3 className="font-display text-sm font-bold text-slate-900">
            Riwayat Perubahan & Audit Aktivitas
          </h3>
        </div>
        <div className="max-h-60 divide-y divide-slate-100 overflow-y-auto text-xs">
          {db.auditLog.length === 0 ? (
            <p className="py-4 text-center text-slate-400">Belum ada aktivitas tercatat.</p>
          ) : (
            db.auditLog.map((l) => (
              <div key={l.id} className="flex justify-between gap-4 py-2.5">
                <div>
                  <span className="font-semibold text-emerald-950">{l.user}</span>
                  <span className="text-slate-600">: {l.action}</span>
                </div>
                <span className="shrink-0 font-mono text-slate-400 tabular-nums">{l.time}</span>
              </div>
            ))
          )}
        </div>
      </div>

      <Modal
        open={isAdmin && accOpen}
        title={editingAcc ? 'Edit Akun Pengguna' : 'Tambah Akun Pengguna Baru'}
        onClose={closeAccountModal}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSaveAccount} className="space-y-3.5 text-sm">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Nama Lengkap</label>
            <input required maxLength={120} value={accName} onChange={(e) => setAccName(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-[#064e3b]" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Username</label>
              <input required minLength={2} maxLength={50} value={accUser} onChange={(e) => setAccUser(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono outline-none focus:border-[#064e3b]" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                {editingAcc ? 'Kata Sandi Baru (opsional)' : 'Kata Sandi'}
              </label>
              <input
                required={!editingAcc || !editingAcc.passwordHash}
                type="password"
                minLength={4}
                placeholder={editingAcc?.passwordHash ? 'Kosongkan jika tetap' : ''}
                value={accPass}
                onChange={(e) => setAccPass(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-[#064e3b]"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Peran</label>
            {editingAcc?.role === 'admin' ? (
              <>
                <input
                  disabled
                  value="Administrator Sistem"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-700"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Akun Administrator dapat masuk menggunakan username/kata sandi maupun akun Google resmi.
                </p>
              </>
            ) : (
              <>
                <select value={accRole} onChange={(e) => { setAccRole(e.target.value as UserRole); setAccLinkedId(''); }} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 outline-none focus:border-[#064e3b]">
                  <option value="kepala">Kepala Pondok</option>
                  <option value="ustaz">Ustaz / Ustazah</option>
                  <option value="wali">Wali Kelas</option>
                  <option value="santri">Santri / Wali</option>
                </select>
                <p className="mt-1 text-[11px] text-slate-500">
                  Peran Administrator hanya dikelola melalui akun admin utama.
                </p>
              </>
            )}
          </div>
          {accRole === 'santri' && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Tautkan ke Santri</label>
              <select value={accLinkedId} onChange={(e) => setAccLinkedId(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 outline-none focus:border-[#064e3b]">
                <option value="">Pilih santri...</option>
                {db.students.map((s) => (
                  <option key={s.id} value={s.id}>{s.name} ({s.nis})</option>
                ))}
              </select>
            </div>
          )}
          {(accRole === 'ustaz' || accRole === 'wali') && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Tautkan ke Pengajar</label>
              <select value={accLinkedId} onChange={(e) => setAccLinkedId(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 outline-none focus:border-[#064e3b]">
                <option value="">Pilih pengajar...</option>
                {db.teachers.map((t) => {
                  const waliCls = db.classes.find((c) => c.waliId === t.id);
                  return (
                    <option key={t.id} value={t.id}>
                      {t.name}{waliCls ? ` (Wali: ${waliCls.name})` : ''}
                    </option>
                  );
                })}
              </select>
              {accRole === 'wali' && (
                <p className="mt-1 text-[11px] text-slate-500">
                  Akun Wali Kelas otomatis hanya mengakses 1 kelas yang ditugaskan kepada pengajar tersebut.
                </p>
              )}
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={closeAccountModal} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">
              Batal
            </button>
            <button type="submit" disabled={savingAcc} className="rounded-lg bg-[#064e3b] px-4 py-2 text-sm font-semibold text-white">
              {savingAcc ? 'Menyimpan...' : editingAcc ? 'Simpan Perubahan' : 'Buat Akun'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
