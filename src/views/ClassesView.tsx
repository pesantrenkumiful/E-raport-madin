import React, { useMemo, useState } from 'react';
import { BookOpen, Plus, School, Trash2, Users } from 'lucide-react';
import { Account, ClassRoom, DatabaseSnapshot, Subject, Teacher } from '../lib/types';
import { makeId } from '../lib/helpers';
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
}: ClassesViewProps) {
  const isAdmin = currentUser.role === 'admin';
  const [modalType, setModalType] = useState<'class' | 'teacher' | 'subject' | null>(null);
  const [saving, setSaving] = useState(false);

  const [clName, setClName] = useState('');
  const [clLevel, setClLevel] = useState('');
  const [clWaliId, setClWaliId] = useState('');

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

  function openClassModal() {
    setClName('');
    setClLevel('');
    setClWaliId(db.teachers[0]?.id || '');
    setModalType('class');
  }

  function openTeacherModal() {
    setTcNip('');
    setTcName('');
    setTcSpec('');
    setModalType('teacher');
  }

  function openSubjectModal() {
    setSbCode('');
    setSbName('');
    setSbKkm(75);
    setModalType('subject');
  }

  async function handleSaveClass(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveClass({ id: makeId('c'), name: clName.trim(), level: clLevel.trim(), waliId: clWaliId }, true);
      setModalType(null);
    } catch {
      // error toast handled by App
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveTeacher(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveTeacher({ id: makeId('t'), nip: tcNip.trim(), name: tcName.trim(), specialty: tcSpec.trim() }, true);
      setModalType(null);
    } catch {
      // error toast handled by App
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveSubject(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveSubject(
        { id: makeId('m'), code: sbCode.trim().toUpperCase(), name: sbName.trim(), kkm: Number(sbKkm) || 75 },
        true
      );
      setModalType(null);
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
              onClick={openClassModal}
              className="inline-flex items-center gap-1 rounded-lg bg-[#064e3b] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#065f46]"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah
            </button>
          )}
        </div>
        <div className="divide-y divide-slate-100">
          {db.classes.map((c) => (
            <div key={c.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <div>
                <div className="text-sm font-semibold text-slate-900">{c.name}</div>
                <div className="text-xs text-slate-500">
                  {c.level} · Wali: {teacherMap.get(c.waliId) || '-'}
                </div>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onDeleteClass(c)}
                  aria-label={`Hapus kelas ${c.name}`}
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-amber-700" />
            <h3 className="font-display text-sm font-bold text-slate-900">Data Ustaz & Ustazah</h3>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={openTeacherModal}
              className="inline-flex items-center gap-1 rounded-lg bg-[#064e3b] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#065f46]"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah
            </button>
          )}
        </div>
        <div className="divide-y divide-slate-100">
          {db.teachers.map((t) => (
            <div key={t.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <div>
                <div className="text-sm font-semibold text-slate-900">{t.name}</div>
                <div className="text-xs text-slate-500">
                  <span className="font-mono tabular-nums">{t.nip}</span> · {t.specialty}
                </div>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onDeleteTeacher(t)}
                  aria-label={`Hapus pengajar ${t.name}`}
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-2">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-sky-700" />
            <h3 className="font-display text-sm font-bold text-slate-900">Daftar Mata Pelajaran Pesantren</h3>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={openSubjectModal}
              className="inline-flex items-center gap-1 rounded-lg bg-[#064e3b] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#065f46]"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Mapel
            </button>
          )}
        </div>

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
                <button
                  type="button"
                  onClick={() => onDeleteSubject(m)}
                  aria-label={`Hapus mapel ${m.name}`}
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <Modal open={modalType === 'class'} title="Tambah Kelas" onClose={() => setModalType(null)} maxWidthClass="max-w-md">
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
            <label className="mb-1 block text-xs font-semibold text-slate-700">Wali Kelas</label>
            <select value={clWaliId} onChange={(e) => setClWaliId(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 outline-none focus:border-[#064e3b]">
              {db.teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalType(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">
              Batal
            </button>
            <button type="submit" disabled={saving} className="rounded-lg bg-[#064e3b] px-4 py-2 text-sm font-semibold text-white">
              {saving ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={modalType === 'teacher'} title="Tambah Ustaz / Ustazah" onClose={() => setModalType(null)} maxWidthClass="max-w-md">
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
            <button type="button" onClick={() => setModalType(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">
              Batal
            </button>
            <button type="submit" disabled={saving} className="rounded-lg bg-[#064e3b] px-4 py-2 text-sm font-semibold text-white">
              {saving ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={modalType === 'subject'} title="Tambah Mata Pelajaran" onClose={() => setModalType(null)} maxWidthClass="max-w-md">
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
            <button type="button" onClick={() => setModalType(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">
              Batal
            </button>
            <button type="submit" disabled={saving} className="rounded-lg bg-[#064e3b] px-4 py-2 text-sm font-semibold text-white">
              {saving ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
