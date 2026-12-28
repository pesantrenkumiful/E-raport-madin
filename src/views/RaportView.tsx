import React, { useMemo, useState } from 'react';
import { Pencil, Printer, Search, X } from 'lucide-react';
import { Account, DatabaseSnapshot, WaliNote } from '../lib/types';
import { calcAttendancePercent, calcFinalScore, getWaliClass, sanitizeId } from '../lib/helpers';
import { getSubjectsForClass } from '../lib/realSantriData';
import {
  avgAkhlakGrade,
  formatArabicDate,
  formatFormalDateId,
  getArabicSubjectMeta,
  terbilangAr,
  terbilangId,
  toArabicDigits,
} from '../lib/raportHelpers';
import { Modal } from '../components/Modal';

interface RaportViewProps {
  db: DatabaseSnapshot;
  currentUser: Account;
  onSaveWaliNote: (wn: WaliNote, studentName: string) => Promise<void>;
}

export function RaportView({ db, currentUser, onSaveWaliNote }: RaportViewProps) {
  const isSantri = currentUser.role === 'santri';
  const isWali = currentUser.role === 'wali';
  const waliClass = useMemo(
    () => getWaliClass(currentUser, db.classes, db.teachers),
    [currentUser, db.classes, db.teachers]
  );

  const availableStudents = useMemo(
    () =>
      isSantri
        ? db.students.filter((s) => s.id === currentUser.linkedId)
        : isWali
          ? waliClass
            ? db.students.filter((s) => s.classId === waliClass.id)
            : []
          : db.students,
    [isSantri, isWali, waliClass, currentUser.linkedId, db.students]
  );

  const [selectedId, setSelectedId] = useState(
    isSantri ? currentUser.linkedId : availableStudents[0]?.id || ''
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
    if (!q) return availableStudents;
    return availableStudents.filter(
      (s) => s.name.toLowerCase().includes(q) || s.nis.toLowerCase().includes(q)
    );
  }, [availableStudents, searchQuery]);

  const studentId = isSantri
    ? currentUser.linkedId
    : availableStudents.some((s) => s.id === selectedId)
      ? selectedId
      : availableStudents[0]?.id || '';
  const student = isSantri
    ? availableStudents.find((s) => s.id === studentId)
    : availableStudents.find((s) => s.id === studentId) || availableStudents[0];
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
          : isWali && !waliClass
            ? 'Akun Wali Kelas Anda belum ditugaskan ke kelas mana pun. Hubungi Administrator pondok.'
            : isWali && waliClass
              ? `Belum ada santri di kelas ${waliClass.name}.`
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

  const isGenap = sem === 'Genap';
  const waliNote = db.waliNotes.find((w) => w.id === sanitizeId(`${student.id}_${sem}`)) || {
    note: 'Pertahankan semangat belajar dan tingkatkan kedisiplinan ibadah di pondok pesantren.',
    decision: isGenap ? 'Naik Kelas' : '',
  };

  function openNoteModal() {
    setNoteText(waliNote.note);
    setDecisionText(isGenap ? waliNote.decision || 'Naik Kelas' : waliNote.decision);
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
          decision: isGenap ? decisionText.trim() : waliNote.decision || '',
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

  const today = new Date();
  const dateIdStr = formatFormalDateId(today);
  const dateArStr = formatArabicDate(today);

  const classStudents = db.students.filter((s) => s.classId === student.classId);
  const classStudentIds = new Set(classStudents.map((s) => s.id));

  // Show subjects mapped to this student's class (plus any subject with grades recorded in this class & semester)
  const gradedSubjectIds = new Set(
    db.grades
      .filter((g) => g.semester === sem && classStudentIds.has(g.studentId))
      .map((g) => g.subjectId)
  );
  const visibleSubjects = getSubjectsForClass(cls, db.subjects, gradedSubjectIds);

  const attMap = new Map<string, (typeof db.attendance)[number]>();
  db.attendance.forEach((a) => attMap.set(a.id, a));
  const studentAttPct = calcAttendancePercent(att);

  const subjectRows = visibleSubjects.map((m) => {
    const g = gradeMap.get(sanitizeId(`${student.id}_${m.id}_${sem}`));
    const score = g ? Math.round(calcFinalScore(g, studentAttPct)) : null;
    const meta = getArabicSubjectMeta(m.name);
    return { subject: m, grade: g, score, meta };
  });

  const scoredRows = subjectRows.filter((r) => r.score !== null);
  const totalScore = scoredRows.reduce((sum, r) => sum + (r.score ?? 0), 0);
  const avgScore = scoredRows.length > 0 ? Math.round(totalScore / scoredRows.length) : 0;

  // Compute class ranking based on total rounded score in this semester
  const rankPool = classStudents.map((st) => {
    const stAttPct = calcAttendancePercent(attMap.get(sanitizeId(`${st.id}_${sem}`)));
    let sum = 0;
    let count = 0;
    visibleSubjects.forEach((m) => {
      const g = gradeMap.get(sanitizeId(`${st.id}_${m.id}_${sem}`));
      if (g) {
        sum += Math.round(calcFinalScore(g, stAttPct));
        count += 1;
      }
    });
    return { id: st.id, sum, count };
  });
  const classTotalStudents = rankPool.length || 1;
  const studentTotalEntry = rankPool.find((r) => r.id === student.id);
  const hasAnyScore = (studentTotalEntry?.count ?? 0) > 0;
  const rank = hasAnyScore
    ? 1 + rankPool.filter((r) => r.sum > (studentTotalEntry?.sum ?? 0)).length
    : null;

  const adabGrade = avgAkhlakGrade([
    akhlak.guru,
    akhlak.ortu,
    akhlak.jamaah,
    akhlak.mengaji,
    akhlak.sopan,
  ]);
  const disiplinGrade = avgAkhlakGrade([akhlak.tanggung, akhlak.aktif]);
  const rapiGrade = avgAkhlakGrade([akhlak.rapi]);

  const decisionLower = (waliNote.decision || '').toLowerCase();
  const isTinggal = decisionLower.includes('tinggal');
  const isNaik = !isTinggal && (decisionLower.includes('naik') || decisionLower.includes('lanjut'));

  const waliDisplay = waliName !== '-' ? waliName : '................................';
  const parentDisplay =
    student.parentName && student.parentName.trim() !== '' && student.parentName.trim() !== '-'
      ? student.parentName.trim()
      : '................................';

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
                      const matches = availableStudents.filter(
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
            Cetak / Simpan PDF (F4)
          </button>
        </div>
      </div>

      <div className="print-sheet mx-auto max-w-[215mm] rounded-xl border border-slate-200 bg-white px-7 py-7 font-serif text-black shadow-sm sm:px-10 sm:py-8">
        {/* Kop Surat */}
        <div className="mb-4 flex items-center justify-between gap-3 border-b-[3px] border-double border-black pb-2.5">
          <div className="flex h-[74px] w-[74px] shrink-0 items-center justify-center sm:h-20 sm:w-20">
            <img
              src="/assets/aistudio/image_33228353.png"
              alt="Logo PP Miftahul Ulum Kalisat"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="min-w-0 flex-1 text-center">
            <p
              dir="rtl"
              className="font-arabic text-[22px] font-bold leading-snug text-black sm:text-[27px]"
            >
              مدرسة الدينية التكميلية مفتاح العلوم كاليسات
            </p>
            <p className="font-serif text-[15px] font-bold leading-tight text-black sm:text-[17px]">
              Madrasah Diniyah Takmiliyah
            </p>
            <h1 className="font-serif text-[19px] font-extrabold uppercase leading-tight tracking-wide text-black sm:text-[24px]">
              MIFTAHUL ULUM KALISAT
            </h1>
            <p className="mt-1 border-t border-black pt-0.5 text-[10.5px] font-semibold text-black sm:text-[11px]">
              {db.settings.address}
            </p>
          </div>
          <div className="flex h-[74px] w-[74px] shrink-0 items-center justify-center overflow-hidden rounded-full sm:h-20 sm:w-20">
            <img
              src="/assets/aistudio/lulusan_2025_53d0aaae.png"
              alt="Logo Pondok Pesantren Miftahul Ulum"
              className="h-full w-full scale-[1.02] object-cover"
            />
          </div>
        </div>

        {/* Judul */}
        <div className="mb-4 text-center">
          <h2 className="font-serif text-[16px] font-extrabold uppercase tracking-wide text-black">
            Laporan Hasil Semester
          </h2>
        </div>

        {/* Identitas Santri */}
        <div className="mb-4 grid grid-cols-12 gap-x-4 text-[12px] leading-snug text-black">
          <div className="col-span-7 space-y-0.5">
            <div className="flex">
              <span className="w-28 shrink-0 font-bold">NIS</span>
              <span className="font-bold">: {student.nis}</span>
            </div>
            <div className="flex">
              <span className="w-28 shrink-0 font-bold">Nama Siswa</span>
              <span className="font-bold">: {student.name}</span>
            </div>
            <div className="flex">
              <span className="w-28 shrink-0 font-bold">Kelas</span>
              <span className="font-bold">: {cls?.name || '-'}</span>
            </div>
          </div>
          <div className="col-span-5 space-y-0.5">
            <div className="flex">
              <span className="w-28 shrink-0 font-bold">Tahun Ajaran</span>
              <span className="font-bold">: {db.settings.academicYear}</span>
            </div>
            <div className="flex">
              <span className="w-28 shrink-0 font-bold">Semester</span>
              <span className="font-bold">: {sem}</span>
            </div>
          </div>
        </div>

        {/* Tabel Nilai Bilingual */}
        <table className="mb-5 w-full border-collapse border border-black text-[11px] text-black">
          <thead>
            <tr className="bg-slate-50 font-bold">
              <th rowSpan={2} className="w-8 border border-black px-1.5 py-1.5 text-center">
                No
              </th>
              <th rowSpan={2} className="border border-black px-2 py-1.5 text-center">
                Mata Pelajaran
              </th>
              <th colSpan={2} className="border border-black px-2 py-1 text-center">
                Hasil Belajar
              </th>
              <th rowSpan={2} className="border border-black px-2 py-1.5 text-center">
                Kitab/ <span className="font-arabic text-[13px]">الكتاب</span>
              </th>
              <th colSpan={2} className="border border-black px-2 py-1 text-center font-arabic text-[13px]">
                نتائج التعلم
              </th>
              <th rowSpan={2} className="border border-black px-2 py-1.5 text-center font-arabic text-[13px]">
                الفنون
              </th>
              <th rowSpan={2} className="w-9 border border-black px-1 py-1.5 text-center font-arabic text-[13px]">
                النمرة
              </th>
            </tr>
            <tr className="bg-slate-50 font-bold">
              <th className="w-12 border border-black px-1.5 py-1 text-center">Angka</th>
              <th className="border border-black px-2 py-1 text-center">Terbilang</th>
              <th className="border border-black px-2 py-1 text-center font-arabic text-[13px]">اللفظ</th>
              <th className="w-11 border border-black px-1.5 py-1 text-center font-arabic text-[13px]">الرقم</th>
            </tr>
          </thead>
          <tbody>
            {subjectRows.length === 0 ? (
              <tr>
                <td colSpan={9} className="border border-black px-3 py-4 text-center text-slate-600">
                  Belum ada mata pelajaran terdaftar.
                </td>
              </tr>
            ) : (
              subjectRows.map((row, idx) => (
                <tr key={row.subject.id}>
                  <td className="border border-black px-1.5 py-2 text-center tabular-nums">
                    {idx + 1}
                  </td>
                  <td className="border border-black px-2 py-2 uppercase">
                    {row.subject.name}
                  </td>
                  <td className="border border-black px-1.5 py-2 text-center tabular-nums">
                    {row.score !== null ? row.score : '-'}
                  </td>
                  <td className="border border-black px-2 py-2 text-center">
                    {row.score !== null ? terbilangId(row.score) : '-'}
                  </td>
                  <td
                    dir="rtl"
                    className="border border-black px-2 py-2 text-center font-arabic text-[13px]"
                  >
                    {row.meta.kitab}
                  </td>
                  <td
                    dir="rtl"
                    className="border border-black px-2 py-2 text-center font-arabic text-[13px]"
                  >
                    {row.score !== null ? terbilangAr(row.score) : '-'}
                  </td>
                  <td className="border border-black px-1.5 py-2 text-center font-arabic text-[13px]">
                    {row.score !== null ? toArabicDigits(row.score) : '-'}
                  </td>
                  <td
                    dir="rtl"
                    className="border border-black px-2 py-2 text-center font-arabic text-[13px]"
                  >
                    {row.meta.arabicName}
                  </td>
                  <td className="border border-black px-1.5 py-2 text-center font-arabic text-[13px]">
                    {toArabicDigits(idx + 1)}
                  </td>
                </tr>
              ))
            )}
            <tr>
              <td className="border border-black px-1.5 py-2" />
              <td className="border border-black px-2 py-2">Jumlah</td>
              <td colSpan={2} className="border border-black px-2 py-2 text-center font-semibold tabular-nums">
                {scoredRows.length > 0 ? totalScore : '-'}
              </td>
              <td className="border border-black px-2 py-2" />
              <td colSpan={2} className="border border-black px-2 py-2 text-center font-arabic text-[13px]">
                {scoredRows.length > 0 ? toArabicDigits(totalScore) : '-'}
              </td>
              <td className="border border-black px-2 py-2 text-center font-arabic text-[13px]">
                الجملة
              </td>
              <td className="border border-black px-1.5 py-2" />
            </tr>
            <tr>
              <td className="border border-black px-1.5 py-2" />
              <td className="border border-black px-2 py-2">Rata-rata</td>
              <td colSpan={2} className="border border-black px-2 py-2 text-center font-semibold tabular-nums">
                {scoredRows.length > 0 ? avgScore : '-'}
              </td>
              <td className="border border-black px-2 py-2" />
              <td colSpan={2} className="border border-black px-2 py-2 text-center font-arabic text-[13px]">
                {scoredRows.length > 0 ? toArabicDigits(avgScore) : '-'}
              </td>
              <td className="border border-black px-2 py-2 text-center font-arabic text-[13px]">
                متوسط
              </td>
              <td className="border border-black px-1.5 py-2" />
            </tr>
            <tr>
              <td className="border border-black px-1.5 py-2" />
              <td className="border border-black px-2 py-2">Peringkat</td>
              <td colSpan={2} className="border border-black px-2 py-2 text-center font-medium">
                {rank !== null ? `Ranking ${rank} dari ${classTotalStudents} santri` : '-'}
              </td>
              <td className="border border-black px-2 py-2" />
              <td
                colSpan={2}
                dir="rtl"
                className="border border-black px-2 py-2 text-center font-arabic text-[13px]"
              >
                {rank !== null
                  ? `${toArabicDigits(rank)} من ${toArabicDigits(classTotalStudents)} طلاب`
                  : '-'}
              </td>
              <td className="border border-black px-2 py-2 text-center font-arabic text-[13px]">
                المرتبة
              </td>
              <td className="border border-black px-1.5 py-2" />
            </tr>
          </tbody>
        </table>

        {/* Kepribadian & Catatan Wali Kelas */}
        <div className="mb-5 grid grid-cols-12 border border-black text-[11px] text-black">
          <div className="col-span-5 border-r border-black">
            <table className="h-full w-full border-collapse">
              <thead>
                <tr className="border-b border-black font-bold">
                  <th className="w-8 border-r border-black px-1.5 py-1.5 text-center">No</th>
                  <th colSpan={3} className="px-2 py-1.5 text-center">
                    Kepribadian
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-black">
                  <td className="border-r border-black px-1.5 py-2.5 text-center">1</td>
                  <td className="border-r border-black px-2 py-2.5">Adab dan Akhlaq</td>
                  <td className="w-8 border-r border-black px-1.5 py-2.5 text-center font-bold">
                    {adabGrade.letter}
                  </td>
                  <td className="px-2 py-2.5">{adabGrade.label}</td>
                </tr>
                <tr className="border-b border-black">
                  <td className="border-r border-black px-1.5 py-2.5 text-center">2</td>
                  <td className="border-r border-black px-2 py-2.5">Kedisiplinan</td>
                  <td className="w-8 border-r border-black px-1.5 py-2.5 text-center font-bold">
                    {disiplinGrade.letter}
                  </td>
                  <td className="px-2 py-2.5">{disiplinGrade.label}</td>
                </tr>
                <tr>
                  <td className="border-r border-black px-1.5 py-2.5 text-center">3</td>
                  <td className="border-r border-black px-2 py-2.5">Kerapian</td>
                  <td className="w-8 border-r border-black px-1.5 py-2.5 text-center font-bold">
                    {rapiGrade.letter}
                  </td>
                  <td className="px-2 py-2.5">{rapiGrade.label}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="col-span-7 flex flex-col">
            <div className="border-b border-black px-3 py-1.5 text-center font-bold">
              Catatan Wali Kelas
            </div>
            <div className="flex flex-1 flex-col justify-between p-3 text-[11.5px] leading-relaxed">
              <p>{waliNote.note}</p>
              <p className="mt-3 border-t border-dashed border-slate-300 pt-1.5 text-[10px] text-slate-700">
                Ketidakhadiran: Sakit <strong className="tabular-nums">{att.sakit}</strong> hari · Izin{' '}
                <strong className="tabular-nums">{att.izin}</strong> hari · Alpa{' '}
                <strong className="tabular-nums">{att.alpa}</strong> hari
              </p>
            </div>
          </div>
        </div>

        {/* Keputusan (khusus Semester Genap) & Tanggal Bilingual */}
        {isGenap ? (
          <div className="mb-7 grid grid-cols-12 border border-black text-[11px] text-black">
            <div className="col-span-8 border-r border-black px-3 py-2.5 leading-relaxed">
              <p className="font-bold">Keputusan:</p>
              <p>Berdasarkan pertimbangan dan ketentuan hasil belajar, peserta didik dinyatakan:</p>
              {isNaik ? (
                <p className="font-medium">
                  <strong>Naik Kelas</strong> / <span className="line-through">Tinggal Kelas</span> dan siap mengikuti tahapan pembelajaran selanjutnya.
                </p>
              ) : isTinggal ? (
                <p className="font-medium">
                  <span className="line-through">Naik Kelas</span> / <strong>Tinggal Kelas</strong> untuk mengulang dan memperbaiki hasil belajar pada semester berikutnya.
                </p>
              ) : (
                <p className="font-bold">{waliNote.decision}</p>
              )}
            </div>
            <div className="col-span-4 flex flex-col text-center">
              <div className="flex flex-1 items-center justify-center border-b border-black px-2 py-2 font-medium">
                {dateIdStr}
              </div>
              <div
                dir="rtl"
                className="flex flex-1 items-center justify-center px-2 py-2 font-arabic text-[14px] font-bold"
              >
                {dateArStr}
              </div>
            </div>
          </div>
        ) : (
          <div className="mb-7 flex justify-end text-[11px] text-black">
            <div className="w-1/3 border border-black text-center">
              <div className="flex items-center justify-center border-b border-black px-2 py-1.5 font-medium">
                {dateIdStr}
              </div>
              <div
                dir="rtl"
                className="flex items-center justify-center px-2 py-1.5 font-arabic text-[14px] font-bold"
              >
                {dateArStr}
              </div>
            </div>
          </div>
        )}

        {/* Tanda Tangan */}
        <div className="grid grid-cols-3 gap-4 pt-1 text-center text-[11.5px] text-black">
          <div>
            <p>Wali Santri</p>
            <div className="h-20" />
            <p className="font-semibold">
              ( <span className="underline">{parentDisplay}</span> )
            </p>
          </div>
          <div>
            <p>Wali Kelas</p>
            <div className="h-20" />
            <p className="font-bold underline">{waliDisplay}</p>
          </div>
          <div>
            <p>Kepala Madrasah</p>
            <div className="h-20" />
            <p className="font-bold underline">{db.settings.headmaster}</p>
          </div>
        </div>
      </div>

      <Modal
        open={noteOpen}
        title={isGenap ? 'Catatan Wali Kelas & Keputusan' : 'Catatan Wali Kelas'}
        onClose={() => setNoteOpen(false)}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSaveNote} className="space-y-4 text-sm">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Catatan Wali Kelas</label>
            <textarea rows={4} maxLength={1000} value={noteText} onChange={(e) => setNoteText(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-[#064e3b]" />
          </div>
          {isGenap && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Keputusan Kenaikan Kelas</label>
              <input maxLength={200} value={decisionText} onChange={(e) => setDecisionText(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-[#064e3b]" />
            </div>
          )}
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
