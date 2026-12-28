import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Account, Attendance, DatabaseSnapshot, DisciplineRecord, RecordType, Student } from '../lib/types';
import {
  calcAttendancePercent,
  getWaliClass,
  makeId,
  sanitizeId,
  SEMESTER_EFFECTIVE_DAYS,
} from '../lib/helpers';
import { Modal } from '../components/Modal';

interface AttendanceViewProps {
  db: DatabaseSnapshot;
  currentUser: Account;
  onSaveAttendance: (att: Attendance, studentName: string) => Promise<void>;
  onSaveRecord: (record: DisciplineRecord) => Promise<void>;
  onDeleteRecord: (recordId: string) => void;
}

export function AttendanceView({
  db,
  currentUser,
  onSaveAttendance,
  onSaveRecord,
  onDeleteRecord,
}: AttendanceViewProps) {
  const canEdit = currentUser.role !== 'santri';
  const sem = db.settings.semester;

  const isWali = currentUser.role === 'wali';
  const waliClass = useMemo(
    () => getWaliClass(currentUser, db.classes, db.teachers),
    [currentUser, db.classes, db.teachers]
  );
  const waliClassId = waliClass?.id || null;

  const visibleStudents = useMemo(
    () =>
      currentUser.role === 'santri'
        ? db.students.filter((s) => s.id === currentUser.linkedId)
        : isWali
          ? waliClassId
            ? db.students.filter((s) => s.classId === waliClassId)
            : []
          : db.students,
    [db.students, currentUser, isWali, waliClassId]
  );

  const visibleStudentIds = useMemo(
    () => new Set(visibleStudents.map((s) => s.id)),
    [visibleStudents]
  );

  const visibleRecords = useMemo(
    () =>
      currentUser.role === 'santri'
        ? db.records.filter((r) => r.studentId === currentUser.linkedId)
        : isWali
          ? db.records.filter((r) => visibleStudentIds.has(r.studentId))
          : db.records,
    [db.records, currentUser, isWali, visibleStudentIds]
  );

  const attMap = useMemo(() => {
    const map = new Map<string, Attendance>();
    db.attendance.forEach((a) => map.set(a.id, a));
    return map;
  }, [db.attendance]);

  const studentMap = useMemo(() => {
    const map = new Map<string, Student>();
    db.students.forEach((s) => map.set(s.id, s));
    return map;
  }, [db.students]);

  const [editingAtt, setEditingAtt] = useState<Student | null>(null);
  const [sakit, setSakit] = useState(0);
  const [izin, setIzin] = useState(0);
  const [alpa, setAlpa] = useState(0);
  const [savingAtt, setSavingAtt] = useState(false);

  const [recordOpen, setRecordOpen] = useState(false);
  const [rcStudentId, setRcStudentId] = useState('');
  const [rcType, setRcType] = useState<RecordType>('Prestasi');
  const [rcPoints, setRcPoints] = useState(10);
  const [rcDesc, setRcDesc] = useState('');
  const [savingRec, setSavingRec] = useState(false);

  function openAttModal(s: Student) {
    const att = attMap.get(sanitizeId(`${s.id}_${sem}`));
    setSakit(att?.sakit ?? 0);
    setIzin(att?.izin ?? 0);
    setAlpa(att?.alpa ?? 0);
    setEditingAtt(s);
  }

  async function handleSaveAtt(e: React.FormEvent) {
    e.preventDefault();
    if (!editingAtt) return;
    setSavingAtt(true);
    try {
      await onSaveAttendance(
        {
          id: sanitizeId(`${editingAtt.id}_${sem}`),
          studentId: editingAtt.id,
          semester: sem,
          sakit: Math.max(0, Number(sakit) || 0),
          izin: Math.max(0, Number(izin) || 0),
          alpa: Math.max(0, Number(alpa) || 0),
        },
        editingAtt.name
      );
      setEditingAtt(null);
    } catch {
      // error toast handled by App
    } finally {
      setSavingAtt(false);
    }
  }

  function openRecordModal() {
    setRcStudentId(visibleStudents[0]?.id || '');
    setRcType('Prestasi');
    setRcPoints(10);
    setRcDesc('');
    setRecordOpen(true);
  }

  async function handleSaveRecord(e: React.FormEvent) {
    e.preventDefault();
    if (!rcStudentId || !rcDesc.trim()) return;
    setSavingRec(true);
    try {
      const absPts = Math.abs(Number(rcPoints) || 0);
      await onSaveRecord({
        id: makeId('r'),
        studentId: rcStudentId,
        type: rcType,
        desc: rcDesc.trim(),
        points: rcType === 'Prestasi' ? absPts : -absPts,
        date: new Date().toISOString().slice(0, 10),
      });
      setRecordOpen(false);
    } catch {
      // error toast handled by App
    } finally {
      setSavingRec(false);
    }
  }

  if (isWali && !waliClass) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
        Akun Wali Kelas Anda belum ditugaskan ke kelas mana pun. Hubungi Administrator pondok.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="mb-4 font-display text-sm font-bold text-slate-900">
          Rekap Kehadiran · Semester {sem}
          {isWali && waliClass ? ` · Kelas ${waliClass.name}` : ''}
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-y border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-3 py-3">Santri</th>
                <th className="px-3 py-3 text-center">Sakit</th>
                <th className="px-3 py-3 text-center">Izin</th>
                <th className="px-3 py-3 text-center">Alpa</th>
                <th className="px-3 py-3 text-center">Kehadiran (%)</th>
                <th className="px-3 py-3 text-center">Poin Kedisiplinan</th>
                {canEdit && <th className="px-3 py-3 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleStudents.map((s) => {
                const att = attMap.get(sanitizeId(`${s.id}_${sem}`));
                const attPct = calcAttendancePercent(att);
                const attTone =
                  attPct >= 90 ? 'text-emerald-700' : attPct >= 75 ? 'text-sky-700' : 'text-amber-700';
                const pts =
                  100 +
                  db.records
                    .filter((r) => r.studentId === s.id)
                    .reduce((sum, r) => sum + r.points, 0);
                return (
                  <tr key={s.id} className="transition hover:bg-slate-50/70">
                    <td className="px-3 py-3 font-semibold text-slate-900">{s.name}</td>
                    <td className="px-3 py-3 text-center font-mono text-xs tabular-nums">{att?.sakit ?? 0}</td>
                    <td className="px-3 py-3 text-center font-mono text-xs tabular-nums">{att?.izin ?? 0}</td>
                    <td className="px-3 py-3 text-center font-mono text-xs tabular-nums">{att?.alpa ?? 0}</td>
                    <td className={`px-3 py-3 text-center font-mono text-sm font-bold tabular-nums ${attTone}`}>
                      {attPct}%
                    </td>
                    <td className={`px-3 py-3 text-center font-mono text-sm font-bold tabular-nums ${pts >= 100 ? 'text-emerald-700' : 'text-amber-700'}`}>
                      {pts}
                    </td>
                    {canEdit && (
                      <td className="px-3 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openAttModal(s)}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-[#064e3b] hover:text-white"
                        >
                          Ubah
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Persentase kehadiran dihitung dari {SEMESTER_EFFECTIVE_DAYS} hari efektif per semester: (
          {SEMESTER_EFFECTIVE_DAYS} − (Sakit + Izin + Alpa)) ÷ {SEMESTER_EFFECTIVE_DAYS} × 100% dan otomatis digunakan sebagai bobot Kehadiran 25% pada Nilai Akhir.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h3 className="font-display text-sm font-bold text-slate-900">
            Catatan Prestasi & Pelanggaran
          </h3>
          {canEdit && (
            <button
              type="button"
              disabled={visibleStudents.length === 0}
              onClick={openRecordModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#064e3b] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#065f46] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Catatan
            </button>
          )}
        </div>

        {visibleRecords.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">Belum ada catatan prestasi atau pelanggaran.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {visibleRecords.map((r) => {
              const st = studentMap.get(r.studentId);
              const positive = r.type === 'Prestasi';
              return (
                <div key={r.id} className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
                  <div>
                    <div className="text-xs font-semibold text-slate-700">
                      <span className={positive ? 'text-emerald-800' : 'text-red-700'}>{r.type}</span>
                      {' · '}
                      <span>{st?.name || '-'}</span>
                      {' · '}
                      <span className="font-mono text-slate-400">{r.date}</span>
                    </div>
                    <p className="mt-0.5 text-sm text-slate-700">{r.desc}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className={`font-mono text-sm font-bold tabular-nums ${r.points >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
                      {r.points > 0 ? `+${r.points}` : r.points}
                    </span>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => onDeleteRecord(r.id)}
                        aria-label="Hapus catatan"
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Modal open={Boolean(editingAtt)} title={`Kehadiran: ${editingAtt?.name || ''}`} onClose={() => setEditingAtt(null)} maxWidthClass="max-w-sm">
        <form onSubmit={handleSaveAtt} className="space-y-4 text-sm">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Sakit</label>
              <input type="number" min={0} max={366} value={sakit} onChange={(e) => setSakit(Number(e.target.value))} className="w-full rounded-xl border border-slate-300 px-2 py-2 text-center font-mono tabular-nums outline-none focus:border-[#064e3b]" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Izin</label>
              <input type="number" min={0} max={366} value={izin} onChange={(e) => setIzin(Number(e.target.value))} className="w-full rounded-xl border border-slate-300 px-2 py-2 text-center font-mono tabular-nums outline-none focus:border-[#064e3b]" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Alpa</label>
              <input type="number" min={0} max={366} value={alpa} onChange={(e) => setAlpa(Number(e.target.value))} className="w-full rounded-xl border border-slate-300 px-2 py-2 text-center font-mono tabular-nums outline-none focus:border-[#064e3b]" />
            </div>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs">
            <span className="font-medium text-emerald-900">Persentase Kehadiran</span>
            <span className="font-mono text-sm font-bold text-emerald-900 tabular-nums">
              {calcAttendancePercent({ sakit, izin, alpa })}%
            </span>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditingAtt(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">
              Batal
            </button>
            <button type="submit" disabled={savingAtt} className="rounded-lg bg-[#064e3b] px-4 py-2 text-sm font-semibold text-white">
              {savingAtt ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={recordOpen} title="Tambah Prestasi / Pelanggaran" onClose={() => setRecordOpen(false)} maxWidthClass="max-w-md">
        <form onSubmit={handleSaveRecord} className="space-y-3.5 text-sm">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Santri</label>
            <select value={rcStudentId} onChange={(e) => setRcStudentId(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 outline-none focus:border-[#064e3b]">
              {visibleStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Jenis</label>
              <select value={rcType} onChange={(e) => setRcType(e.target.value as RecordType)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 outline-none focus:border-[#064e3b]">
                <option value="Prestasi">Prestasi (+Poin)</option>
                <option value="Pelanggaran">Pelanggaran (-Poin)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Jumlah Poin</label>
              <input type="number" required min={1} max={500} value={rcPoints} onChange={(e) => setRcPoints(Number(e.target.value))} className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono tabular-nums outline-none focus:border-[#064e3b]" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Keterangan</label>
            <input required maxLength={400} value={rcDesc} onChange={(e) => setRcDesc(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-[#064e3b]" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setRecordOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">
              Batal
            </button>
            <button type="submit" disabled={savingRec} className="rounded-lg bg-[#064e3b] px-4 py-2 text-sm font-semibold text-white">
              {savingRec ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
