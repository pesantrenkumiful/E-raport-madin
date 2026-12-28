import React, { useMemo, useState } from 'react';
import { BookOpen, Pencil, Plus, School, Search, Trash2, Upload, Users, X } from 'lucide-react';
import { Account, ClassRoom, DatabaseSnapshot, Subject, Teacher } from '../lib/types';
import { makeId } from '../lib/helpers';
import { getSubjectsForClass, REAL_SUBJECTS, REAL_TEACHERS } from '../lib/realSantriData';
import { Modal } from '../components/Modal';

interface ClassesViewProps {
  db: DatabaseSnapshot;
  currentUser: Account;
  onSaveClass: (cls: ClassRoom, isNew: boolean) => Promise<void>;
  onDeleteClass: (cls: ClassRoom) => void;
  onSaveTeacher: (teacher: Teacher, isNew: boolean) => Promise<void>;
  onDeleteTeacher: (teacher: Teacher) => void;
  onSaveSubject: (subject: Subject, isNew: boolean) => Promise<void>;
  onDeleteSubject: (subject: Subject) => void;
  onImportRealTeachers?: () => Promise<void>;
  onImportRealSubjects?: () => Promise<void>;
}

export function ClassesView({
  db,
  currentUser,
  onSaveClass,
  onDeleteClass,
  onSaveTeacher,
  onDeleteTeacher,
  onSaveSubject,
  onDeleteSubject,
  onImportRealTeachers,
  onImportRealSubjects,
}: ClassesViewProps) {
  const isAdmin = currentUser.role === 'admin';
  const [modalType, setModalType] = useState<'class' | 'teacher' | 'subject' | null>(null);
  const [editingClass, setEditingClass] = useState<ClassRoom | null>(null);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [saving, setSaving] = useState(false);
  const [importingTeachers, setImportingTeachers] = useState(false);
  const [importingSubjects, setImportingSubjects] = useState(false);
  const [teacherSearch, setTeacherSearch] = useState('');

  const [clName, setClName] = useState('');
  const [clLevel, setClLevel] = useState('');
  const [clWaliId, setClWaliId] = useState('');
  const [waliError, setWaliError] = useState('');

  const [tcNip, setTcNip] = useState('');
  const [tcName, setTcName] = useState('');
  const [tcSpec, setTcSpec] = useState('');

  const [sbCode, setSbCode] = useState('');
  const [sbName, setSbName] = useState('');
  const [sbKkm, setSbKkm] = useState(75);

  const teacherMap = useMemo(() => {
    const map = new Map<string, string>();
    db.teachers.forEach((t) => map.set(t.id, t.name));
    return map;
  }, [db.teachers]);

  const missingTeachersCount = useMemo(() => {
    const existingIds = new Set(db.teachers.map((t) => t.id));
    return REAL_TEACHERS.filter((t) => !existingIds.has(t.id)).length;
  }, [db.teachers]);

  const filteredTeachers = useMemo(() => {
    const q = teacherSearch.trim().toLowerCase();
    if (!q) return db.teachers;
    return db.teachers.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.nip.toLowerCase().includes(q) ||
        t.specialty.toLowerCase().includes(q)
    );
  }, [db.teachers, teacherSearch]);

  const missingSubjectsCount = useMemo(() => {
    const existingIds = new Set(db.subjects.map((m) => m.id));
    return REAL_SUBJECTS.filter((m) => !existingIds.has(m.id)).length;
  }, [db.subjects]);

  async function handleImportTeachersClick() {
    if (!isAdmin || !onImportRealTeachers || importingTeachers) return;
    setImportingTeachers(true);
    try {
      await onImportRealTeachers();
    } catch {
      // error toast handled by App
    } finally {
      setImportingTeachers(false);
    }
  }

  async function handleImportSubjectsClick() {
    if (!isAdmin || !onImportRealSubjects || importingSubjects) return;
    setImportingSubjects(true);
    try {
      await onImportRealSubjects();
    } catch {
      // error toast handled by App
    } finally {
      setImportingSubjects(false);
    }
  }

  function closeModal() {
    setModalType(null);
    setEditingClass(null);
    setEditingTeacher(null);
    setEditingSubject(null);
    setWaliError('');
  }

  function openClassModal(cls?: ClassRoom) {
    if (!isAdmin) return;
    setEditingClass(cls || null);
    setClName(cls ? cls.name : '');
    setClLevel(cls ? cls.level : '');
    setClWaliId(cls ? cls.waliId || '' : '');
    setWaliError('');
    setModalType('class');
  }

  function openTeacherModal(teacher?: Teacher) {
    if (!isAdmin) return;
    setEditingTeacher(teacher || null);
    setTcNip(teacher ? teacher.nip : '');
    setTcName(teacher ? teacher.name : '');
    setTcSpec(teacher ? teacher.specialty : '');
    setModalType('teacher');
  }

  function openSubjectModal(subject?: Subject) {
    if (!isAdmin) return;
    setEditingSubject(subject || null);
    setSbCode(subject ? subject.code : '');
    setSbName(subject ? subject.name : '');
    setSbKkm(subject ? subject.kkm : 75);
    setModalType('subject');
  }

  async function handleSaveClass(e: React.FormEvent) {
    e.preventDefault();
    if (!isAdmin) return;
    setWaliError('');
    if (clWaliId) {
      const conflict = db.classes.find(
        (c) => c.id !== editingClass?.id && c.waliId === clWaliId
      );
      if (conflict) {
        const tName = teacherMap.get(clWaliId) || 'Pengajar ini';
        setWaliError(`${tName} sudah menjadi Wali Kelas ${conflict.name}. Satu wali kelas hanya memegang 1 kelas.`);
        return;
      }
    }
    setSaving(true);
    try {
      await onSaveClass(
        {
          id: editingClass ? editingClass.id : makeId('c'),
          name: clName.trim(),
          level: clLevel.trim(),
          waliId: clWaliId,
        },
        !editingClass
      );
      closeModal();
    } catch {
      // error toast handled by App
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveTeacher(e: React.FormEvent) {
    e.preventDefault();
    if (!isAdmin) return;
    setSaving(true);
    try {
      await onSaveTeacher(
        {
          id: editingTeacher ? editingTeacher.id : makeId('t'),
          nip: tcNip.trim(),
          name: tcName.trim(),
          specialty: tcSpec.trim(),
        },
        !editingTeacher
      );
      closeModal();
    } catch {
      // error toast handled by App
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveSubject(e: React.FormEvent) {
    e.preventDefault();
    if (!isAdmin) return;
    setSaving(true);
    try {
      const parsedKkm = Number(sbKkm);
      const safeKkm = Number.isFinite(parsedKkm) ? Math.min(100, Math.max(0, parsedKkm)) : 75;
      await onSaveSubject(
        {
          id: editingSubject ? editingSubject.id : makeId('m'),
          code: sbCode.trim().toUpperCase(),
          name: sbName.trim(),
          kkm: safeKkm,
        },
        !editingSubject
      );
      closeModal();
    } catch {
      // error toast handled by App
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <School className="h-4 w-4 text-emerald-800" />
            <h3 className="font-display text-sm font-bold text-slate-900">Kelas & Wali Kelas</h3>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={() => openClassModal()}
              className="inline-flex items-center gap-1 rounded-lg bg-[#064e3b] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#065f46]"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah
            </button>
          )}
        </div>
        <div className="divide-y divide-slate-100">
          {db.classes.map((c) => {
            const clsSubjects = getSubjectsForClass(c, db.subjects);
            return (
            <div key={c.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900">{c.name}</div>
                <div className="text-xs text-slate-500">
                  {c.level} · Wali: {teacherMap.get(c.waliId) || '-'}
                </div>
                {clsSubjects.length > 0 && (
                  <div className="mt-0.5 text-[11px] text-emerald-800/90">
                    {clsSubjects.length} mapel: {clsSubjects.map((m) => m.name).join(', ')}
                  </div>
                )}
              </div>
              {isAdmin && (
                <div className="inline-flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openClassModal(c)}
                    aria-label={`Edit kelas ${c.name}`}
                    title="Edit kelas"
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-emerald-50 hover:text-[#064e3b]"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteClass(c)}
                    aria-label={`Hapus kelas ${c.name}`}
                    title="Hapus kelas"
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-amber-700" />
            <h3 className="font-display text-sm font-bold text-slate-900">
              Data Ustaz & Ustazah ({db.teachers.length})
            </h3>
          </div>
          {isAdmin && (
            <div className="flex flex-wrap items-center gap-2">
              {onImportRealTeachers && missingTeachersCount > 0 && (
                <button
                  type="button"
                  disabled={importingTeachers}
                  onClick={() => void handleImportTeachersClick()}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 transition hover:bg-emerald-100 disabled:opacity-60"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {importingTeachers
                    ? 'Memuat...'
                    : db.teachers.length <= 1
                      ? `Impor ${REAL_TEACHERS.length} Guru`
                      : `Lengkapi ${missingTeachersCount} Guru`}
                </button>
              )}
              <button
                type="button"
                onClick={() => openTeacherModal()}
                className="inline-flex items-center gap-1 rounded-lg bg-[#064e3b] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#065f46]"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah
              </button>
            </div>
          )}
        </div>

        {db.teachers.length > 8 && (
          <div className="relative mb-3">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={teacherSearch}
              onChange={(e) => setTeacherSearch(e.target.value)}
              placeholder="Cari nama, kode, atau mapel guru..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pr-8 pl-8 text-xs text-slate-800 outline-none focus:border-[#064e3b] focus:bg-white"
            />
            {teacherSearch && (
              <button
                type="button"
                onClick={() => setTeacherSearch('')}
                aria-label="Hapus pencarian guru"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}

        <div className="max-h-[480px] divide-y divide-slate-100 overflow-y-auto pr-1">
          {filteredTeachers.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">
              {db.teachers.length === 0
                ? 'Belum ada data guru. Klik "Impor 36 Guru" untuk memuat daftar resmi.'
                : 'Tidak ada guru yang cocok dengan pencarian.'}
            </p>
          ) : (
            filteredTeachers.map((t) => (
              <div key={t.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-slate-900">{t.name}</div>
                  <div className="text-xs text-slate-500">
                    <span className="font-mono tabular-nums">{t.nip}</span> · {t.specialty}
                  </div>
                </div>
                {isAdmin && (
                  <div className="inline-flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openTeacherModal(t)}
                      aria-label={`Edit pengajar ${t.name}`}
                      title="Edit pengajar"
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-emerald-50 hover:text-[#064e3b]"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTeacher(t)}
                      aria-label={`Hapus pengajar ${t.name}`}
                      title="Hapus pengajar"
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-2">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-sky-700" />
            <h3 className="font-display text-sm font-bold text-slate-900">
              Daftar Mata Pelajaran Pesantren ({db.subjects.length})
            </h3>
          </div>
          {isAdmin && (
            <div className="flex flex-wrap items-center gap-2">
              {onImportRealSubjects && missingSubjectsCount > 0 && (
                <button
                  type="button"
                  disabled={importingSubjects}
                  onClick={() => void handleImportSubjectsClick()}
                  className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-900 transition hover:bg-sky-100 disabled:opacity-60"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {importingSubjects
                    ? 'Memuat...'
                    : db.subjects.length <= 1
                      ? `Impor ${REAL_SUBJECTS.length} Mapel`
                      : `Lengkapi ${missingSubjectsCount} Mapel`}
                </button>
              )}
              <button
                type="button"
                onClick={() => openSubjectModal()}
                className="inline-flex items-center gap-1 rounded-lg bg-[#064e3b] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#065f46]"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Mapel
              </button>
            </div>
          )}
        </div>

        {db.subjects.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400">
            Belum ada mata pelajaran. Klik &quot;Impor {REAL_SUBJECTS.length} Mapel&quot; untuk memuat daftar resmi.
          </p>
        ) : (
        <div className="grid grid-cols-1 gap-x-6 divide-y divide-slate-100 sm:grid-cols-2 lg:grid-cols-3">
          {db.subjects.map((m) => (
            <div key={m.id} className="flex items-center justify-between gap-3 py-3">
              <div>
                <div className="text-sm font-semibold text-slate-900">{m.name}</div>
                <div className="mt-0.5 text-xs text-slate-500">
                  <span className="font-mono font-medium text-emerald-800">{m.code}</span> · KKM{' '}
                  <span className="font-mono tabular-nums">{m.kkm}</span>
                </div>
              </div>
              {isAdmin && (
                <div className="inline-flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openSubjectModal(m)}
                    aria-label={`Edit mapel ${m.name}`}
                    title="Edit mapel"
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-emerald-50 hover:text-[#064e3b]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSubject(m)}
                    aria-label={`Hapus mapel ${m.name}`}
                    title="Hapus mapel"
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
        )}
      </div>

      <Modal open={isAdmin && modalType === 'class'} title={editingClass ? 'Edit Kelas' : 'Tambah Kelas'} onClose={closeModal} maxWidthClass="max-w-md">
        <form onSubmit={handleSaveClass} className="space-y-3.5 text-sm">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Nama Kelas</label>
            <input required maxLength={80} placeholder="VII-B" value={clName} onChange={(e) => setClName(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-[#064e3b]" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Tingkatan</label>
            <input required maxLength={60} placeholder="Ula / Wustho / Ulya" value={clLevel} onChange={(e) => setClLevel(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-[#064e3b]" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Wali Kelas (1 guru = 1 kelas)</label>
            <select
              value={clWaliId}
              onChange={(e) => {
                setClWaliId(e.target.value);
                setWaliError('');
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 outline-none focus:border-[#064e3b]"
            >
              <option value="">— Belum dipilih —</option>
              {db.teachers.map((t) => {
                const otherCls = db.classes.find(
                  (c) => c.id !== editingClass?.id && c.waliId === t.id
                );
                return (
                  <option key={t.id} value={t.id} disabled={Boolean(otherCls)}>
                    {t.name}{otherCls ? ` (sudah wali ${otherCls.name})` : ''}
                  </option>
                );
              })}
            </select>
            {waliError && (
              <p className="mt-1.5 text-xs font-medium text-red-600">{waliError}</p>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={closeModal} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">
              Batal
            </button>
            <button type="submit" disabled={saving} className="rounded-lg bg-[#064e3b] px-4 py-2 text-sm font-semibold text-white">
              {saving ? 'Menyimpan...' : editingClass ? 'Simpan Perubahan' : 'Simpan'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={isAdmin && modalType === 'teacher'} title={editingTeacher ? 'Edit Ustaz / Ustazah' : 'Tambah Ustaz / Ustazah'} onClose={closeModal} maxWidthClass="max-w-md">
        <form onSubmit={handleSaveTeacher} className="space-y-3.5 text-sm">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">NIP / Kode</label>
            <input required maxLength={40} value={tcNip} onChange={(e) => setTcNip(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-[#064e3b]" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Nama Lengkap</label>
            <input required maxLength={120} value={tcName} onChange={(e) => setTcName(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-[#064e3b]" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Bidang / Mapel</label>
            <input required maxLength={150} value={tcSpec} onChange={(e) => setTcSpec(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-[#064e3b]" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={closeModal} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">
              Batal
            </button>
            <button type="submit" disabled={saving} className="rounded-lg bg-[#064e3b] px-4 py-2 text-sm font-semibold text-white">
              {saving ? 'Menyimpan...' : editingTeacher ? 'Simpan Perubahan' : 'Simpan'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={isAdmin && modalType === 'subject'} title={editingSubject ? 'Edit Mata Pelajaran' : 'Tambah Mata Pelajaran'} onClose={closeModal} maxWidthClass="max-w-md">
        <form onSubmit={handleSaveSubject} className="space-y-3.5 text-sm">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Kode Mapel</label>
            <input required maxLength={16} placeholder="TFS" value={sbCode} onChange={(e) => setSbCode(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 uppercase outline-none focus:border-[#064e3b]" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Nama Mata Pelajaran</label>
            <input required maxLength={100} placeholder="Tafsir Jalalain" value={sbName} onChange={(e) => setSbName(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-[#064e3b]" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">KKM (0–100)</label>
            <input required type="number" min={0} max={100} value={sbKkm} onChange={(e) => setSbKkm(Number(e.target.value))} className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-[#064e3b]" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={closeModal} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">
              Batal
            </button>
            <button type="submit" disabled={saving} className="rounded-lg bg-[#064e3b] px-4 py-2 text-sm font-semibold text-white">
              {saving ? 'Menyimpan...' : editingSubject ? 'Simpan Perubahan' : 'Simpan'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
