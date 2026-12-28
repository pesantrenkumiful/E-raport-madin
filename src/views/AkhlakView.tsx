import React, { useMemo, useState } from 'react';
import { Lock } from 'lucide-react';
import { Account, Akhlak, AkhlakGrade, DatabaseSnapshot, Student } from '../lib/types';
import { getWaliClass, sanitizeId } from '../lib/helpers';
import { Modal } from '../components/Modal';

interface AkhlakViewProps {
  db: DatabaseSnapshot;
  currentUser: Account;
  onSaveAkhlak: (akhlak: Akhlak, studentName: string) => Promise<void>;
}

const FIELDS: { key: keyof Pick<Akhlak, 'guru' | 'ortu' | 'jamaah' | 'mengaji' | 'rapi' | 'sopan' | 'tanggung' | 'aktif'>; short: string; label: string }[] = [
  { key: 'guru', short: 'Guru', label: 'Akhlak kepada Guru' },
  { key: 'ortu', short: 'Ortu', label: 'Akhlak kepada Orang Tua' },
  { key: 'jamaah', short: 'Jamaah', label: 'Kedisiplinan Berjamaah' },
  { key: 'mengaji', short: 'Mengaji', label: 'Kedisiplinan Mengaji' },
  { key: 'rapi', short: 'Rapi', label: 'Kerapian & Kebersihan' },
  { key: 'sopan', short: 'Sopan', label: 'Kesopanan' },
  { key: 'tanggung', short: 'T. Jawab', label: 'Tanggung Jawab' },
  { key: 'aktif', short: 'Aktif', label: 'Keaktifan Kegiatan Pondok' },
];

function gradeTone(g: AkhlakGrade): string {
  if (g === 'A') return 'text-emerald-800';
  if (g === 'B') return 'text-sky-800';
  return 'text-amber-800';
}

export function AkhlakView({ db, currentUser, onSaveAkhlak }: AkhlakViewProps) {
  const isWali = currentUser.role === 'wali';
  const waliClass = useMemo(
    () => getWaliClass(currentUser, db.classes, db.teachers),
    [currentUser, db.classes, db.teachers]
  );
  const visibleStudents = useMemo(
    () =>
      isWali
        ? waliClass
          ? db.students.filter((s) => s.classId === waliClass.id)
          : []
        : db.students,
    [isWali, waliClass, db.students]
  );
  const sem = db.settings.semester;
  const locked = db.settings.raportLocked;
  const [editing, setEditing] = useState<Student | null>(null);
  const [saving, setSaving] = useState(false);

  const [values, setValues] = useState<Record<string, AkhlakGrade>>({
    guru: 'A',
    ortu: 'A',
    jamaah: 'B',
    mengaji: 'B',
    rapi: 'A',
    sopan: 'A',
    tanggung: 'B',
    aktif: 'B',
  });

  const classMap = useMemo(() => {
    const map = new Map<string, string>();
    db.classes.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [db.classes]);

  const akhlakMap = useMemo(() => {
    const map = new Map<string, Akhlak>();
    db.akhlak.forEach((a) => map.set(a.id, a));
    return map;
  }, [db.akhlak]);

  function openEditor(s: Student) {
    const key = sanitizeId(`${s.id}_${sem}`);
    const existing = akhlakMap.get(key);
    setValues({
      guru: existing?.guru ?? 'A',
      ortu: existing?.ortu ?? 'A',
      jamaah: existing?.jamaah ?? 'B',
      mengaji: existing?.mengaji ?? 'B',
      rapi: existing?.rapi ?? 'A',
      sopan: existing?.sopan ?? 'A',
      tanggung: existing?.tanggung ?? 'B',
      aktif: existing?.aktif ?? 'B',
    });
    setEditing(s);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const payload: Akhlak = {
        id: sanitizeId(`${editing.id}_${sem}`),
        studentId: editing.id,
        semester: sem,
        guru: values.guru,
        ortu: values.ortu,
        jamaah: values.jamaah,
        mengaji: values.mengaji,
        rapi: values.rapi,
        sopan: values.sopan,
        tanggung: values.tanggung,
        aktif: values.aktif,
      };
      await onSaveAkhlak(payload, editing.name);
      setEditing(null);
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
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-sm font-bold text-slate-900">
          Penilaian Akhlak & Kedisiplinan Santri · Semester {sem}
          {isWali && waliClass ? ` · Kelas ${waliClass.name}` : ''}
        </h3>
        {locked && (
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900">
            <Lock className="h-3.5 w-3.5" />
            Terkunci
          </div>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-y border-slate-200 bg-slate-50 font-semibold text-slate-600">
            <tr>
              <th className="px-3 py-3 text-sm">Santri</th>
              {FIELDS.map((f) => (
                <th key={f.key} className="px-2 py-3 text-center">
                  {f.short}
                </th>
              ))}
              <th className="px-3 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {visibleStudents.length === 0 ? (
              <tr>
                <td colSpan={FIELDS.length + 2} className="px-3 py-10 text-center text-sm text-slate-500">
                  Belum ada santri di kelas ini.
                </td>
              </tr>
            ) : (
              visibleStudents.map((s) => {
              const a = akhlakMap.get(sanitizeId(`${s.id}_${sem}`));
              return (
                <tr key={s.id} className="transition hover:bg-slate-50/70">
                  <td className="px-3 py-3">
                    <div className="text-sm font-semibold text-slate-900">{s.name}</div>
                    <div className="text-[11px] text-slate-500">{classMap.get(s.classId) || '-'}</div>
                  </td>
                  {FIELDS.map((f) => {
                    const grade: AkhlakGrade = a?.[f.key] ?? 'B';
                    return (
                      <td key={f.key} className={`px-2 py-3 text-center font-mono text-xs font-bold ${gradeTone(grade)}`}>
                        {grade}
                      </td>
                    );
                  })}
                  <td className="px-3 py-3 text-right">
                    <button
                      type="button"
                      disabled={locked}
                      onClick={() => openEditor(s)}
                      className="rounded-lg bg-[#064e3b] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#065f46] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                    >
                      Nilai
                    </button>
                  </td>
                </tr>
              );
            })
            )}
          </tbody>
        </table>
      </div>

      <Modal open={Boolean(editing)} title={`Penilaian Akhlak: ${editing?.name || ''}`} onClose={() => setEditing(null)}>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3.5 text-sm sm:grid-cols-2">
          {FIELDS.map((f) => (
            <div key={f.key}>
              <label className="mb-1 block text-xs font-semibold text-slate-700">{f.label}</label>
              <select
                value={values[f.key]}
                onChange={(e) => setValues((prev) => ({ ...prev, [f.key]: e.target.value as AkhlakGrade }))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 outline-none focus:border-[#064e3b]"
              >
                <option value="A">A - Sangat Baik</option>
                <option value="B">B - Baik</option>
                <option value="C">C - Cukup</option>
              </select>
            </div>
          ))}
          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 sm:col-span-2">
            <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">
              Batal
            </button>
            <button type="submit" disabled={saving} className="rounded-lg bg-[#064e3b] px-4 py-2 text-sm font-semibold text-white hover:bg-[#065f46] disabled:opacity-60">
              {saving ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
