import { DatabaseSnapshot } from './types';
import { hashPassword } from './helpers';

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
      schoolName: 'Pondok Pesantren Miftahul Ulum Kalisat',
      shortName: 'PP Miftahul Ulum Kalisat',
      address: 'Jl. Pesantren No. 12, Kalisat, Jember, Jawa Timur',
      academicYear: '2026/2027',
      semester: 'Ganjil',
      headmaster: 'KH. Ahmad Syafi’i, M.Pd.I',
      raportLocked: false,
      city: 'Kalisat',
      initialized: true,
    },
    accounts: [
      { id: 'u1', username: 'admin', passwordHash: adminHash, name: 'Administrator Sistem', role: 'admin', linkedId: '' },
      { id: 'u2', username: 'kepala', passwordHash: kepalaHash, name: 'KH. Ahmad Syafi’i, M.Pd.I', role: 'kepala', linkedId: '' },
      { id: 'u3', username: 'ustaz', passwordHash: ustazHash, name: 'Ust. Muhammad Ridwan', role: 'ustaz', linkedId: 't1' },
      { id: 'u4', username: 'wali', passwordHash: waliHash, name: 'Ustazah Siti Aminah', role: 'wali', linkedId: 't2' },
      { id: 'u5', username: 'santri', passwordHash: santriHash, name: 'Ahmad Fauzi', role: 'santri', linkedId: 's1' },
    ],
    teachers: [
      { id: 't1', nip: '19880101', name: 'Ust. Muhammad Ridwan', specialty: 'Fiqih & Nahwu' },
      { id: 't2', nip: '19900412', name: 'Ustazah Siti Aminah', specialty: "Al-Qur'an & Tajwid" },
      { id: 't3', nip: '19850720', name: 'Ust. Abdul Karim', specialty: 'Hadis & Bahasa Arab' },
      { id: 't4', nip: '19920915', name: 'Ustazah Nur Hidayah', specialty: 'Akidah Akhlak & SKI' },
    ],
    classes: [
      { id: 'c1', name: 'VII-A (Ula)', level: 'Ula / MTs', waliId: 't2' },
      { id: 'c2', name: 'VIII-A (Wustho)', level: 'Wustho / MTs', waliId: 't1' },
      { id: 'c3', name: 'IX-A (Ulya)', level: 'Ulya / MA', waliId: 't3' },
    ],
    subjects: [
      { id: 'm1', code: 'QUR', name: "Al-Qur'an", kkm: 75 },
      { id: 'm2', code: 'TJW', name: 'Tajwid', kkm: 75 },
      { id: 'm3', code: 'FQH', name: 'Fiqih', kkm: 75 },
      { id: 'm4', code: 'AKD', name: 'Akidah Akhlak', kkm: 75 },
      { id: 'm5', code: 'HDS', name: 'Hadis', kkm: 75 },
      { id: 'm6', code: 'NHW', name: 'Nahwu', kkm: 70 },
      { id: 'm7', code: 'SRF', name: 'Sharaf', kkm: 70 },
      { id: 'm8', code: 'ARB', name: 'Bahasa Arab', kkm: 75 },
      { id: 'm9', code: 'SKI', name: 'Sejarah Islam', kkm: 75 },
      { id: 'm10', code: 'HFZ', name: "Hafalan Al-Qur'an", kkm: 80 },
    ],
    students: [
      { id: 's1', nis: '2026001', name: 'Ahmad Fauzi', birthPlace: 'Jember', birthDate: '2012-03-14', gender: 'L', address: 'Kalisat, Jember', parentName: 'H. Hasan Basri', classId: 'c1', status: 'Aktif', photo: '' },
      { id: 's2', nis: '2026002', name: 'Siti Aisyah', birthPlace: 'Bondowoso', birthDate: '2012-06-21', gender: 'P', address: 'Sukosari, Jember', parentName: 'Bpk. M. Yusuf', classId: 'c1', status: 'Aktif', photo: '' },
      { id: 's3', nis: '2026003', name: 'Muhammad Rizky', birthPlace: 'Jember', birthDate: '2011-01-10', gender: 'L', address: 'Ledokombo, Jember', parentName: 'Bpk. Abdullah', classId: 'c2', status: 'Aktif', photo: '' },
      { id: 's4', nis: '2026004', name: 'Fatimah Az-Zahra', birthPlace: 'Situbondo', birthDate: '2011-09-05', gender: 'P', address: 'Kalisat, Jember', parentName: 'Hj. Khadijah', classId: 'c2', status: 'Aktif', photo: '' },
      { id: 's5', nis: '2026005', name: 'Zainal Abidin', birthPlace: 'Jember', birthDate: '2010-11-28', gender: 'L', address: 'Sumberjambe, Jember', parentName: 'Bpk. Sulaiman', classId: 'c3', status: 'Aktif', photo: '' },
    ],
    grades: [
      { id: 's1_m1_Ganjil', studentId: 's1', subjectId: 'm1', semester: 'Ganjil', tugas: 88, harian: 90, uts: 86, uas: 92, praktik: 90, desc: "Sangat baik dalam membaca Al-Qur'an sesuai kaidah tajwid." },
      { id: 's1_m2_Ganjil', studentId: 's1', subjectId: 'm2', semester: 'Ganjil', tugas: 85, harian: 84, uts: 82, uas: 88, praktik: 86, desc: 'Baik dalam memahami hukum bacaan nun mati dan mim mati.' },
      { id: 's1_m3_Ganjil', studentId: 's1', subjectId: 'm3', semester: 'Ganjil', tugas: 90, harian: 88, uts: 85, uas: 89, praktik: 92, desc: 'Sangat baik dalam praktik wudhu dan tata cara shalat fardhu.' },
      { id: 's1_m4_Ganjil', studentId: 's1', subjectId: 'm4', semester: 'Ganjil', tugas: 92, harian: 90, uts: 88, uas: 94, praktik: 90, desc: 'Menunjukkan akhlak terpuji dalam keseharian di pondok.' },
      { id: 's1_m5_Ganjil', studentId: 's1', subjectId: 'm5', semester: 'Ganjil', tugas: 84, harian: 82, uts: 80, uas: 85, praktik: 84, desc: 'Baik dalam menghafal hadis pilihan tentang niat dan adab.' },
      { id: 's1_m6_Ganjil', studentId: 's1', subjectId: 'm6', semester: 'Ganjil', tugas: 78, harian: 80, uts: 76, uas: 82, praktik: 78, desc: 'Cukup baik dalam memahami i’rab dasar, perlu latihan rutin.' },
      { id: 's1_m7_Ganjil', studentId: 's1', subjectId: 'm7', semester: 'Ganjil', tugas: 80, harian: 79, uts: 78, uas: 81, praktik: 80, desc: 'Baik dalam tashrif istilahiy dasar fi’il tsulatsi mujarrad.' },
      { id: 's1_m8_Ganjil', studentId: 's1', subjectId: 'm8', semester: 'Ganjil', tugas: 86, harian: 85, uts: 82, uas: 88, praktik: 85, desc: 'Baik dalam muhadatsah dan kosakata bahasa Arab harian.' },
      { id: 's1_m9_Ganjil', studentId: 's1', subjectId: 'm9', semester: 'Ganjil', tugas: 88, harian: 86, uts: 84, uas: 90, praktik: 85, desc: 'Sangat baik dalam menceritakan sirah nabawiyah.' },
      { id: 's1_m10_Ganjil', studentId: 's1', subjectId: 'm10', semester: 'Ganjil', tugas: 90, harian: 92, uts: 88, uas: 92, praktik: 94, desc: 'Sangat baik dalam setoran hafalan Juz 30 dengan lancar.' },
      { id: 's2_m1_Ganjil', studentId: 's2', subjectId: 'm1', semester: 'Ganjil', tugas: 92, harian: 94, uts: 90, uas: 95, praktik: 93, desc: "Istimewa dalam makhraj dan kelancaran membaca Al-Qur'an." },
      { id: 's2_m3_Ganjil', studentId: 's2', subjectId: 'm3', semester: 'Ganjil', tugas: 86, harian: 85, uts: 84, uas: 88, praktik: 87, desc: 'Baik dalam penguasaan materi thaharah dan shalat.' },
      { id: 's3_m1_Ganjil', studentId: 's3', subjectId: 'm1', semester: 'Ganjil', tugas: 82, harian: 80, uts: 78, uas: 84, praktik: 82, desc: "Baik dalam bacaan Al-Qur'an, tingkatkan konsistensi mad." },
      { id: 's4_m3_Ganjil', studentId: 's4', subjectId: 'm3', semester: 'Ganjil', tugas: 90, harian: 91, uts: 89, uas: 92, praktik: 90, desc: 'Sangat baik dalam memahami bab muamalah dan zakat.' },
      { id: 's5_m6_Ganjil', studentId: 's5', subjectId: 'm6', semester: 'Ganjil', tugas: 85, harian: 84, uts: 82, uas: 86, praktik: 84, desc: 'Baik dalam analisis nahwu kitab kuning dasar.' },
    ],
    akhlak: [
      { id: 's1_Ganjil', studentId: 's1', semester: 'Ganjil', guru: 'A', ortu: 'A', jamaah: 'A', mengaji: 'B', rapi: 'A', sopan: 'A', tanggung: 'B', aktif: 'A' },
      { id: 's2_Ganjil', studentId: 's2', semester: 'Ganjil', guru: 'A', ortu: 'A', jamaah: 'A', mengaji: 'A', rapi: 'A', sopan: 'A', tanggung: 'A', aktif: 'A' },
    ],
    attendance: [
      { id: 's1_Ganjil', studentId: 's1', semester: 'Ganjil', sakit: 1, izin: 2, alpa: 0 },
      { id: 's2_Ganjil', studentId: 's2', semester: 'Ganjil', sakit: 0, izin: 1, alpa: 0 },
      { id: 's3_Ganjil', studentId: 's3', semester: 'Ganjil', sakit: 2, izin: 0, alpa: 1 },
    ],
    records: [
      { id: 'r1', studentId: 's1', type: 'Prestasi', desc: 'Juara 2 Lomba Tartil Al-Qur’an Antar Kamar', points: 20, date: '2026-10-12' },
      { id: 'r2', studentId: 's3', type: 'Pelanggaran', desc: 'Terlambat mengikuti shalat Subuh berjamaah', points: -10, date: '2026-11-03' },
      { id: 'r3', studentId: 's2', type: 'Prestasi', desc: 'Santri Terdisiplin Bulan Oktober', points: 25, date: '2026-11-01' },
    ],
    waliNotes: [
      { id: 's1_Ganjil', studentId: 's1', semester: 'Ganjil', note: 'Ahmad Fauzi menunjukkan perkembangan akademik dan akhlak yang sangat membanggakan. Pertahankan semangat mengaji dan tingkatkan ketelitian dalam pelajaran Nahwu.', decision: 'Naik Kelas / Lanjut Semester Berikutnya' },
      { id: 's2_Ganjil', studentId: 's2', semester: 'Ganjil', note: 'Siti Aisyah adalah santriwati yang rajin, santun, dan menjadi teladan bagi teman-temannya.', decision: 'Naik Kelas / Lanjut Semester Berikutnya' },
    ],
    announcements: [
      { id: 'a1', title: 'Jadwal UAS Semester Ganjil 2026/2027', body: 'Ujian Akhir Semester akan dilaksanakan mulai tanggal 7 s.d. 14 Desember 2026. Mohon seluruh santri mempersiapkan diri.', date: '2026-12-01' },
      { id: 'a2', title: 'Batas Akhir Input Nilai Ustaz/Ustazah', body: 'Dimohon seluruh dewan asatidz menyelesaikan input nilai dan akhlak sebelum 18 Desember 2026 untuk validasi Kepala Pondok.', date: '2026-12-05' },
    ],
    auditLog: [
      { id: 'l1', time: '2026-12-20 08:30', user: 'Administrator Sistem', action: 'Inisialisasi database E-Raport Semester Ganjil 2026/2027 di Firebase Firestore', createdAtMs: 1766219400000 },
      { id: 'l2', time: '2026-12-21 10:15', user: 'Ust. Muhammad Ridwan', action: 'Memperbarui nilai Fiqih santri Ahmad Fauzi', createdAtMs: 1766312100000 },
    ],
  };
}
