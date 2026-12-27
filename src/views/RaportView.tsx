import React, { useMemo, useState } from 'react';
import { Pencil, Printer, Search, X } from 'lucide-react';
import { Account, DatabaseSnapshot, WaliNote } from '../lib/types';
import { calcFinalScore, getPredicate, sanitizeId } from '../lib/helpers';
import { Modal } from '../components/Modal';

interface RaportViewProps {
  db: DatabaseSnapshot;
  currentUser: Account;
  onSaveWaliNote: (wn: WaliNote, studentName: string) => Promise<void>;
}

export function RaportView({ db, currentUser, onSaveWaliNote }: RaportViewProps) {
  const [selectedId, setSelectedId] = useState(
    currentUser.role === 'santri' ? currentUser.linkedId : db.students[0]?.id || ''
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [decisionText, setDecisionText] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const classMap = useMemo(() => {
    const map = new Map<string, string>();
    db.classes.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [db.classes]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return db.students;
    return db.students.filter(
      (s) => s.name.toLowerCase().includes(q) || s.nis.toLowerCase().includes(q)
    );
  }, [db.students, searchQuery]);

  const isSantri = currentUser.role === 'santri';
  const studentId = isSantri
    ? currentUser.linkedId
    : db.students.some((s) => s.id === selectedId)
      ? selectedId
      : db.students[0]?.id || '';
  const student = isSantri
    ? db.students.find((s) => s.id === studentId)
    : db.students.find((s) => s.id === studentId) || db.students[0];
  const cls = db.classes.find((c) => c.id === student?.classId);
  const waliName = db.teachers.find((t) => t.id === cls?.waliId)?.name || '-';
  const sem = db.settings.semester;
  const canNote = currentUser.role === 'admin' || currentUser.role === 'wali' || currentUser.role === 'kepala';

  const gradeMap = useMemo(() => {
    const map = new Map<string, (typeof db.grades)[number]>();
    db.grades.forEach((g) => map.set(g.id, g));
    return map;
  }, [db.grades]);

  if (!student) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
        {isSantri
          ? 'Akun santri ini belum ditautkan ke data santri. Hubungi Administrator pondok.'
          : 'Belum ada data santri untuk dicetak.'}
      </div>
    );
  }

  const akhlak = db.akhlak.find((a) => a.id === sanitizeId(`${student.id}_${sem}`)) || {
    guru: 'B',
    ortu: 'B',
    jamaah: 'B',
    mengaji: 'B',
    rapi: 'B',
    sopan: 'B',
    tanggung: 'B',
    aktif: 'B',
  };

  const att = db.attendance.find((a) => a.id === sanitizeId(`${student.id}_${sem}`)) || {
    sakit: 0,
    izin: 0,
    alpa: 0,
  };

  const waliNote = db.waliNotes.find((w) => w.id === sanitizeId(`${student.id}_${sem}`)) || {
    note: 'Pertahankan semangat belajar dan tingkatkan kedisiplinan ibadah di pondok pesantren.',
    decision: 'Lanjut ke Semester Berikutnya / Naik Kelas',
  };

  function openNoteModal() {
    setNoteText(waliNote.note);
    setDecisionText(waliNote.decision);
    setNoteOpen(true);
  }

  async function handleSaveNote(e: React.FormEvent) {
    e.preventDefault();
    if (!student) return;
    setSavingNote(true);
    try {
      await onSaveWaliNote(
        {
          id: sanitizeId(`${student.id}_${sem}`),
          studentId: student.id,
          semester: sem,
          note: noteText.trim(),
          decision: decisionText.trim(),
        },
        student.name
      );
      setNoteOpen(false);
    } catch {
      // error toast handled by App
    } finally {
      setSavingNote(false);
    }
  }

  const todayStr = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex flex-1 flex-wrap items-center gap-2.5 min-w-0">
          {currentUser.role !== 'santri' ? (
            <>
              <div className="relative min-w-[210px] flex-1 max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onBlur={() => window.setTimeout(() => setSearchOpen(false), 150)}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setSearchQuery(nextVal);
                    setSearchOpen(true);
                    const q = nextVal.trim().toLowerCase();
                    if (q) {
                      const matches = db.students.filter(
                        (s) => s.name.toLowerCase().includes(q) || s.nis.toLowerCase().includes(q)
                      );
                      const exactNis = matches.find((s) => s.nis.toLowerCase() === q);
                      if (exactNis) {
                        setSelectedId(exactNis.id);
                      } else if (matches.length === 1) {
                        setSelectedId(matches[0].id);
                      }
                    }
                  }}
                  placeholder="Cari nama atau NIS..."
                  aria-label="Cari santri berdasarkan nama atau NIS"
                  className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-8 text-sm outline-none transition focus:border-[#064e3b] focus:ring-2 focus:ring-[#064e3b]/15"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Hapus pencarian"
                    onClick={() => {
                      setSearchQuery('');
                      setSearchOpen(false);
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-slate-400 hover:text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}

                {searchOpen && searchQuery.trim() !== '' && (
                  <div className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
                    {filteredStudents.length === 0 ? (
                      <div className="px-3 py-2.5 text-xs text-slate-500">
                        Santri dengan nama/NIS tersebut tidak ditemukan.
                      </div>
                    ) : (
                      filteredStudents.slice(0, 30).map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            setSelectedId(st.id);
                            setSearchQuery('');
                            setSearchOpen(false);
                          }}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs transition hover:bg-emerald-50 ${
                            st.id === student.id ? 'bg-emerald-50/80 font-semibold text-emerald-950' : 'text-slate-700'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="truncate font-semibold">{st.name}</div>
                            <div className="font-mono text-[11px] text-slate-400">NIS {st.nis}</div>
                          </div>
                          <span className="shrink-0 text-[11px] font-medium text-emerald-800">
                            {classMap.get(st.classId) || '-'}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              <select
                value={student.id}
                onChange={(e) => setSelectedId(e.target.value)}
                aria-label="Pilih santri"
                className="max-w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-[#064e3b]"
              >
                {filteredStudents.length === 0 ? (
                  <option value={student.id}>
                    {student.name} · {student.nis} ({classMap.get(student.classId) || '-'})
                  </option>
                ) : (
                  filteredStudents.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name} · {st.nis} ({classMap.get(st.classId) || '-'})
                    </option>
                  ))
                )}
              </select>
            </>
          ) : (
            <span className="text-sm font-bold text-emerald-950">E-Raport: {student.name}</span>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {canNote && (
            <button
              type="button"
              onClick={openNoteModal}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
            >
              <Pencil className="h-3.5 w-3.5" />
              Catatan Wali
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#064e3b] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#065f46]"
          >
            <Printer className="h-4 w-4" />
            Cetak / Simpan PDF (A4)
          </button>
        </div>
      </div>

      <div className="print-sheet mx-auto max-w-[210mm] rounded-xl border border-slate-200 bg-white p-8 text-slate-900 shadow-sm sm:p-10">
        <div className="mb-5 flex items-center justify-between border-b-4 border-double border-emerald-900 pb-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-amber-500 bg-[#042f24] text-amber-300">
            <svg className="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3c-2.5 2-4 4.5-4 7h8c0-2.5-1.5-5-4-7Z" />
              <path d="M4 21V11a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v10" />
              <path d="M9 21v-5a3 3 0 0 1 6 0v5" />
              <path d="M2 21h20" />
            </svg>
          </div>
          <div className="flex-1 px-4 text-center">
            <p className="text-[11px] font-semibold tracking-widest text-emerald-900">YAYASAN PENDIDIKAN ISLAM</p>
            <h1 className="font-display text-lg font-bold uppercase leading-tight text-emerald-950 sm:text-xl">
              {db.settings.schoolName}
            </h1>
            <p className="mt-0.5 text-[11px] text-slate-600">{db.settings.address}</p>
          </div>
          <div className="w-16 shrink-0 text-right font-mono text-[10px] text-slate-500">
            A4
            <br />
            E-RAPORT
          </div>
        </div>

        <div className="mb-5 text-center">
          <h2 className="font-display text-sm font-bold uppercase tracking-wider underline">
            Laporan Hasil Belajar Santri (E-Raport)
          </h2>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-x-6 gap-y-1.5 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs">
          <div className="flex"><span className="w-28 font-semibold">Nama Santri</span><span>: {student.name}</span></div>
          <div className="flex"><span className="w-28 font-semibold">Tahun Ajaran</span><span>: {db.settings.academicYear}</span></div>
          <div className="flex"><span className="w-28 font-semibold">NIS</span><span className="font-mono">: {student.nis}</span></div>
          <div className="flex"><span className="w-28 font-semibold">Semester</span><span>: {sem}</span></div>
          <div className="flex"><span className="w-28 font-semibold">Kelas / Tingkat</span><span>: {cls?.name || '-'} ({cls?.level || '-'})</span></div>
          <div className="flex"><span className="w-28 font-semibold">Status</span><span>: {student.status}</span></div>
        </div>

        <h3 className="mb-1.5 font-display text-xs font-bold uppercase text-emerald-950">
          A. Capaian Nilai Akademik
        </h3>
        <table className="mb-5 w-full border-collapse border border-slate-400 text-[11px]">
          <thead className="bg-[#064e3b] text-white">
            <tr>
              <th className="w-8 border border-slate-400 px-2 py-1.5 text-center">No</th>
              <th className="border border-slate-400 px-2 py-1.5 text-left">Mata Pelajaran</th>
              <th className="w-12 border border-slate-400 px-2 py-1.5 text-center">KKM</th>
              <th className="w-14 border border-slate-400 px-2 py-1.5 text-center">Nilai</th>
              <th className="w-16 border border-slate-400 px-2 py-1.5 text-center">Predikat</th>
              <th className="border border-slate-400 px-2 py-1.5 text-left">Deskripsi Pencapaian</th>
            </tr>
          </thead>
          <tbody>
            {db.subjects.map((m, idx) => {
              const g = gradeMap.get(sanitizeId(`${student.id}_${m.id}_${sem}`));
              const akhir = g ? calcFinalScore(g) : 0;
              const pr = g ? getPredicate(akhir).p : '-';
              return (
                <tr key={m.id}>
                  <td className="border border-slate-400 px-2 py-1.5 text-center font-mono tabular-nums">{idx + 1}</td>
                  <td className="border border-slate-400 px-2 py-1.5 font-medium">{m.name}</td>
                  <td className="border border-slate-400 px-2 py-1.5 text-center font-mono tabular-nums">{m.kkm}</td>
                  <td className="border border-slate-400 px-2 py-1.5 text-center font-mono font-bold tabular-nums">{g ? akhir : '-'}</td>
                  <td className="border border-slate-400 px-2 py-1.5 text-center font-mono font-bold">{pr}</td>
                  <td className="border border-slate-400 px-2 py-1.5">{g ? g.desc : 'Belum dinilai'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="mb-5 grid grid-cols-2 gap-4">
          <div>
            <h3 className="mb-1.5 font-display text-xs font-bold uppercase text-emerald-950">
              B. Akhlak & Kedisiplinan
            </h3>
            <table className="w-full border-collapse border border-slate-400 text-[11px]">
              <tbody>
                <tr><td className="border border-slate-400 px-2 py-1">Akhlak kepada Guru</td><td className="w-12 border border-slate-400 px-2 py-1 text-center font-bold">{akhlak.guru}</td></tr>
                <tr><td className="border border-slate-400 px-2 py-1">Akhlak kepada Orang Tua</td><td className="border border-slate-400 px-2 py-1 text-center font-bold">{akhlak.ortu}</td></tr>
                <tr><td className="border border-slate-400 px-2 py-1">Kedisiplinan Berjamaah</td><td className="border border-slate-400 px-2 py-1 text-center font-bold">{akhlak.jamaah}</td></tr>
                <tr><td className="border border-slate-400 px-2 py-1">Kedisiplinan Mengaji</td><td className="border border-slate-400 px-2 py-1 text-center font-bold">{akhlak.mengaji}</td></tr>
                <tr><td className="border border-slate-400 px-2 py-1">Kerapian & Kebersihan</td><td className="border border-slate-400 px-2 py-1 text-center font-bold">{akhlak.rapi}</td></tr>
                <tr><td className="border border-slate-400 px-2 py-1">Kesopanan</td><td className="border border-slate-400 px-2 py-1 text-center font-bold">{akhlak.sopan}</td></tr>
                <tr><td className="border border-slate-400 px-2 py-1">Tanggung Jawab</td><td className="border border-slate-400 px-2 py-1 text-center font-bold">{akhlak.tanggung}</td></tr>
                <tr><td className="border border-slate-400 px-2 py-1">Keaktifan Kegiatan Pondok</td><td className="border border-slate-400 px-2 py-1 text-center font-bold">{akhlak.aktif}</td></tr>
              </tbody>
            </table>
          </div>

          <div>
            <h3 className="mb-1.5 font-display text-xs font-bold uppercase text-emerald-950">
              C. Ketidakhadiran
            </h3>
            <table className="mb-3 w-full border-collapse border border-slate-400 text-[11px]">
              <tbody>
                <tr><td className="border border-slate-400 px-2 py-1">Sakit</td><td className="w-20 border border-slate-400 px-2 py-1 text-center tabular-nums">{att.sakit} hari</td></tr>
                <tr><td className="border border-slate-400 px-2 py-1">Izin</td><td className="border border-slate-400 px-2 py-1 text-center tabular-nums">{att.izin} hari</td></tr>
                <tr><td className="border border-slate-400 px-2 py-1">Tanpa Keterangan (Alpa)</td><td className="border border-slate-400 px-2 py-1 text-center tabular-nums">{att.alpa} hari</td></tr>
              </tbody>
            </table>
            <div className="rounded border border-slate-400 p-2 text-[11px]">
              <strong className="block">Keputusan:</strong>
              {waliNote.decision}
            </div>
          </div>
        </div>

        <h3 className="mb-1 font-display text-xs font-bold uppercase text-emerald-950">
          D. Catatan Wali Kelas
        </h3>
        <div className="mb-6 min-h-[48px] border border-slate-400 p-2.5 text-[11px] italic">
          “{waliNote.note}”
        </div>

        <div className="grid grid-cols-3 gap-4 pt-2 text-center text-[11px]">
          <div>
            <p>Mengetahui,</p>
            <p className="font-semibold">Orang Tua / Wali Santri</p>
            <div className="h-14" />
            <p className="font-semibold underline">({student.parentName})</p>
          </div>
          <div>
            <p>&nbsp;</p>
            <p className="font-semibold">Wali Kelas</p>
            <div className="h-14" />
            <p className="font-semibold underline">{waliName}</p>
          </div>
          <div>
            <p>{db.settings.city}, {todayStr}</p>
            <p className="font-semibold">Kepala Pondok</p>
            <div className="h-14" />
            <p className="font-semibold underline">{db.settings.headmaster}</p>
          </div>
        </div>
      </div>

      <Modal open={noteOpen} title="Catatan Wali Kelas & Keputusan" onClose={() => setNoteOpen(false)} maxWidthClass="max-w-lg">
        <form onSubmit={handleSaveNote} className="space-y-4 text-sm">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Catatan Wali Kelas</label>
            <textarea rows={4} maxLength={1000} value={noteText} onChange={(e) => setNoteText(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-[#064e3b]" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Keputusan Kenaikan Kelas</label>
            <input maxLength={200} value={decisionText} onChange={(e) => setDecisionText(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-[#064e3b]" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setNoteOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">
              Batal
            </button>
            <button type="submit" disabled={savingNote} className="rounded-lg bg-[#064e3b] px-4 py-2 text-sm font-semibold text-white">
              {savingNote ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
