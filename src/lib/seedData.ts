import { DatabaseSnapshot } from './types';
import { hashPassword } from './helpers';
import { REAL_CLASSES, REAL_STUDENTS, REAL_SUBJECTS, REAL_TEACHERS } from './realSantriData';

export async function buildSeedSnapshot(): Promise<DatabaseSnapshot> {
  const [adminHash, kepalaHash, ustazHash, waliHash, santriHash] = await Promise.all([
    hashPassword('admin123'),
    hashPassword('kepala123'),
    hashPassword('ustaz123'),
    hashPassword('wali123'),
    hashPassword('santri123'),
  ]);

  return {
    settings: {
      schoolName: 'Madrasah Diniyah Takmiliyah Miftahul Ulum Kalisat',
      shortName: 'PP Miftahul Ulum Kalisat',
      address: 'Sumber Taman Glagahwero, Kalisat, Jember, Jawa Timur',
      academicYear: '2026/2027',
      semester: 'Ganjil',
      headmaster: 'Dr. KH. Moh. Isomuddin, M.Pd.',
      raportLocked: false,
      city: 'Kalisat',
      initialized: true,
    },
    accounts: [
      { id: 'u1', username: 'admin', passwordHash: adminHash, name: 'Administrator Sistem', role: 'admin', linkedId: '' },
      { id: 'u2', username: 'kepala', passwordHash: kepalaHash, name: 'Dr. KH. Moh. Isomuddin, M.Pd.', role: 'kepala', linkedId: '' },
      { id: 'u3', username: 'ustaz', passwordHash: ustazHash, name: "Ust. Musta'in", role: 'ustaz', linkedId: 't_mustain' },
      { id: 'u4', username: 'wali', passwordHash: waliHash, name: 'Wali Kelas', role: 'wali', linkedId: '' },
      { id: 'u5', username: 'santri', passwordHash: santriHash, name: REAL_STUDENTS[0]?.name || 'Santri', role: 'santri', linkedId: REAL_STUDENTS[0]?.id || '' },
    ],
    teachers: [...REAL_TEACHERS],
    classes: [...REAL_CLASSES],
    subjects: [...REAL_SUBJECTS],
    students: [...REAL_STUDENTS],
    grades: [],
    akhlak: [],
    attendance: [],
    records: [],
    waliNotes: [],
    announcements: [
      { id: 'a1', title: 'Tahun Pelajaran 2026/2027 Semester Ganjil', body: 'Data resmi 209 santri dalam 9 kelas (Awwaliyah & Wustho) telah siap digunakan untuk input nilai ujian, harian, dan absensi.', date: '2026-12-25' },
    ],
    auditLog: [
      { id: 'l1', time: '2026-12-25 00:00', user: 'Administrator Sistem', action: 'Inisialisasi 209 data santri resmi (9 kelas) Semester Ganjil 2026/2027', createdAtMs: Date.now() },
    ],
  };
}
