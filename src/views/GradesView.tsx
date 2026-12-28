import React, { useMemo, useState } from 'react';
import { Lock, Pencil } from 'lucide-react';
import { Account, Attendance, DatabaseSnapshot, Grade, Student, Subject } from '../lib/types';
import {
  autoDesc,
  calcAttendancePercent,
  calcFinalScore,
  getPredicate,
  getWaliClass,
  sanitizeId,
  SEMESTER_EFFECTIVE_DAYS,
} from '../lib/helpers';
import { getSubjectsForClass } from '../lib/realSantriData';
import { Modal } from '../components/Modal';

interface GradesViewProps {
  db: DatabaseSnapshot;
  currentUser: Account;
  onSaveGrade: (grade: Grade, studentName: string, subjectName: string, finalScore: number) => Promise<void>;
}

export function GradesView({ db, currentUser, onSaveGrade }: GradesViewProps) {
  const isWali = currentUser.role === 'wali';
  const waliClass = useMemo(
    () => getWaliClass(currentUser, db.classes, db.teachers),
    [currentUser, db.classes, db.teachers]
  );
  const availableClasses = useMemo(
    () => (isWali ? (waliClass ? [waliClass] : []) : db.classes),
    [isWali, waliClass, db.classes]
  );
  const [selectedClass, setSelectedClass] = useState(availableClasses[0]?.id || '');
  const [selectedSubject, setSelectedSubject] = useState(db.subjects[0]?.id || '');
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [saving, setSaving] = useState(false);

  const [uts, setUts] = useState(80);
  const [uas, setUas] = useState(80);
  const [desc, setDesc] = useState('');

  const sem = db.settings.semester;
  const locked = db.settings.raportLocked;
  const activeClassId = availableClasses.some((c) => c.id === selectedClass)
    ? selectedClass
    : availableClasses[0]?.id || '';
  const activeClass = useMemo(
    () => availableClasses.find((c) => c.id === activeClassId),
    [availableClasses, activeClassId]
  );
  const classSubjects = useMemo(
    () => getSubjectsForClass(activeClass, db.subjects),
    [activeClass, db.subjects]
  );
  const activeSubjectId = classSubjects.some((m) => m.id === selectedSubject)
    ? selectedSubject
    : classSubjects[0]?.id || '';

  const activeSubject: Subject | undefined = useMemo(
    () => classSubjects.find((m) => m.id === activeSubjectId),
    [classSubjects, activeSubjectId]
  );

  const students = useMemo(
    () => db.students.filter((s) => s.classId === activeClassId),
    [db.students, activeClassId]
  );

  const gradeMap = useMemo(() => {
    const map = new Map<string, Grade>();
    db.grades.forEach((g) => map.set(g.id, g));
    return map;
  }, [db.grades]);

  const attMap = useMemo(() => {
    const map = new Map<string, Attendance>();
    db.attendance.forEach((a) => map.set(a.id, a));
    return map;
  }, [db.attendance]);

  function getStudentAtt(studentId: string) {
    return attMap.get(sanitizeId(`${studentId}_${sem}`));
  }

  function openGradeEditor(student: Student) {
    const key = sanitizeId(`${student.id}_${activeSubjectId}_${sem}`);
    const existing = gradeMap.get(key);
    setUts(existing?.uts ?? 80);
    setUas(existing?.uas ?? 80);
    setDesc(existing?.desc ?? '');
    setEditingStudent(student);
  }

  const editingAtt = editingStudent ? getStudentAtt(editingStudent.id) : undefined;
  const editingAttPct = calcAttendancePercent(editingAtt);
  const liveScore = calcFinalScore({ uts, uas }, editingAttPct);
  const livePred = getPredicate(liveScore);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingStudent || !activeSubject) return;
    setSaving(true);
    try {
      const id = sanitizeId(`${editingStudent.id}_${activeSubject.id}_${sem}`);
      const attPct = calcAttendancePercent(getStudentAtt(editingStudent.id));
      const finalScore = calcFinalScore({ uts, uas }, attPct);
      const grade: Grade = {
        id,
        studentId: editingStudent.id,
        subjectId: activeSubject.id,
        semester: sem,
        tugas: 0,
        harian: attPct,
        uts: Number(uts) || 0,
        uas: Number(uas) || 0,
        praktik: 0,
        desc: desc.trim() || autoDesc(activeSubject.name, finalScore),
      };
      await onSaveGrade(grade, editingStudent.name, activeSubject.name, finalScore);
      setEditingStudent(null);
    } catch {
      // error toast handled by App
    } finally {
      setSaving(false);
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
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex flex-wrap gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Kelas</label>
            {isWali && waliClass ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-sm font-semibold text-emerald-900">
                {waliClass.name}
              </div>
            ) : (
              <select
                value={activeClassId}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#064e3b]"
              >
                {availableClasses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Mata Pelajaran ({classSubjects.length})
            </label>
            <select
              value={activeSubjectId}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#064e3b]"
            >
              {classSubjects.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} (KKM {m.kkm})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Semester Aktif</label>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-semibold text-emerald-900">
              {sem}
            </div>
          </div>
        </div>

        {locked && (
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
            <Lock className="h-3.5 w-3.5" />
            Rapor dikunci Kepala Pondok
          </div>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-y border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
            <tr>
              <th className="px-3 py-3">Santri</th>
              <th className="px-2 py-3 text-center">Kehadiran</th>
              <th className="px-2 py-3 text-center">UTS</th>
              <th className="px-2 py-3 text-center">UAS</th>
              <th className="px-2 py-3 text-center">Akhir</th>
              <th className="px-2 py-3 text-center">Predikat</th>
              <th className="px-3 py-3">Deskripsi</th>
              <th className="px-3 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {students.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-3 py-10 text-center text-sm text-slate-500">
                  Belum ada santri di kelas ini.
                </td>
              </tr>
            ) : (
              students.map((s) => {
                const key = sanitizeId(`${s.id}_${activeSubjectId}_${sem}`);
                const g = gradeMap.get(key);
                const att = getStudentAtt(s.id);
                const attPct = calcAttendancePercent(att);
                const akhir = g ? calcFinalScore(g, attPct) : 0;
                const pr = g ? getPredicate(akhir) : null;
                return (
                  <tr key={s.id} className="transition hover:bg-slate-50/70">
                    <td className="px-3 py-3">
                      <div className="font-semibold text-slate-900">{s.name}</div>
                      <div className="font-mono text-[11px] text-slate-400">{s.nis}</div>
                    </td>
                    <td className="px-2 py-3 text-center">
                      <div className="font-mono text-xs font-semibold text-emerald-800 tabular-nums">{attPct}%</div>
                      <div className="font-mono text-[10px] text-slate-400 tabular-nums">
                        S:{att?.sakit ?? 0} I:{att?.izin ?? 0} A:{att?.alpa ?? 0}
                      </div>
                    </td>
                    <td className="px-2 py-3 text-center font-mono text-xs tabular-nums">{g?.uts ?? '-'}</td>
                    <td className="px-2 py-3 text-center font-mono text-xs tabular-nums">{g?.uas ?? '-'}</td>
                    <td className="px-2 py-3 text-center font-mono text-sm font-bold text-emerald-900 tabular-nums">
                      {g ? akhir : '-'}
                    </td>
                    <td className="px-2 py-3 text-center text-xs font-bold">
                      {pr ? <span className={pr.textClass}>{pr.p}</span> : '-'}
                    </td>
                    <td className="max-w-xs truncate px-3 py-3 text-xs text-slate-600">{g?.desc || '-'}</td>
                    <td className="px-3 py-3 text-right">
                      <button
                        type="button"
                        disabled={locked || !activeSubject}
                        onClick={() => openGradeEditor(s)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#064e3b] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#065f46] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Input
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <p className="mt-4 text-xs text-slate-500">
        Bobot Nilai Akhir: Kehadiran 25% (otomatis dari Sakit/Izin/Alpa pada {SEMESTER_EFFECTIVE_DAYS} hari efektif/semester) · UTS 25% · UAS 50%.
      </p>

      <Modal
        open={Boolean(editingStudent)}
        title={`Input Nilai: ${editingStudent?.name || ''} — ${activeSubject?.name || ''}`}
        onClose={() => setEditingStudent(null)}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Kehadiran (25%)</label>
              <div className="flex flex-col items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 px-2 py-1.5 text-center">
                <span className="font-mono text-sm font-bold text-emerald-900 tabular-nums">{editingAttPct}%</span>
                <span className="font-mono text-[10px] text-emerald-800/80 tabular-nums">
                  S:{editingAtt?.sakit ?? 0} I:{editingAtt?.izin ?? 0} A:{editingAtt?.alpa ?? 0}
                </span>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">UTS (25%)</label>
              <input type="number" min={0} max={100} required value={uts} onChange={(e) => setUts(Number(e.target.value))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-center font-mono tabular-nums outline-none focus:border-[#064e3b]" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">UAS (50%)</label>
              <input type="number" min={0} max={100} required value={uas} onChange={(e) => setUas(Number(e.target.value))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-center font-mono tabular-nums outline-none focus:border-[#064e3b]" />
            </div>
          </div>
          <p className="text-[11px] text-slate-500">
            Nilai Kehadiran dihitung otomatis dari rekap Sakit, Izin, dan Alpa (basis {SEMESTER_EFFECTIVE_DAYS} hari efektif) di menu Kehadiran &amp; Disiplin.
          </p>

          <div className={`flex items-center justify-between rounded-xl border px-4 py-2.5 text-xs ${livePred.bgClass}`}>
            <span className="font-medium text-slate-700">Nilai Akhir Otomatis</span>
            <span className={`font-mono text-sm font-bold tabular-nums ${livePred.textClass}`}>
              {liveScore} · {livePred.p} ({livePred.label})
            </span>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Deskripsi Capaian (kosongkan untuk diisi otomatis)
            </label>
            <textarea
              rows={3}
              maxLength={500}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder={activeSubject ? autoDesc(activeSubject.name, liveScore) : ''}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#064e3b]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEditingStudent(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">
              Batal
            </button>
            <button type="submit" disabled={saving} className="rounded-lg bg-[#064e3b] px-4 py-2 text-sm font-semibold text-white hover:bg-[#065f46] disabled:opacity-60">
              {saving ? 'Menyimpan...' : 'Simpan Nilai'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
