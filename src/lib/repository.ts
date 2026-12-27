import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  query,
  limit,
  orderBy,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  Account,
  Akhlak,
  Announcement,
  AppSettings,
  Attendance,
  AuditLog,
  ClassRoom,
  DatabaseSnapshot,
  DisciplineRecord,
  Grade,
  Student,
  Subject,
  Teacher,
  WaliNote,
} from './types';
import { buildSeedSnapshot } from './seedData';
import { REAL_CLASSES, REAL_STUDENTS, REAL_SUBJECTS, REAL_TEACHERS } from './realSantriData';
import { formatTimestampNow, makeId, sanitizeId } from './helpers';

const SETTINGS_DOC = doc(db, 'config', 'settings');

function clampNum(val: number, min: number, max: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

function clampStr(val: string | undefined | null, maxLen: number): string {
  return String(val ?? '').slice(0, maxLen);
}

export async function fetchAllData(activeUserId?: string | null): Promise<DatabaseSnapshot | null> {
  try {
    const settingsSnap = await getDoc(SETTINGS_DOC);
    if (!settingsSnap.exists()) {
      return null;
    }
    const settings = settingsSnap.data() as AppSettings;

    const [
      accountsSnap,
      teachersSnap,
      classesSnap,
      subjectsSnap,
      studentsSnap,
      gradesSnap,
      akhlakSnap,
      attendanceSnap,
      recordsSnap,
      waliNotesSnap,
      announcementsSnap,
      auditLogSnap,
    ] = await Promise.all([
      getDocs(query(collection(db, 'accounts'), limit(200))),
      getDocs(query(collection(db, 'teachers'), limit(200))),
      getDocs(query(collection(db, 'classes'), limit(100))),
      getDocs(query(collection(db, 'subjects'), limit(100))),
      getDocs(query(collection(db, 'students'), limit(500))),
      getDocs(query(collection(db, 'grades'), limit(2000))),
      getDocs(query(collection(db, 'akhlak'), limit(1000))),
      getDocs(query(collection(db, 'attendance'), limit(1000))),
      getDocs(query(collection(db, 'records'), limit(500))),
      getDocs(query(collection(db, 'waliNotes'), limit(1000))),
      getDocs(query(collection(db, 'announcements'), limit(100))),
      getDocs(query(collection(db, 'auditLog'), orderBy('createdAtMs', 'desc'), limit(100))),
    ]);

    return {
      settings,
      accounts: accountsSnap.docs.map((d) => d.data() as Account),
      teachers: teachersSnap.docs.map((d) => d.data() as Teacher),
      classes: classesSnap.docs.map((d) => d.data() as ClassRoom),
      subjects: subjectsSnap.docs.map((d) => d.data() as Subject),
      students: studentsSnap.docs.map((d) => d.data() as Student),
      grades: gradesSnap.docs.map((d) => d.data() as Grade),
      akhlak: akhlakSnap.docs.map((d) => d.data() as Akhlak),
      attendance: attendanceSnap.docs.map((d) => d.data() as Attendance),
      records: recordsSnap.docs
        .map((d) => d.data() as DisciplineRecord)
        .sort((a, b) => b.date.localeCompare(a.date)),
      waliNotes: waliNotesSnap.docs.map((d) => d.data() as WaliNote),
      announcements: announcementsSnap.docs
        .map((d) => d.data() as Announcement)
        .sort((a, b) => b.date.localeCompare(a.date)),
      auditLog: auditLogSnap.docs.map((d) => d.data() as AuditLog),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'database', activeUserId);
  }
}

const BATCH_CHUNK_SIZE = 400;

type BatchOp = { type: 'delete'; ref: ReturnType<typeof doc> } | { type: 'set'; ref: ReturnType<typeof doc>; data: Record<string, unknown> };

async function commitInChunks(ops: BatchOp[]): Promise<void> {
  for (let i = 0; i < ops.length; i += BATCH_CHUNK_SIZE) {
    const chunk = ops.slice(i, i + BATCH_CHUNK_SIZE);
    const batch = writeBatch(db);
    chunk.forEach((op) => {
      if (op.type === 'delete') {
        batch.delete(op.ref);
      } else {
        batch.set(op.ref, op.data);
      }
    });
    await batch.commit();
  }
}

function normAkhlak(val: unknown): 'A' | 'B' | 'C' {
  return val === 'A' || val === 'B' || val === 'C' ? val : 'B';
}

function normRole(val: unknown): Account['role'] {
  if (val === 'admin' || val === 'kepala' || val === 'ustaz' || val === 'wali' || val === 'santri') {
    return val;
  }
  return 'santri';
}

export async function seedDatabaseToFirestore(
  snapshotInput?: DatabaseSnapshot,
  wipeExisting = false
): Promise<DatabaseSnapshot> {
  const raw = snapshotInput || (await buildSeedSnapshot());
  const snapshot: DatabaseSnapshot = {
    settings: {
      schoolName: clampStr(raw.settings.schoolName, 150) || 'Pondok Pesantren Miftahul Ulum Kalisat',
      shortName: clampStr(raw.settings.shortName, 80) || 'PP Miftahul Ulum Kalisat',
      address: clampStr(raw.settings.address, 300) || '-',
      academicYear: clampStr(raw.settings.academicYear, 20) || '2026/2027',
      semester: raw.settings.semester === 'Genap' ? 'Genap' : 'Ganjil',
      headmaster: clampStr(raw.settings.headmaster, 120) || '-',
      raportLocked: Boolean(raw.settings.raportLocked),
      city: clampStr(raw.settings.city, 80) || 'Kalisat',
      initialized: true,
    },
    accounts: Array.isArray(raw.accounts) ? raw.accounts : [],
    teachers: Array.isArray(raw.teachers) ? raw.teachers : [],
    classes: Array.isArray(raw.classes) ? raw.classes : [],
    subjects: Array.isArray(raw.subjects) ? raw.subjects : [],
    students: Array.isArray(raw.students) ? raw.students : [],
    grades: Array.isArray(raw.grades) ? raw.grades : [],
    akhlak: Array.isArray(raw.akhlak) ? raw.akhlak : [],
    attendance: Array.isArray(raw.attendance) ? raw.attendance : [],
    records: Array.isArray(raw.records) ? raw.records : [],
    waliNotes: Array.isArray(raw.waliNotes) ? raw.waliNotes : [],
    announcements: Array.isArray(raw.announcements) ? raw.announcements : [],
    auditLog: Array.isArray(raw.auditLog) ? raw.auditLog : [],
  };

  try {
    if (wipeExisting) {
      const colNames = [
        'accounts',
        'teachers',
        'classes',
        'subjects',
        'students',
        'grades',
        'akhlak',
        'attendance',
        'records',
        'waliNotes',
        'announcements',
        'auditLog',
      ];
      for (const name of colNames) {
        while (true) {
          const snap = await getDocs(query(collection(db, name), limit(BATCH_CHUNK_SIZE)));
          if (snap.empty) break;
          await commitInChunks(snap.docs.map((d) => ({ type: 'delete', ref: d.ref })));
          if (snap.size < BATCH_CHUNK_SIZE) break;
        }
      }
    }

    const setOps: BatchOp[] = [];
    setOps.push({
      type: 'set',
      ref: SETTINGS_DOC,
      data: { ...snapshot.settings },
    });

    snapshot.accounts.forEach((a) => {
      const id = sanitizeId(a.id);
      setOps.push({
        type: 'set',
        ref: doc(db, 'accounts', id),
        data: {
          id,
          username: clampStr(a.username, 50),
          passwordHash: clampStr(a.passwordHash, 128),
          name: clampStr(a.name, 120),
          role: normRole(a.role),
          linkedId: clampStr(a.linkedId, 128),
        },
      });
    });

    snapshot.teachers.forEach((t) => {
      const id = sanitizeId(t.id);
      setOps.push({
        type: 'set',
        ref: doc(db, 'teachers', id),
        data: {
          id,
          nip: clampStr(t.nip, 40),
          name: clampStr(t.name, 120),
          specialty: clampStr(t.specialty, 150),
        },
      });
    });

    snapshot.classes.forEach((c) => {
      const id = sanitizeId(c.id);
      setOps.push({
        type: 'set',
        ref: doc(db, 'classes', id),
        data: {
          id,
          name: clampStr(c.name, 80),
          level: clampStr(c.level, 60),
          waliId: clampStr(c.waliId, 128),
        },
      });
    });

    snapshot.subjects.forEach((m) => {
      const id = sanitizeId(m.id);
      setOps.push({
        type: 'set',
        ref: doc(db, 'subjects', id),
        data: {
          id,
          code: clampStr(m.code, 16),
          name: clampStr(m.name, 100),
          kkm: clampNum(m.kkm, 0, 100),
        },
      });
    });

    snapshot.students.forEach((s) => {
      const id = sanitizeId(s.id);
      setOps.push({
        type: 'set',
        ref: doc(db, 'students', id),
        data: {
          id,
          nis: clampStr(s.nis, 32),
          name: clampStr(s.name, 120),
          birthPlace: clampStr(s.birthPlace, 80),
          birthDate: clampStr(s.birthDate, 20),
          gender: s.gender === 'P' ? 'P' : 'L',
          address: clampStr(s.address, 300),
          parentName: clampStr(s.parentName, 120),
          classId: clampStr(s.classId, 128),
          status: s.status === 'Lulus' || s.status === 'Pindah' ? s.status : 'Aktif',
          photo: clampStr(s.photo, 120000),
        },
      });
    });

    snapshot.grades.forEach((g) => {
      const id = sanitizeId(g.id);
      setOps.push({
        type: 'set',
        ref: doc(db, 'grades', id),
        data: {
          id,
          studentId: sanitizeId(g.studentId),
          subjectId: sanitizeId(g.subjectId),
          semester: g.semester === 'Genap' ? 'Genap' : 'Ganjil',
          tugas: clampNum(g.tugas, 0, 100),
          harian: clampNum(g.harian, 0, 100),
          uts: clampNum(g.uts, 0, 100),
          uas: clampNum(g.uas, 0, 100),
          praktik: clampNum(g.praktik, 0, 100),
          desc: clampStr(g.desc, 500),
        },
      });
    });

    snapshot.akhlak.forEach((a) => {
      const id = sanitizeId(a.id);
      setOps.push({
        type: 'set',
        ref: doc(db, 'akhlak', id),
        data: {
          id,
          studentId: sanitizeId(a.studentId),
          semester: a.semester === 'Genap' ? 'Genap' : 'Ganjil',
          guru: normAkhlak(a.guru),
          ortu: normAkhlak(a.ortu),
          jamaah: normAkhlak(a.jamaah),
          mengaji: normAkhlak(a.mengaji),
          rapi: normAkhlak(a.rapi),
          sopan: normAkhlak(a.sopan),
          tanggung: normAkhlak(a.tanggung),
          aktif: normAkhlak(a.aktif),
        },
      });
    });

    snapshot.attendance.forEach((att) => {
      const id = sanitizeId(att.id);
      setOps.push({
        type: 'set',
        ref: doc(db, 'attendance', id),
        data: {
          id,
          studentId: sanitizeId(att.studentId),
          semester: att.semester === 'Genap' ? 'Genap' : 'Ganjil',
          sakit: Math.round(clampNum(att.sakit, 0, 366)),
          izin: Math.round(clampNum(att.izin, 0, 366)),
          alpa: Math.round(clampNum(att.alpa, 0, 366)),
        },
      });
    });

    snapshot.records.forEach((r) => {
      const id = sanitizeId(r.id);
      setOps.push({
        type: 'set',
        ref: doc(db, 'records', id),
        data: {
          id,
          studentId: sanitizeId(r.studentId),
          type: r.type === 'Pelanggaran' ? 'Pelanggaran' : 'Prestasi',
          desc: clampStr(r.desc, 400),
          points: clampNum(r.points, -500, 500),
          date: clampStr(r.date, 20),
        },
      });
    });

    snapshot.waliNotes.forEach((wn) => {
      const id = sanitizeId(wn.id);
      setOps.push({
        type: 'set',
        ref: doc(db, 'waliNotes', id),
        data: {
          id,
          studentId: sanitizeId(wn.studentId),
          semester: wn.semester === 'Genap' ? 'Genap' : 'Ganjil',
          note: clampStr(wn.note, 1000),
          decision: clampStr(wn.decision, 200),
        },
      });
    });

    snapshot.announcements.forEach((ann) => {
      const id = sanitizeId(ann.id);
      setOps.push({
        type: 'set',
        ref: doc(db, 'announcements', id),
        data: {
          id,
          title: clampStr(ann.title, 160),
          body: clampStr(ann.body, 1500),
          date: clampStr(ann.date, 20),
        },
      });
    });

    snapshot.auditLog.forEach((log) => {
      const id = sanitizeId(log.id);
      setOps.push({
        type: 'set',
        ref: doc(db, 'auditLog', id),
        data: {
          id,
          time: clampStr(log.time, 32),
          user: clampStr(log.user, 120),
          action: clampStr(log.action, 300),
          createdAtMs: Number(log.createdAtMs) || Date.now(),
        },
      });
    });

    await commitInChunks(setOps);
    return snapshot;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'seed', 'bootstrap');
  }
}

export async function importRealRosterToFirestore(activeUserName: string): Promise<{
  teachers: Teacher[];
  classes: ClassRoom[];
  subjects: Subject[];
  students: Student[];
  log: AuditLog;
}> {
  const ops: BatchOp[] = [];
  REAL_TEACHERS.forEach((t) => {
    ops.push({ type: 'set', ref: doc(db, 'teachers', t.id), data: { ...t } });
  });
  REAL_CLASSES.forEach((c) => {
    ops.push({ type: 'set', ref: doc(db, 'classes', c.id), data: { ...c } });
  });
  REAL_SUBJECTS.forEach((m) => {
    ops.push({ type: 'set', ref: doc(db, 'subjects', m.id), data: { ...m } });
  });
  REAL_STUDENTS.forEach((s) => {
    ops.push({ type: 'set', ref: doc(db, 'students', s.id), data: { ...s } });
  });

  try {
    await commitInChunks(ops);
    const log = await addAuditLogEntry(
      activeUserName,
      `Mengimpor ${REAL_STUDENTS.length} data santri resmi & ${REAL_CLASSES.length} kelas dari dokumen PDF`
    );
    return {
      teachers: REAL_TEACHERS,
      classes: REAL_CLASSES,
      subjects: REAL_SUBJECTS,
      students: REAL_STUDENTS,
      log,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'students/import-real-roster', activeUserName);
  }
}

export async function importRealTeachersToFirestore(activeUserName: string): Promise<{
  teachers: Teacher[];
  log: AuditLog;
}> {
  const ops: BatchOp[] = REAL_TEACHERS.map((t) => ({
    type: 'set',
    ref: doc(db, 'teachers', sanitizeId(t.id)),
    data: {
      id: sanitizeId(t.id),
      nip: clampStr(t.nip, 40),
      name: clampStr(t.name, 120),
      specialty: clampStr(t.specialty, 150),
    },
  }));

  try {
    await commitInChunks(ops);
    const log = await addAuditLogEntry(
      activeUserName,
      `Mengimpor ${REAL_TEACHERS.length} data guru resmi (Awwaliyah & Wustho)`
    );
    return {
      teachers: REAL_TEACHERS,
      log,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'teachers/import-real-teachers', activeUserName);
  }
}

export async function importRealSubjectsToFirestore(activeUserName: string): Promise<{
  subjects: Subject[];
  log: AuditLog;
}> {
  const ops: BatchOp[] = REAL_SUBJECTS.map((m) => ({
    type: 'set',
    ref: doc(db, 'subjects', sanitizeId(m.id)),
    data: {
      id: sanitizeId(m.id),
      code: clampStr(m.code, 16),
      name: clampStr(m.name, 100),
      kkm: clampNum(m.kkm, 0, 100),
    },
  }));

  try {
    await commitInChunks(ops);
    const log = await addAuditLogEntry(
      activeUserName,
      `Mengimpor ${REAL_SUBJECTS.length} mata pelajaran resmi (Awwaliyah & Wustho)`
    );
    return {
      subjects: REAL_SUBJECTS,
      log,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'subjects/import-real-subjects', activeUserName);
  }
}

export async function addAuditLogEntry(userName: string, action: string): Promise<AuditLog> {
  const entry: AuditLog = {
    id: makeId('l'),
    time: formatTimestampNow(),
    user: clampStr(userName, 120),
    action: clampStr(action, 300),
    createdAtMs: Date.now(),
  };
  try {
    await setDoc(doc(db, 'auditLog', entry.id), entry);
    return entry;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `auditLog/${entry.id}`, userName);
  }
}

export async function saveSettingsDoc(settings: AppSettings, activeUserName: string): Promise<AuditLog> {
  const payload: AppSettings = {
    schoolName: clampStr(settings.schoolName, 150),
    shortName: clampStr(settings.shortName, 80),
    address: clampStr(settings.address, 300),
    academicYear: clampStr(settings.academicYear, 20),
    semester: settings.semester === 'Genap' ? 'Genap' : 'Ganjil',
    headmaster: clampStr(settings.headmaster, 120),
    raportLocked: Boolean(settings.raportLocked),
    city: clampStr(settings.city, 80),
    initialized: true,
  };
  try {
    await setDoc(SETTINGS_DOC, payload);
    return await addAuditLogEntry(activeUserName, 'Memperbarui pengaturan pondok & tahun ajaran');
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'config/settings', activeUserName);
  }
}

export async function toggleRaportLockDoc(nextLocked: boolean, activeUserName: string): Promise<AuditLog> {
  try {
    await updateDoc(SETTINGS_DOC, { raportLocked: Boolean(nextLocked) });
    return await addAuditLogEntry(
      activeUserName,
      nextLocked ? 'Mengunci & mengesahkan rapor' : 'Membuka kunci rapor'
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'config/settings', activeUserName);
  }
}

export async function saveStudentDoc(
  student: Student,
  isNew: boolean,
  activeUserName: string
): Promise<AuditLog> {
  const id = sanitizeId(student.id);
  const payload: Student = {
    id,
    nis: clampStr(student.nis, 32),
    name: clampStr(student.name, 120),
    birthPlace: clampStr(student.birthPlace, 80),
    birthDate: clampStr(student.birthDate, 20),
    gender: student.gender === 'P' ? 'P' : 'L',
    address: clampStr(student.address, 300),
    parentName: clampStr(student.parentName, 120),
    classId: clampStr(student.classId, 128),
    status: student.status === 'Lulus' || student.status === 'Pindah' ? student.status : 'Aktif',
    photo: clampStr(student.photo, 120000),
  };
  try {
    await setDoc(doc(db, 'students', id), payload);
    return await addAuditLogEntry(
      activeUserName,
      isNew ? `Menambah santri baru: ${payload.name}` : `Mengubah data santri: ${payload.name}`
    );
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, `students/${id}`, activeUserName);
  }
}

export async function deleteStudentDoc(student: Student, activeUserName: string): Promise<AuditLog> {
  try {
    await deleteDoc(doc(db, 'students', student.id));
    return await addAuditLogEntry(activeUserName, `Menghapus santri: ${student.name}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `students/${student.id}`, activeUserName);
  }
}

export async function saveClassDoc(cls: ClassRoom, isNew: boolean, activeUserName: string): Promise<AuditLog> {
  const id = sanitizeId(cls.id);
  const payload: ClassRoom = {
    id,
    name: clampStr(cls.name, 80),
    level: clampStr(cls.level, 60),
    waliId: clampStr(cls.waliId, 128),
  };
  try {
    await setDoc(doc(db, 'classes', id), payload);
    return await addAuditLogEntry(activeUserName, isNew ? `Menambah kelas: ${payload.name}` : `Mengubah kelas: ${payload.name}`);
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, `classes/${id}`, activeUserName);
  }
}

export async function deleteClassDoc(cls: ClassRoom, activeUserName: string): Promise<AuditLog> {
  try {
    await deleteDoc(doc(db, 'classes', cls.id));
    return await addAuditLogEntry(activeUserName, `Menghapus kelas: ${cls.name}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `classes/${cls.id}`, activeUserName);
  }
}

export async function saveTeacherDoc(teacher: Teacher, isNew: boolean, activeUserName: string): Promise<AuditLog> {
  const id = sanitizeId(teacher.id);
  const payload: Teacher = {
    id,
    nip: clampStr(teacher.nip, 40),
    name: clampStr(teacher.name, 120),
    specialty: clampStr(teacher.specialty, 150),
  };
  try {
    await setDoc(doc(db, 'teachers', id), payload);
    return await addAuditLogEntry(activeUserName, isNew ? `Menambah pengajar: ${payload.name}` : `Mengubah pengajar: ${payload.name}`);
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, `teachers/${id}`, activeUserName);
  }
}

export async function deleteTeacherDoc(teacher: Teacher, activeUserName: string): Promise<AuditLog> {
  try {
    await deleteDoc(doc(db, 'teachers', teacher.id));
    return await addAuditLogEntry(activeUserName, `Menghapus pengajar: ${teacher.name}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `teachers/${teacher.id}`, activeUserName);
  }
}

export async function saveSubjectDoc(subject: Subject, isNew: boolean, activeUserName: string): Promise<AuditLog> {
  const id = sanitizeId(subject.id);
  const payload: Subject = {
    id,
    code: clampStr(subject.code.toUpperCase(), 16),
    name: clampStr(subject.name, 100),
    kkm: clampNum(subject.kkm, 0, 100),
  };
  try {
    await setDoc(doc(db, 'subjects', id), payload);
    return await addAuditLogEntry(activeUserName, isNew ? `Menambah mata pelajaran: ${payload.name}` : `Mengubah mata pelajaran: ${payload.name}`);
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, `subjects/${id}`, activeUserName);
  }
}

export async function deleteSubjectDoc(subject: Subject, activeUserName: string): Promise<AuditLog> {
  try {
    await deleteDoc(doc(db, 'subjects', subject.id));
    return await addAuditLogEntry(activeUserName, `Menghapus mata pelajaran: ${subject.name}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `subjects/${subject.id}`, activeUserName);
  }
}

export async function saveGradeDoc(
  grade: Grade,
  studentName: string,
  subjectName: string,
  finalScore: number,
  activeUserName: string
): Promise<AuditLog> {
  const id = sanitizeId(grade.id);
  const payload: Grade = {
    id,
    studentId: sanitizeId(grade.studentId),
    subjectId: sanitizeId(grade.subjectId),
    semester: grade.semester === 'Genap' ? 'Genap' : 'Ganjil',
    tugas: clampNum(grade.tugas, 0, 100),
    harian: clampNum(grade.harian, 0, 100),
    uts: clampNum(grade.uts, 0, 100),
    uas: clampNum(grade.uas, 0, 100),
    praktik: clampNum(grade.praktik, 0, 100),
    desc: clampStr(grade.desc, 500),
  };
  try {
    await setDoc(doc(db, 'grades', id), payload);
    return await addAuditLogEntry(activeUserName, `Input nilai ${subjectName} untuk ${studentName} (Akhir: ${finalScore})`);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `grades/${id}`, activeUserName);
  }
}

export async function saveAkhlakDoc(akhlak: Akhlak, studentName: string, activeUserName: string): Promise<AuditLog> {
  const id = sanitizeId(akhlak.id);
  const payload: Akhlak = {
    id,
    studentId: sanitizeId(akhlak.studentId),
    semester: akhlak.semester === 'Genap' ? 'Genap' : 'Ganjil',
    guru: normAkhlak(akhlak.guru),
    ortu: normAkhlak(akhlak.ortu),
    jamaah: normAkhlak(akhlak.jamaah),
    mengaji: normAkhlak(akhlak.mengaji),
    rapi: normAkhlak(akhlak.rapi),
    sopan: normAkhlak(akhlak.sopan),
    tanggung: normAkhlak(akhlak.tanggung),
    aktif: normAkhlak(akhlak.aktif),
  };
  try {
    await setDoc(doc(db, 'akhlak', id), payload);
    return await addAuditLogEntry(activeUserName, `Memperbarui nilai akhlak ${studentName}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `akhlak/${id}`, activeUserName);
  }
}

export async function saveAttendanceDoc(
  att: Attendance,
  studentName: string,
  activeUserName: string
): Promise<AuditLog> {
  const id = sanitizeId(att.id);
  const payload: Attendance = {
    id,
    studentId: sanitizeId(att.studentId),
    semester: att.semester === 'Genap' ? 'Genap' : 'Ganjil',
    sakit: Math.round(clampNum(att.sakit, 0, 366)),
    izin: Math.round(clampNum(att.izin, 0, 366)),
    alpa: Math.round(clampNum(att.alpa, 0, 366)),
  };
  try {
    await setDoc(doc(db, 'attendance', id), payload);
    return await addAuditLogEntry(activeUserName, `Memperbarui kehadiran ${studentName}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `attendance/${id}`, activeUserName);
  }
}

export async function saveRecordDoc(record: DisciplineRecord, activeUserName: string): Promise<AuditLog> {
  const id = sanitizeId(record.id);
  const payload: DisciplineRecord = {
    id,
    studentId: sanitizeId(record.studentId),
    type: record.type === 'Pelanggaran' ? 'Pelanggaran' : 'Prestasi',
    desc: clampStr(record.desc, 400),
    points: clampNum(record.points, -500, 500),
    date: clampStr(record.date, 20),
  };
  try {
    await setDoc(doc(db, 'records', id), payload);
    return await addAuditLogEntry(activeUserName, `Menambah catatan ${payload.type}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `records/${id}`, activeUserName);
  }
}

export async function deleteRecordDoc(recordId: string, activeUserName: string): Promise<AuditLog> {
  try {
    await deleteDoc(doc(db, 'records', recordId));
    return await addAuditLogEntry(activeUserName, 'Menghapus catatan poin kedisiplinan');
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `records/${recordId}`, activeUserName);
  }
}

export async function saveWaliNoteDoc(wn: WaliNote, studentName: string, activeUserName: string): Promise<AuditLog> {
  const id = sanitizeId(wn.id);
  const payload: WaliNote = {
    id,
    studentId: sanitizeId(wn.studentId),
    semester: wn.semester === 'Genap' ? 'Genap' : 'Ganjil',
    note: clampStr(wn.note, 1000),
    decision: clampStr(wn.decision, 200),
  };
  try {
    await setDoc(doc(db, 'waliNotes', id), payload);
    return await addAuditLogEntry(activeUserName, `Memperbarui catatan wali kelas untuk ${studentName}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `waliNotes/${id}`, activeUserName);
  }
}

export async function saveAnnouncementDoc(ann: Announcement, activeUserName: string): Promise<AuditLog> {
  const id = sanitizeId(ann.id);
  const payload: Announcement = {
    id,
    title: clampStr(ann.title, 160),
    body: clampStr(ann.body, 1500),
    date: clampStr(ann.date, 20),
  };
  try {
    await setDoc(doc(db, 'announcements', id), payload);
    return await addAuditLogEntry(activeUserName, `Menambah pengumuman: ${payload.title}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `announcements/${id}`, activeUserName);
  }
}

export async function deleteAnnouncementDoc(id: string, activeUserName: string): Promise<AuditLog> {
  try {
    await deleteDoc(doc(db, 'announcements', id));
    return await addAuditLogEntry(activeUserName, 'Menghapus pengumuman pondok');
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `announcements/${id}`, activeUserName);
  }
}

export async function saveAccountDoc(account: Account, isNew: boolean, activeUserName: string): Promise<AuditLog> {
  const id = sanitizeId(account.id);
  const payload: Account = {
    id,
    username: clampStr(account.username.trim().toLowerCase(), 50),
    passwordHash: clampStr(account.passwordHash, 128),
    name: clampStr(account.name, 120),
    role: account.role,
    linkedId: clampStr(account.linkedId, 128),
  };
  try {
    await setDoc(doc(db, 'accounts', id), payload);
    return await addAuditLogEntry(
      activeUserName,
      isNew ? `Menambah akun pengguna: ${payload.username}` : `Memperbarui akun pengguna: ${payload.username}`
    );
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, `accounts/${id}`, activeUserName);
  }
}

export async function deleteAccountDoc(account: Account, activeUserName: string): Promise<AuditLog> {
  try {
    await deleteDoc(doc(db, 'accounts', account.id));
    return await addAuditLogEntry(activeUserName, `Menghapus akun pengguna: ${account.username}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `accounts/${account.id}`, activeUserName);
  }
}
