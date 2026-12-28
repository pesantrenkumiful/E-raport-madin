import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Database,
  Lock,
  LockOpen,
  Megaphone,
  Plus,
  Printer,
  School,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Account, Announcement, DatabaseSnapshot, ViewId } from '../lib/types';
import { calcAttendancePercent, calcFinalScore, getPredicate, sanitizeId } from '../lib/helpers';
import { Modal } from '../components/Modal';

interface DashboardViewProps {
  db: DatabaseSnapshot;
  currentUser: Account;
  onNavigate: (view: ViewId) => void;
  onToggleLock: () => Promise<void>;
  onAddAnnouncement: (title: string, body: string) => Promise<void>;
  onDeleteAnnouncement: (ann: Announcement) => void;
  onImportRealRoster?: () => Promise<void>;
}

const PREDICATE_COLORS = ['#065f46', '#0284c7', '#c89d2b', '#dc2626'];

export function DashboardView({
  db,
  currentUser,
  onNavigate,
  onToggleLock,
  onAddAnnouncement,
  onDeleteAnnouncement,
  onImportRealRoster,
}: DashboardViewProps) {
  const canManageAnn = currentUser.role === 'admin' || currentUser.role === 'kepala';
  const [annOpen, setAnnOpen] = useState(false);
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [savingAnn, setSavingAnn] = useState(false);
  const [importing, setImporting] = useState(false);

  const validGrades = useMemo(() => {
    const studentIds = new Set(db.students.map((s) => s.id));
    const subjectIds = new Set(db.subjects.map((m) => m.id));
    return db.grades.filter((g) => studentIds.has(g.studentId) && subjectIds.has(g.subjectId));
  }, [db.grades, db.students, db.subjects]);

  const attMap = useMemo(() => {
    const map = new Map<string, (typeof db.attendance)[number]>();
    db.attendance.forEach((a) => map.set(a.id, a));
    return map;
  }, [db.attendance]);

  const gradeScore = useMemo(
    () => (g: (typeof db.grades)[number]) =>
      calcFinalScore(g, calcAttendancePercent(attMap.get(sanitizeId(`${g.studentId}_${g.semester}`)))),
    [attMap]
  );

  const avgAll = useMemo(() => {
    if (validGrades.length === 0) return '0.0';
    const sum = validGrades.reduce((acc, g) => acc + gradeScore(g), 0);
    return (sum / validGrades.length).toFixed(1);
  }, [validGrades, gradeScore]);

  const activeStudentsCount = useMemo(
    () => db.students.filter((s) => s.status === 'Aktif').length,
    [db.students]
  );

  const classChartData = useMemo(() => {
    return db.classes.map((c) => {
      const studentIds = new Set(db.students.filter((s) => s.classId === c.id).map((s) => s.id));
      const classGrades = validGrades.filter((g) => studentIds.has(g.studentId));
      const avg = classGrades.length
        ? Number((classGrades.reduce((sum, g) => sum + gradeScore(g), 0) / classGrades.length).toFixed(1))
        : 0;
      return { name: c.name, rataRata: avg };
    });
  }, [db.classes, db.students, validGrades, gradeScore]);

  const predicateChartData = useMemo(() => {
    const counts = { A: 0, B: 0, C: 0, D: 0 };
    validGrades.forEach((g) => {
      const p = getPredicate(gradeScore(g)).p;
      counts[p] += 1;
    });
    return [
      { name: 'Predikat A', value: counts.A },
      { name: 'Predikat B', value: counts.B },
      { name: 'Predikat C', value: counts.C },
      { name: 'Predikat D', value: counts.D },
    ];
  }, [validGrades, gradeScore]);

  async function submitAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) return;
    setSavingAnn(true);
    try {
      await onAddAnnouncement(annTitle.trim(), annBody.trim());
      setAnnTitle('');
      setAnnBody('');
      setAnnOpen(false);
    } catch {
      // error toast handled by App
    } finally {
      setSavingAnn(false);
    }
  }

  async function handleImportRoster() {
    if (!onImportRealRoster) return;
    setImporting(true);
    try {
      await onImportRealRoster();
    } catch {
      // error toast handled by App
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="space-y-6">
      {currentUser.role === 'admin' && onImportRealRoster && db.students.length === 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-5 py-4 text-sm text-emerald-950">
          <div className="flex items-center gap-3">
            <Database className="h-5 w-5 shrink-0 text-emerald-800" />
            <div>
              <p className="font-display font-bold">209 Data Santri Resmi (9 Kelas) Siap Dimuat</p>
              <p className="text-xs text-emerald-800/85">
                Impor daftar santri dari 9 file PDF (Awwaliyah 1A–3B &amp; Wustho 1–3) ke database dalam satu klik.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={importing}
            onClick={() => void handleImportRoster()}
            className="rounded-xl bg-[#064e3b] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#065f46] disabled:opacity-60"
          >
            {importing ? 'Mengimpor...' : 'Muat 209 Data Santri'}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5">
          <div>
            <p className="text-xs font-medium text-slate-500">Total Santri</p>
            <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">{db.students.length}</p>
            <p className="mt-0.5 text-xs text-emerald-700">{activeStudentsCount} aktif</p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800">
            <Users className="h-5 w-5" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5">
          <div>
            <p className="text-xs font-medium text-slate-500">Ustaz & Ustazah</p>
            <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">{db.teachers.length}</p>
            <p className="mt-0.5 text-xs text-slate-500">Tenaga pengajar</p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            <UserCheck className="h-5 w-5" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5">
          <div>
            <p className="text-xs font-medium text-slate-500">Kelas / Rombel</p>
            <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">{db.classes.length}</p>
            <p className="mt-0.5 text-xs text-slate-500">{db.subjects.length} mata pelajaran</p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
            <School className="h-5 w-5" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl bg-gradient-to-br from-[#064e3b] to-[#042f24] p-5 text-white">
          <div>
            <p className="text-xs font-medium text-amber-300">Rata-rata Nilai</p>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums">{avgAll}</p>
            <p className="mt-0.5 text-xs text-emerald-100/80">
              {db.settings.academicYear} · {db.settings.semester}
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-300/35 bg-amber-300/15 text-amber-300">
            <Award className="h-5 w-5" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-7">
          <h3 className="mb-4 font-display text-sm font-bold text-slate-900">
            Perkembangan Akademik per Kelas
          </h3>
          <div className="h-64 w-full">
            {classChartData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                Belum ada data kelas untuk ditampilkan.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={classChartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} axisLine={{ stroke: '#cbd5e1' }} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                    formatter={(value) => [value, 'Rata-rata']}
                  />
                  <Bar dataKey="rataRata" fill="#065f46" radius={[6, 6, 0, 0]} maxBarSize={56} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5">
          <h3 className="mb-4 font-display text-sm font-bold text-slate-900">
            Distribusi Predikat Nilai
          </h3>
          <div className="h-64 w-full">
            {validGrades.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                Belum ada data nilai untuk ditampilkan.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={predicateChartData}
                    cx="50%"
                    cy="45%"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {predicateChartData.map((entry, idx) => (
                      <Cell key={entry.name} fill={PREDICATE_COLORS[idx % PREDICATE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-8">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-amber-600" />
              <h3 className="font-display text-sm font-bold text-slate-900">Pengumuman Pondok Pesantren</h3>
            </div>
            {canManageAnn && (
              <button
                type="button"
                onClick={() => setAnnOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#064e3b] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#065f46]"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah
              </button>
            )}
          </div>

          {db.announcements.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">Belum ada pengumuman yang diterbitkan.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {db.announcements.map((a) => (
                <div key={a.id} className="flex items-start justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
                  <div>
                    <h4 className="font-display text-sm font-semibold text-slate-900">{a.title}</h4>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{a.body}</p>
                    <p className="mt-1.5 font-mono text-[11px] text-slate-400">{a.date}</p>
                  </div>
                  {canManageAnn && (
                    <button
                      type="button"
                      onClick={() => onDeleteAnnouncement(a)}
                      aria-label="Hapus pengumuman"
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-4">
          <h3 className="mb-3 font-display text-sm font-bold text-slate-900">Akses Cepat</h3>
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => onNavigate('raport')}
              className="flex w-full items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-left transition hover:bg-emerald-50"
            >
              <Printer className="h-4 w-4 shrink-0 text-emerald-800" />
              <div>
                <div className="text-xs font-bold text-emerald-950">Cetak E-Raport A4</div>
                <div className="text-[11px] text-emerald-800/80">Pratinjau & simpan PDF</div>
              </div>
            </button>

            {currentUser.role !== 'santri' && (
              <button
                type="button"
                onClick={() => onNavigate('grades')}
                className="flex w-full items-center gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-left transition hover:bg-amber-50"
              >
                <BookOpen className="h-4 w-4 shrink-0 text-amber-800" />
                <div>
                  <div className="text-xs font-bold text-amber-950">Input Nilai Akademik</div>
                  <div className="text-[11px] text-amber-800/80">Hitung otomatis & deskripsi</div>
                </div>
              </button>
            )}

            {canManageAnn && (
              <button
                type="button"
                onClick={() => void onToggleLock()}
                className="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-left transition hover:bg-slate-100"
              >
                {db.settings.raportLocked ? (
                  <LockOpen className="h-4 w-4 shrink-0 text-emerald-700" />
                ) : (
                  <Lock className="h-4 w-4 shrink-0 text-red-600" />
                )}
                <div>
                  <div className="text-xs font-bold text-slate-900">
                    {db.settings.raportLocked ? 'Buka Kunci Rapor' : 'Validasi & Kunci Rapor'}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Status: {db.settings.raportLocked ? 'Terkunci' : 'Terbuka'}
                  </div>
                </div>
              </button>
            )}
          </div>
        </div>
      </div>

      <Modal open={annOpen} title="Tambah Pengumuman Pondok" onClose={() => setAnnOpen(false)} maxWidthClass="max-w-lg">
        <form onSubmit={submitAnnouncement} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Judul Pengumuman</label>
            <input
              type="text"
              required
              maxLength={160}
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#064e3b]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Isi Pengumuman</label>
            <textarea
              rows={4}
              required
              maxLength={1500}
              value={annBody}
              onChange={(e) => setAnnBody(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#064e3b]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAnnOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={savingAnn}
              className="rounded-lg bg-[#064e3b] px-4 py-2 text-sm font-semibold text-white hover:bg-[#065f46] disabled:opacity-60"
            >
              {savingAnn ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
