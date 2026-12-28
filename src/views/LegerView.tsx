import React, { useMemo, useState } from 'react';
import { ArrowUpDown, FileSpreadsheet, Printer, Search } from 'lucide-react';
import * as XLSX from 'xlsx';
import { Account, Akhlak, Attendance, DatabaseSnapshot, Grade, Student } from '../lib/types';
import {
  calcAttendancePercent,
  calcFinalScore,
  getWaliClass,
  sanitizeId,
  SEMESTER_EFFECTIVE_DAYS,
} from '../lib/helpers';
import { getSubjectsForClass } from '../lib/realSantriData';
import { avgAkhlakGrade } from '../lib/raportHelpers';

interface LegerViewProps {
  db: DatabaseSnapshot;
  currentUser: Account;
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

type SortMode = 'name' | 'rank';

interface LegerRow {
  student: Student;
  scores: Map<string, number | null>;
  total: number;
  avg: number;
  scoredCount: number;
  rank: number | null;
  sakit: number;
  izin: number;
  alpa: number;
  attPct: number;
  akhlakLetter: string;
}

export function LegerView({ db, currentUser, onToast }: LegerViewProps) {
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
  const [search, setSearch] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('name');

  const sem = db.settings.semester;
  const activeClassId = availableClasses.some((c) => c.id === selectedClass)
    ? selectedClass
    : availableClasses[0]?.id || '';
  const activeClass = useMemo(
    () => availableClasses.find((c) => c.id === activeClassId),
    [availableClasses, activeClassId]
  );
  const waliName = useMemo(
    () => db.teachers.find((t) => t.id === activeClass?.waliId)?.name || '-',
    [db.teachers, activeClass]
  );

  const classStudents = useMemo(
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

  const akhlakMap = useMemo(() => {
    const map = new Map<string, Akhlak>();
    db.akhlak.forEach((a) => map.set(a.id, a));
    return map;
  }, [db.akhlak]);

  const classSubjects = useMemo(() => {
    const studentIds = new Set(classStudents.map((s) => s.id));
    const gradedSubjectIds = new Set(
      db.grades
        .filter((g) => g.semester === sem && studentIds.has(g.studentId))
        .map((g) => g.subjectId)
    );
    return getSubjectsForClass(activeClass, db.subjects, gradedSubjectIds);
  }, [classStudents, db.grades, db.subjects, activeClass, sem]);

  const allRows: LegerRow[] = useMemo(() => {
    const raw = classStudents.map((student) => {
      const att = attMap.get(sanitizeId(`${student.id}_${sem}`));
      const attPct = calcAttendancePercent(att);
      const scores = new Map<string, number | null>();
      let total = 0;
      let scoredCount = 0;

      classSubjects.forEach((subj) => {
        const g = gradeMap.get(sanitizeId(`${student.id}_${subj.id}_${sem}`));
        if (g) {
          const val = Math.round(calcFinalScore(g, attPct));
          scores.set(subj.id, val);
          total += val;
          scoredCount += 1;
        } else {
          scores.set(subj.id, null);
        }
      });

      const akh = akhlakMap.get(sanitizeId(`${student.id}_${sem}`));
      const akhlakLetter = akh
        ? avgAkhlakGrade([
            akh.guru,
            akh.ortu,
            akh.jamaah,
            akh.mengaji,
            akh.rapi,
            akh.sopan,
            akh.tanggung,
            akh.aktif,
          ]).letter
        : '-';

      return {
        student,
        scores,
        total,
        avg: scoredCount > 0 ? Math.round((total / scoredCount) * 10) / 10 : 0,
        scoredCount,
        rank: null as number | null,
        sakit: att?.sakit ?? 0,
        izin: att?.izin ?? 0,
        alpa: att?.alpa ?? 0,
        attPct,
        akhlakLetter,
      };
    });

    return raw.map((row) => ({
      ...row,
      rank:
        row.scoredCount > 0
          ? 1 + raw.filter((other) => other.scoredCount > 0 && other.total > row.total).length
          : null,
    }));
  }, [classStudents, classSubjects, gradeMap, attMap, akhlakMap, sem]);

  const displayedRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = q
      ? allRows.filter(
          (r) =>
            r.student.name.toLowerCase().includes(q) ||
            r.student.nis.toLowerCase().includes(q)
        )
      : allRows;

    const sorted = [...filtered];
    if (sortMode === 'rank') {
      sorted.sort((a, b) => {
        if (a.rank === null && b.rank === null) return a.student.name.localeCompare(b.student.name);
        if (a.rank === null) return 1;
        if (b.rank === null) return -1;
        if (a.rank !== b.rank) return a.rank - b.rank;
        return a.student.name.localeCompare(b.student.name);
      });
    } else {
      sorted.sort((a, b) => a.student.name.localeCompare(b.student.name));
    }
    return sorted;
  }, [allRows, search, sortMode]);

  const stats = useMemo(() => {
    const scored = allRows.filter((r) => r.scoredCount > 0);
    const classAvg =
      scored.length > 0
        ? Math.round((scored.reduce((sum, r) => sum + r.avg, 0) / scored.length) * 10) / 10
        : 0;
    const highest = scored.length > 0 ? Math.max(...scored.map((r) => r.avg)) : 0;
    const subjectAverages = new Map<string, number | null>();

    classSubjects.forEach((subj) => {
      const vals = allRows
        .map((r) => r.scores.get(subj.id))
        .filter((v): v is number => v !== null && v !== undefined);
      subjectAverages.set(
        subj.id,
        vals.length > 0 ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10 : null
      );
    });

    const totalSumAvg =
      scored.length > 0
        ? Math.round((scored.reduce((sum, r) => sum + r.total, 0) / scored.length) * 10) / 10
        : 0;
    const avgAttPct =
      allRows.length > 0
        ? Math.round((allRows.reduce((sum, r) => sum + r.attPct, 0) / allRows.length) * 10) / 10
        : 100;

    return {
      totalStudents: allRows.length,
      scoredStudents: scored.length,
      classAvg,
      highest,
      subjectAverages,
      totalSumAvg,
      avgAttPct,
    };
  }, [allRows, classSubjects]);

  function handleExportExcel() {
    if (!activeClass) return;
    const headerRow = [
      'No',
      'NIS',
      'Nama Santri',
      ...classSubjects.map((m) => m.name),
      'Jumlah',
      'Rata-rata',
      'Peringkat',
      'Sakit',
      'Izin',
      'Alpa',
      'Kehadiran (%)',
      'Akhlak',
    ];

    const dataRows = displayedRows.map((r, idx) => [
      idx + 1,
      r.student.nis,
      r.student.name,
      ...classSubjects.map((m) => {
        const val = r.scores.get(m.id);
        return val !== null && val !== undefined ? val : '-';
      }),
      r.scoredCount > 0 ? r.total : '-',
      r.scoredCount > 0 ? r.avg : '-',
      r.rank ?? '-',
      r.sakit,
      r.izin,
      r.alpa,
      r.attPct,
      r.akhlakLetter,
    ]);

    const avgRow = [
      '',
      '',
      'Rata-rata Kelas',
      ...classSubjects.map((m) => {
        const v = stats.subjectAverages.get(m.id);
        return v !== null && v !== undefined ? v : '-';
      }),
      stats.scoredStudents > 0 ? stats.totalSumAvg : '-',
      stats.scoredStudents > 0 ? stats.classAvg : '-',
      '',
      '',
      '',
      '',
      stats.avgAttPct,
      '',
    ];

    const aoa = [
      [`LEGER NILAI SEMESTER ${sem.toUpperCase()} - ${db.settings.schoolName.toUpperCase()}`],
      [`Kelas: ${activeClass.name}`, `Wali Kelas: ${waliName}`, `Tahun Ajaran: ${db.settings.academicYear}`],
      [`Bobot: Kehadiran 25% (${SEMESTER_EFFECTIVE_DAYS} hari efektif) | UTS 25% | UAS 50%`],
      [],
      headerRow,
      ...dataRows,
      avgRow,
    ];

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = [
      { wch: 5 },
      { wch: 12 },
      { wch: 28 },
      ...classSubjects.map((m) => ({ wch: Math.max(11, Math.min(20, m.name.length + 2)) })),
      { wch: 9 },
      { wch: 10 },
      { wch: 10 },
      { wch: 7 },
      { wch: 7 },
      { wch: 7 },
      { wch: 13 },
      { wch: 8 },
    ];

    const wb = XLSX.utils.book_new();
    const sheetName = `Leger ${activeClass.name}`.slice(0, 31);
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    const safeClass = activeClass.name.replace(/[^a-zA-Z0-9_-]/g, '_');
    XLSX.writeFile(wb, `Leger_${safeClass}_${sem}.xlsx`);
    onToast(`Berhasil mengekspor leger kelas ${activeClass.name} (.xlsx)`);
  }

  if (isWali && !waliClass) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
        Akun Wali Kelas Anda belum ditugaskan ke kelas mana pun. Hubungi Administrator pondok.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Control bar */}
      <div className="no-print rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-wrap items-end gap-3">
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

            <div className="relative min-w-[190px]">
              <label className="mb-1 block text-xs font-semibold text-slate-600">Cari Santri</label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Nama atau NIS..."
                  className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-[#064e3b]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Urutan</label>
              <button
                type="button"
                onClick={() => setSortMode((m) => (m === 'name' ? 'rank' : 'name'))}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                <ArrowUpDown className="h-3.5 w-3.5 text-emerald-800" />
                {sortMode === 'rank' ? 'Peringkat' : 'Nama A–Z'}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!activeClass || displayedRows.length === 0}
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
              Ekspor Excel
            </button>
            <button
              type="button"
              disabled={!activeClass || displayedRows.length === 0}
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#064e3b] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#065f46] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Printer className="h-4 w-4" />
              Cetak Leger
            </button>
          </div>
        </div>

        {/* Summary metrics */}
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-4">
          <div className="rounded-xl bg-slate-50 px-3.5 py-2.5">
            <div className="text-[11px] font-medium text-slate-500">Wali Kelas</div>
            <div className="mt-0.5 truncate text-xs font-bold text-slate-900">{waliName}</div>
          </div>
          <div className="rounded-xl bg-slate-50 px-3.5 py-2.5">
            <div className="text-[11px] font-medium text-slate-500">Jumlah Santri</div>
            <div className="mt-0.5 font-mono text-sm font-bold text-slate-900 tabular-nums">
              {stats.totalStudents}{' '}
              <span className="font-sans text-[11px] font-normal text-slate-500">
                ({stats.scoredStudents} ternilai)
              </span>
            </div>
          </div>
          <div className="rounded-xl bg-emerald-50/70 px-3.5 py-2.5">
            <div className="text-[11px] font-medium text-emerald-800">Rata-rata Kelas</div>
            <div className="mt-0.5 font-mono text-sm font-bold text-emerald-950 tabular-nums">
              {stats.scoredStudents > 0 ? stats.classAvg : '-'}
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 px-3.5 py-2.5">
            <div className="text-[11px] font-medium text-slate-500">Rata-rata Tertinggi</div>
            <div className="mt-0.5 font-mono text-sm font-bold text-slate-900 tabular-nums">
              {stats.scoredStudents > 0 ? stats.highest : '-'}
            </div>
          </div>
        </div>
      </div>

      {/* Printable ledger sheet */}
      <div className="print-sheet rounded-2xl border border-slate-200 bg-white p-5 print:border-0 print:p-0 print:shadow-none">
        {/* Print-only header */}
        <div className="mb-4 hidden border-b-2 border-black pb-2 text-center print:block">
          <h1 className="font-serif text-base font-bold uppercase text-black">
            Rekap Leger Nilai — {db.settings.schoolName}
          </h1>
          <p className="font-serif text-xs text-black">
            Kelas: <strong>{activeClass?.name || '-'}</strong> · Wali Kelas:{' '}
            <strong>{waliName}</strong> · Tahun Ajaran:{' '}
            <strong>{db.settings.academicYear}</strong> · Semester: <strong>{sem}</strong>
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs print:text-[9px]">
            <thead className="border-y border-slate-200 bg-slate-50 font-semibold text-slate-700 print:border print:border-black">
              <tr>
                <th rowSpan={2} className="w-9 border-r border-slate-200 px-2 py-2.5 text-center print:border print:border-black print:px-1 print:py-1">
                  No
                </th>
                <th rowSpan={2} className="border-r border-slate-200 px-2 py-2.5 text-center print:border print:border-black print:px-1 print:py-1">
                  NIS
                </th>
                <th
                  rowSpan={2}
                  className="sticky left-0 z-10 min-w-[160px] border-r border-slate-200 bg-slate-50 px-3 py-2.5 print:static print:min-w-0 print:border print:border-black print:px-1.5 print:py-1"
                >
                  Nama Santri
                </th>
                {classSubjects.length > 0 && (
                  <th
                    colSpan={classSubjects.length}
                    className="border-b border-r border-slate-200 px-2 py-1.5 text-center text-[11px] uppercase tracking-wide text-slate-600 print:border print:border-black print:py-1"
                  >
                    Mata Pelajaran
                  </th>
                )}
                <th rowSpan={2} className="border-r border-slate-200 px-2 py-2.5 text-center print:border print:border-black print:px-1 print:py-1">
                  Jumlah
                </th>
                <th rowSpan={2} className="border-r border-slate-200 px-2 py-2.5 text-center print:border print:border-black print:px-1 print:py-1">
                  Rata²
                </th>
                <th rowSpan={2} className="border-r border-slate-200 px-2 py-2.5 text-center print:border print:border-black print:px-1 print:py-1">
                  Rank
                </th>
                <th
                  colSpan={3}
                  className="border-b border-r border-slate-200 px-1 py-1.5 text-center text-[11px] uppercase tracking-wide text-slate-600 print:border print:border-black print:py-1"
                >
                  Absensi
                </th>
                <th rowSpan={2} className="border-r border-slate-200 px-2 py-2.5 text-center print:border print:border-black print:px-1 print:py-1">
                  Hadir
                </th>
                <th rowSpan={2} className="px-2 py-2.5 text-center print:border print:border-black print:px-1 print:py-1">
                  Akhlak
                </th>
              </tr>
              <tr>
                {classSubjects.map((m) => (
                  <th
                    key={m.id}
                    title={`${m.name} (KKM ${m.kkm})`}
                    className="min-w-[68px] border-r border-slate-200 px-1.5 py-2 text-center text-[11px] font-semibold leading-tight print:min-w-0 print:border print:border-black print:px-1 print:py-1 print:text-[8px]"
                  >
                    {m.name}
                  </th>
                ))}
                <th className="w-8 border-r border-slate-200 px-1 py-1.5 text-center text-[11px] print:border print:border-black">S</th>
                <th className="w-8 border-r border-slate-200 px-1 py-1.5 text-center text-[11px] print:border print:border-black">I</th>
                <th className="w-8 border-r border-slate-200 px-1 py-1.5 text-center text-[11px] print:border print:border-black">A</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayedRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={8 + classSubjects.length}
                    className="px-4 py-10 text-center text-sm text-slate-500"
                  >
                    {classStudents.length === 0
                      ? 'Belum ada santri di kelas ini.'
                      : 'Tidak ada santri yang cocok dengan pencarian.'}
                  </td>
                </tr>
              ) : (
                displayedRows.map((row, idx) => (
                  <tr
                    key={row.student.id}
                    className="transition hover:bg-slate-50/80 print:hover:bg-transparent"
                  >
                    <td className="border-r border-slate-100 px-2 py-2.5 text-center font-mono text-slate-500 tabular-nums print:border print:border-black print:px-1 print:py-1">
                      {idx + 1}
                    </td>
                    <td className="whitespace-nowrap border-r border-slate-100 px-2 py-2.5 text-center font-mono text-[11px] text-slate-600 tabular-nums print:border print:border-black print:px-1 print:py-1">
                      {row.student.nis}
                    </td>
                    <td className="sticky left-0 z-10 border-r border-slate-200 bg-white px-3 py-2.5 font-semibold text-slate-900 print:static print:border print:border-black print:px-1.5 print:py-1">
                      {row.student.name}
                    </td>
                    {classSubjects.map((m) => {
                      const val = row.scores.get(m.id);
                      const belowKkm = val !== null && val !== undefined && val < m.kkm;
                      return (
                        <td
                          key={m.id}
                          className={`border-r border-slate-100 px-1.5 py-2.5 text-center font-mono tabular-nums print:border print:border-black print:px-1 print:py-1 ${
                            belowKkm
                              ? 'font-bold text-red-700'
                              : val !== null && val !== undefined
                                ? 'text-slate-800'
                                : 'text-slate-300'
                          }`}
                        >
                          {val !== null && val !== undefined ? val : '-'}
                        </td>
                      );
                    })}
                    <td className="border-r border-slate-100 px-2 py-2.5 text-center font-mono font-semibold text-slate-900 tabular-nums print:border print:border-black print:px-1 print:py-1">
                      {row.scoredCount > 0 ? row.total : '-'}
                    </td>
                    <td className="border-r border-slate-100 px-2 py-2.5 text-center font-mono font-bold text-emerald-900 tabular-nums print:border print:border-black print:px-1 print:py-1">
                      {row.scoredCount > 0 ? row.avg : '-'}
                    </td>
                    <td className="border-r border-slate-100 px-2 py-2.5 text-center font-mono font-semibold text-slate-700 tabular-nums print:border print:border-black print:px-1 print:py-1">
                      {row.rank ?? '-'}
                    </td>
                    <td className="border-r border-slate-100 px-1 py-2.5 text-center font-mono text-slate-600 tabular-nums print:border print:border-black print:py-1">
                      {row.sakit}
                    </td>
                    <td className="border-r border-slate-100 px-1 py-2.5 text-center font-mono text-slate-600 tabular-nums print:border print:border-black print:py-1">
                      {row.izin}
                    </td>
                    <td className="border-r border-slate-100 px-1 py-2.5 text-center font-mono text-slate-600 tabular-nums print:border print:border-black print:py-1">
                      {row.alpa}
                    </td>
                    <td className="whitespace-nowrap border-r border-slate-100 px-2 py-2.5 text-center font-mono font-semibold text-emerald-800 tabular-nums print:border print:border-black print:px-1 print:py-1">
                      {row.attPct}%
                    </td>
                    <td className="px-2 py-2.5 text-center font-mono font-bold text-slate-800 print:border print:border-black print:px-1 print:py-1">
                      {row.akhlakLetter}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {displayedRows.length > 0 && (
              <tfoot className="border-y border-slate-200 bg-emerald-50/60 font-bold text-emerald-950 print:border print:border-black print:bg-slate-50">
                <tr>
                  <td
                    colSpan={3}
                    className="border-r border-slate-200 px-3 py-2.5 text-right text-xs uppercase tracking-wide print:border print:border-black print:px-1.5 print:py-1"
                  >
                    Rata-rata Kelas
                  </td>
                  {classSubjects.map((m) => {
                    const avg = stats.subjectAverages.get(m.id);
                    return (
                      <td
                        key={m.id}
                        className="border-r border-slate-200 px-1.5 py-2.5 text-center font-mono tabular-nums print:border print:border-black print:px-1 print:py-1"
                      >
                        {avg !== null && avg !== undefined ? avg : '-'}
                      </td>
                    );
                  })}
                  <td className="border-r border-slate-200 px-2 py-2.5 text-center font-mono tabular-nums print:border print:border-black print:px-1 print:py-1">
                    {stats.scoredStudents > 0 ? stats.totalSumAvg : '-'}
                  </td>
                  <td className="border-r border-slate-200 px-2 py-2.5 text-center font-mono tabular-nums print:border print:border-black print:px-1 print:py-1">
                    {stats.scoredStudents > 0 ? stats.classAvg : '-'}
                  </td>
                  <td className="border-r border-slate-200 px-2 py-2.5 text-center print:border print:border-black">
                    -
                  </td>
                  <td colSpan={3} className="border-r border-slate-200 px-1 py-2.5 text-center print:border print:border-black">
                    -
                  </td>
                  <td className="border-r border-slate-200 px-2 py-2.5 text-center font-mono tabular-nums print:border print:border-black print:px-1 print:py-1">
                    {stats.avgAttPct}%
                  </td>
                  <td className="px-2 py-2.5 text-center print:border print:border-black">-</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        <p className="mt-3 text-[11px] text-slate-500 print:text-[9px]">
          Angka berwarna merah menandakan nilai di bawah KKM. Nilai akhir dihitung dari Kehadiran 25% (basis {SEMESTER_EFFECTIVE_DAYS} hari efektif), UTS 25%, dan UAS 50%.
        </p>

        {/* Print-only signatures */}
        <div className="mt-8 hidden grid-cols-2 gap-8 text-center font-serif text-xs text-black print:grid">
          <div>
            <p>Wali Kelas {activeClass?.name || ''}</p>
            <div className="h-16" />
            <p className="font-bold underline">{waliName}</p>
          </div>
          <div>
            <p>Kepala Madrasah</p>
            <div className="h-16" />
            <p className="font-bold underline">{db.settings.headmaster}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
