export type UserRole = 'admin' | 'kepala' | 'ustaz' | 'wali' | 'santri';
export type Semester = 'Ganjil' | 'Genap';
export type Gender = 'L' | 'P';
export type StudentStatus = 'Aktif' | 'Lulus' | 'Pindah';
export type AkhlakGrade = 'A' | 'B' | 'C';
export type RecordType = 'Prestasi' | 'Pelanggaran';

export interface AppSettings {
  schoolName: string;
  shortName: string;
  address: string;
  academicYear: string;
  semester: Semester;
  headmaster: string;
  raportLocked: boolean;
  city: string;
  initialized: boolean;
}

export interface Account {
  id: string;
  username: string;
  passwordHash: string;
  name: string;
  role: UserRole;
  linkedId: string;
}

export interface Teacher {
  id: string;
  nip: string;
  name: string;
  specialty: string;
}

export interface ClassRoom {
  id: string;
  name: string;
  level: string;
  waliId: string;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  kkm: number;
}

export interface Student {
  id: string;
  nis: string;
  name: string;
  birthPlace: string;
  birthDate: string;
  gender: Gender;
  address: string;
  parentName: string;
  classId: string;
  status: StudentStatus;
  photo: string;
}

export interface Grade {
  id: string;
  studentId: string;
  subjectId: string;
  semester: Semester;
  tugas: number;
  harian: number;
  uts: number;
  uas: number;
  praktik: number;
  desc: string;
}

export interface Akhlak {
  id: string;
  studentId: string;
  semester: Semester;
  guru: AkhlakGrade;
  ortu: AkhlakGrade;
  jamaah: AkhlakGrade;
  mengaji: AkhlakGrade;
  rapi: AkhlakGrade;
  sopan: AkhlakGrade;
  tanggung: AkhlakGrade;
  aktif: AkhlakGrade;
}

export interface Attendance {
  id: string;
  studentId: string;
  semester: Semester;
  sakit: number;
  izin: number;
  alpa: number;
}

export interface DisciplineRecord {
  id: string;
  studentId: string;
  type: RecordType;
  desc: string;
  points: number;
  date: string;
}

export interface WaliNote {
  id: string;
  studentId: string;
  semester: Semester;
  note: string;
  decision: string;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  date: string;
}

export interface AuditLog {
  id: string;
  time: string;
  user: string;
  action: string;
  createdAtMs: number;
}

export type ViewId =
  | 'dashboard'
  | 'students'
  | 'classes'
  | 'grades'
  | 'leger'
  | 'akhlak'
  | 'attendance'
  | 'raport'
  | 'settings';

export interface DatabaseSnapshot {
  settings: AppSettings;
  accounts: Account[];
  teachers: Teacher[];
  classes: ClassRoom[];
  subjects: Subject[];
  students: Student[];
  grades: Grade[];
  akhlak: Akhlak[];
  attendance: Attendance[];
  records: DisciplineRecord[];
  waliNotes: WaliNote[];
  announcements: Announcement[];
  auditLog: AuditLog[];
}
