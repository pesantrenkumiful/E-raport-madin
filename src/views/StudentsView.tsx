import React, { useMemo, useState } from 'react';
import { FileSpreadsheet, Pencil, Plus, Search, Trash2, Upload } from 'lucide-react';
import * as XLSX from 'xlsx';
import { Account, DatabaseSnapshot, Gender, Student, StudentStatus } from '../lib/types';
import { compressImageFile, getInitials, makeId } from '../lib/helpers';
import { Modal } from '../components/Modal';

interface StudentsViewProps {
  db: DatabaseSnapshot;
  currentUser: Account;
  onSaveStudent: (student: Student, isNew: boolean) => Promise<void>;
  onDeleteStudent: (student: Student) => void;
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function StudentsView({
  db,
  currentUser,
  onSaveStudent,
  onDeleteStudent,
  onToast,
}: StudentsViewProps) {
  const canEdit = currentUser.role === 'admin';
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [saving, setSaving] = useState(false);

  const [nis, setNis] = useState('');
  const [name, setName] = useState('');
  const [birthPlace, setBirthPlace] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [gender, setGender] = useState<Gender>('L');
  const [classId, setClassId] = useState('');
  const [parentName, setParentName] = useState('');
  const [status, setStatus] = useState<StudentStatus>('Aktif');
  const [address, setAddress] = useState('');
  const [photo, setPhoto] = useState('');

  const classMap = useMemo(() => {
    const map = new Map<string, string>();
    db.classes.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [db.classes]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.students.filter((s) => {
      const matchClass = !classFilter || s.classId === classFilter;
      const matchSearch = !q || s.name.toLowerCase().includes(q) || s.nis.toLowerCase().includes(q);
      return matchClass && matchSearch;
    });
  }, [db.students, search, classFilter]);

  function openForm(student?: Student) {
    if (student) {
      setEditing(student);
      setNis(student.nis);
      setName(student.name);
      setBirthPlace(student.birthPlace);
      setBirthDate(student.birthDate);
      setGender(student.gender);
      setClassId(student.classId);
      setParentName(student.parentName);
      setStatus(student.status);
      setAddress(student.address);
      setPhoto(student.photo || '');
    } else {
      setEditing(null);
      setNis('');
      setName('');
      setBirthPlace('');
      setBirthDate('');
      setGender('L');
      setClassId(db.classes[0]?.id || '');
      setParentName('');
      setStatus('Aktif');
      setAddress('');
      setPhoto('');
    }
    setModalOpen(true);
  }

  async function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 200, 0.72);
      setPhoto(compressed);
      onToast('Foto santri siap disimpan.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal memproses gambar.', 'error');
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const resolvedClassId = db.classes.some((c) => c.id === classId)
        ? classId
        : db.classes[0]?.id || '';
      const payload: Student = {
        id: editing?.id || makeId('s'),
        nis: nis.trim(),
        name: name.trim(),
        birthPlace: birthPlace.trim(),
        birthDate,
        gender,
        classId: resolvedClassId,
        parentName: parentName.trim(),
        status,
        address: address.trim(),
        photo,
      };
      await onSaveStudent(payload, !editing);
      setModalOpen(false);
    } catch {
      // error toast handled by App
    } finally {
      setSaving(false);
    }
  }

  function handleExportExcel() {
    const rows = db.students.map((s) => ({
      NIS: s.nis,
      Nama: s.name,
      'Tempat Lahir': s.birthPlace,
      'Tanggal Lahir': s.birthDate,
      JK: s.gender,
      Kelas: classMap.get(s.classId) || '-',
      'Orang Tua/Wali': s.parentName,
      Alamat: s.address,
      Status: s.status,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Data Santri');
    XLSX.writeFile(wb, 'Data_Santri_PPMU_Kalisat.xlsx');
    onToast('Berhasil mengekspor file Excel (.xlsx)');
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-1 flex-wrap gap-2">
          <div className="relative min-w-[210px] flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau NIS santri..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-[#064e3b]"
            />
          </div>
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#064e3b]"
          >
            <option value="">Semua Kelas</option>
            {db.classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
            Ekspor Excel
          </button>
          {canEdit && (
            <button
              type="button"
              onClick={() => openForm()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#064e3b] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#065f46]"
            >
              <Plus className="h-4 w-4" />
              Tambah Santri
            </button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-y border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
            <tr>
              <th className="px-3 py-3">Santri</th>
              <th className="px-3 py-3">NIS</th>
              <th className="px-3 py-3">Kelas</th>
              <th className="px-3 py-3">L/P</th>
              <th className="px-3 py-3">Orang Tua / Wali</th>
              <th className="px-3 py-3">Status</th>
              {canEdit && <th className="px-3 py-3 text-right">Aksi</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={canEdit ? 7 : 6} className="px-3 py-10 text-center text-sm text-slate-500">
                  Tidak ada data santri yang cocok.
                </td>
              </tr>
            ) : (
              filtered.map((s) => (
                <tr key={s.id} className="transition hover:bg-slate-50/70">
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-3">
                      {s.photo ? (
                        <img
                          src={s.photo}
                          alt={s.name}
                          className="h-9 w-9 shrink-0 rounded-full border border-slate-200 object-cover"
                        />
                      ) : (
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-xs font-bold text-emerald-800">
                          {getInitials(s.name)}
                        </div>
                      )}
                      <div>
                        <div className="font-semibold text-slate-900">{s.name}</div>
                        <div className="text-xs text-slate-500">
                          {s.birthPlace}, {s.birthDate}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 font-mono text-xs text-slate-700 tabular-nums">{s.nis}</td>
                  <td className="px-3 py-3 text-xs font-medium text-slate-700">{classMap.get(s.classId) || '-'}</td>
                  <td className="px-3 py-3 text-xs text-slate-600">{s.gender}</td>
                  <td className="px-3 py-3 text-xs text-slate-600">{s.parentName}</td>
                  <td className="px-3 py-3 text-xs font-medium">
                    <span className={s.status === 'Aktif' ? 'text-emerald-700' : 'text-slate-500'}>
                      {s.status}
                    </span>
                  </td>
                  {canEdit && (
                    <td className="whitespace-nowrap px-3 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openForm(s)}
                        aria-label={`Edit ${s.name}`}
                        className="rounded-lg p-1.5 text-sky-700 transition hover:bg-sky-50"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteStudent(s)}
                        aria-label={`Hapus ${s.name}`}
                        className="ml-1 rounded-lg p-1.5 text-red-600 transition hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal
        open={modalOpen}
        title={editing ? 'Edit Data Santri' : 'Tambah Santri Baru'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3.5 text-sm sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">NIS</label>
            <input required maxLength={32} value={nis} onChange={(e) => setNis(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-[#064e3b]" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Nama Lengkap</label>
            <input required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-[#064e3b]" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Tempat Lahir</label>
            <input required maxLength={80} value={birthPlace} onChange={(e) => setBirthPlace(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-[#064e3b]" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Tanggal Lahir</label>
            <input required type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-[#064e3b]" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Jenis Kelamin</label>
            <select value={gender} onChange={(e) => setGender(e.target.value as Gender)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 outline-none focus:border-[#064e3b]">
              <option value="L">Laki-laki</option>
              <option value="P">Perempuan</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Kelas</label>
            <select value={db.classes.some((c) => c.id === classId) ? classId : db.classes[0]?.id || ''} onChange={(e) => setClassId(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 outline-none focus:border-[#064e3b]">
              {db.classes.length === 0 ? (
                <option value="">Belum ada kelas</option>
              ) : (
                db.classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))
              )}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Nama Orang Tua / Wali</label>
            <input required maxLength={120} value={parentName} onChange={(e) => setParentName(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-[#064e3b]" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value as StudentStatus)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 outline-none focus:border-[#064e3b]">
              <option value="Aktif">Aktif</option>
              <option value="Lulus">Lulus</option>
              <option value="Pindah">Pindah</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-700">Alamat</label>
            <input required maxLength={300} value={address} onChange={(e) => setAddress(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-[#064e3b]" />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-700">Foto Santri (Opsional, dikompres otomatis)</label>
            <div className="flex items-center gap-3">
              {photo && <img src={photo} alt="Preview" className="h-12 w-12 rounded-full border border-slate-200 object-cover" />}
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100">
                <Upload className="h-3.5 w-3.5" />
                Pilih Gambar
                <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
              </label>
              {photo && (
                <button type="button" onClick={() => setPhoto('')} className="text-xs font-medium text-red-600 hover:underline">
                  Hapus foto
                </button>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 sm:col-span-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              Batal
            </button>
            <button type="submit" disabled={saving} className="rounded-lg bg-[#064e3b] px-4 py-2 text-sm font-semibold text-white hover:bg-[#065f46] disabled:opacity-60">
              {saving ? 'Menyimpan...' : 'Simpan Data'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
