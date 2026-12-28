import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bell,
  BookOpen,
  ClipboardCheck,
  Heart,
  LayoutDashboard,
  Lock,
  LockOpen,
  LogOut,
  Menu,
  Printer,
  School,
  Settings,
  Table2,
  Users,
} from 'lucide-react';
import {
  Account,
  Akhlak,
  Announcement,
  AppSettings,
  Attendance,
  ClassRoom,
  DatabaseSnapshot,
  DisciplineRecord,
  Grade,
  Student,
  Subject,
  Teacher,
  UserRole,
  ViewId,
  WaliNote,
} from './lib/types';
import { getInitials, getRoleLabel, makeId } from './lib/helpers';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { ADMIN_GOOGLE_EMAIL, auth, testFirestoreConnection } from './lib/firebase';
import {
  deleteAccountDoc,
  deleteAnnouncementDoc,
  deleteClassDoc,
  deleteRecordDoc,
  deleteStudentDoc,
  deleteSubjectDoc,
  deleteTeacherDoc,
  fetchAllData,
  importRealRosterToFirestore,
  importRealSubjectsToFirestore,
  importRealTeachersToFirestore,
  saveAccountDoc,
  saveAkhlakDoc,
  saveAnnouncementDoc,
  saveAttendanceDoc,
  saveClassDoc,
  saveGradeDoc,
  saveRecordDoc,
  saveSettingsDoc,
  saveStudentDoc,
  saveSubjectDoc,
  saveTeacherDoc,
  saveWaliNoteDoc,
  seedDatabaseToFirestore,
  toggleRaportLockDoc,
} from './lib/repository';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastContainer, ToastItem } from './components/Toast';
import { ConfirmDialog } from './components/ConfirmDialog';
import { Modal } from './components/Modal';
import { SplashScreen } from './components/SplashScreen';
import { LoginView } from './views/LoginView';
import { DashboardView } from './views/DashboardView';
import { StudentsView } from './views/StudentsView';
import { ClassesView } from './views/ClassesView';
import { GradesView } from './views/GradesView';
import { LegerView } from './views/LegerView';
import { AkhlakView } from './views/AkhlakView';
import { AttendanceView } from './views/AttendanceView';
import { RaportView } from './views/RaportView';
import { SettingsView } from './views/SettingsView';

const NAV_ITEMS: {
  id: ViewId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
}[] = [
  { id: 'dashboard', label: 'Dashboard Utama', icon: LayoutDashboard, roles: ['admin', 'kepala', 'ustaz', 'wali', 'santri'] },
  { id: 'students', label: 'Data Santri', icon: Users, roles: ['admin', 'kepala', 'wali'] },
  { id: 'classes', label: 'Kelas, Pengajar & Mapel', icon: School, roles: ['admin', 'kepala'] },
  { id: 'grades', label: 'Penilaian Akademik', icon: BookOpen, roles: ['admin', 'kepala', 'ustaz', 'wali'] },
  { id: 'leger', label: 'Rekap Leger Nilai', icon: Table2, roles: ['admin', 'kepala', 'ustaz', 'wali'] },
  { id: 'akhlak', label: 'Akhlak & Kedisiplinan', icon: Heart, roles: ['admin', 'kepala', 'ustaz', 'wali'] },
  { id: 'attendance', label: 'Kehadiran & Poin', icon: ClipboardCheck, roles: ['admin', 'kepala', 'ustaz', 'wali', 'santri'] },
  { id: 'raport', label: 'Cetak E-Raport (PDF)', icon: Printer, roles: ['admin', 'kepala', 'ustaz', 'wali', 'santri'] },
  { id: 'settings', label: 'Pengaturan & Database', icon: Settings, roles: ['admin', 'kepala'] },
];

const SESSION_KEY = 'eraport_ppmu_session_user_id';

function ERaportApp() {
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [db, setDb] = useState<DatabaseSnapshot | null>(null);
  const [needsBootstrap, setNeedsBootstrap] = useState(false);
  const [bootstrapping, setBootstrapping] = useState(false);

  const [currentUser, setCurrentUser] = useState<Account | null>(null);
  const [splashMinDone, setSplashMinDone] = useState(false);
  const [splashVisible, setSplashVisible] = useState(true);
  const [currentView, setCurrentView] = useState<ViewId>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [annPopupOpen, setAnnPopupOpen] = useState(false);

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    message: string;
    loading?: boolean;
    onConfirm: () => Promise<void> | void;
  }>({ open: false, title: '', message: '', onConfirm: () => {} });

  const addToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const currentUserRef = useRef<Account | null>(null);
  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  const waitForInitialAuth = useCallback(
    () =>
      new Promise<typeof auth.currentUser>((resolve) => {
        const unsub = onAuthStateChanged(auth, (user) => {
          unsub();
          resolve(user);
        });
      }),
    []
  );

  const loadDataFromFirestore = useCallback(
    async (silent = false, verifySession = false) => {
      if (!silent) setLoading(true);
      try {
        const [online, initialAuthUser] = await Promise.all([
          testFirestoreConnection(),
          verifySession ? waitForInitialAuth() : Promise.resolve(auth.currentUser),
        ]);
        setOffline(!online);
        const snapshot = await fetchAllData(currentUserRef.current?.id || initialAuthUser?.uid || null);
        if (!snapshot) {
          setDb(null);
          setNeedsBootstrap(true);
        } else {
          setDb(snapshot);
          setNeedsBootstrap(false);
          const savedUid = sessionStorage.getItem(SESSION_KEY);
          if (savedUid && !currentUserRef.current) {
            const restored = snapshot.accounts.find((a) => a.id === savedUid);
            if (!restored) {
              sessionStorage.removeItem(SESSION_KEY);
            } else {
              setCurrentUser(restored);
            }
          }
        }
      } catch (err) {
        addToast('Gagal memuat data dari Firebase Firestore.', 'error');
        console.error(err);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [addToast, waitForInitialAuth]
  );

  useEffect(() => {
    void loadDataFromFirestore(false, true);
  }, [loadDataFromFirestore]);

  useEffect(() => {
    const timer = window.setTimeout(() => setSplashMinDone(true), 2100);
    return () => window.clearTimeout(timer);
  }, []);

  const splashExiting = splashMinDone && !loading;

  useEffect(() => {
    if (!splashExiting) return;
    const timer = window.setTimeout(() => setSplashVisible(false), 500);
    return () => window.clearTimeout(timer);
  }, [splashExiting]);

  async function handleBootstrap(): Promise<Account[] | null> {
    setBootstrapping(true);
    try {
      const seeded = await seedDatabaseToFirestore(undefined, false);
      setDb(seeded);
      setNeedsBootstrap(false);
      addToast('Data awal berhasil disiapkan di Firebase Firestore.');
      return seeded.accounts;
    } catch (err) {
      console.error(err);
      addToast('Gagal menginisialisasi Firebase Firestore.', 'error');
      return null;
    } finally {
      setBootstrapping(false);
    }
  }

  function handleLoginSuccess(user: Account) {
    setCurrentUser(user);
    sessionStorage.setItem(SESSION_KEY, user.id);
    setCurrentView('dashboard');
    addToast(`Selamat datang, ${user.name}!`);
  }

  function requestLogout() {
    setConfirmState({
      open: true,
      title: 'Keluar Aplikasi',
      message: 'Apakah Anda yakin ingin keluar dari sesi ini?',
      onConfirm: async () => {
        sessionStorage.removeItem(SESSION_KEY);
        if (auth.currentUser) {
          try {
            await signOut(auth);
          } catch {
            // ignore signOut failure during logout cleanup
          }
        }
        setCurrentUser(null);
        setConfirmState((prev) => ({ ...prev, open: false }));
      },
    });
  }



  async function handleToggleLock() {
    if (!db || !currentUser) return;
    const next = !db.settings.raportLocked;
    try {
      const log = await toggleRaportLockDoc(next, currentUser.name);
      setDb((prev) =>
        prev
          ? {
              ...prev,
              settings: { ...prev.settings, raportLocked: next },
              auditLog: [log, ...prev.auditLog].slice(0, 100),
            }
          : prev
      );
      addToast(next ? 'Rapor berhasil disahkan & dikunci.' : 'Kunci rapor dibuka.', 'info');
    } catch {
      addToast('Gagal memperbarui status kunci rapor.', 'error');
    }
  }

  async function handleSaveSettings(nextSettings: AppSettings) {
    if (!currentUser) return;
    try {
      const log = await saveSettingsDoc(nextSettings, currentUser.name);
      setDb((prev) =>
        prev ? { ...prev, settings: nextSettings, auditLog: [log, ...prev.auditLog].slice(0, 100) } : prev
      );
      addToast('Pengaturan pondok disimpan ke Firebase.');
    } catch {
      addToast('Gagal menyimpan pengaturan.', 'error');
    }
  }

  async function handleAddAnnouncement(title: string, body: string) {
    if (!currentUser) return;
    const ann: Announcement = {
      id: makeId('a'),
      title,
      body,
      date: new Date().toISOString().slice(0, 10),
    };
    try {
      const log = await saveAnnouncementDoc(ann, currentUser.name);
      setDb((prev) =>
        prev
          ? {
              ...prev,
              announcements: [ann, ...prev.announcements],
              auditLog: [log, ...prev.auditLog].slice(0, 100),
            }
          : prev
      );
      addToast('Pengumuman berhasil ditambahkan.');
    } catch (err) {
      addToast('Gagal menyimpan pengumuman ke Firebase.', 'error');
      throw err;
    }
  }

  function handleDeleteAnnouncement(ann: Announcement) {
    if (!currentUser) return;
    setConfirmState({
      open: true,
      title: 'Hapus Pengumuman',
      message: `Hapus pengumuman "${ann.title}"?`,
      onConfirm: async () => {
        setConfirmState((p) => ({ ...p, loading: true }));
        try {
          const log = await deleteAnnouncementDoc(ann.id, currentUser.name);
          setDb((prev) =>
            prev
              ? {
                  ...prev,
                  announcements: prev.announcements.filter((a) => a.id !== ann.id),
                  auditLog: [log, ...prev.auditLog].slice(0, 100),
                }
              : prev
          );
          addToast('Pengumuman dihapus.', 'info');
        } catch {
          addToast('Gagal menghapus pengumuman.', 'error');
        } finally {
          setConfirmState((p) => ({ ...p, open: false, loading: false }));
        }
      },
    });
  }

  async function handleSaveStudent(student: Student, isNew: boolean) {
    if (!currentUser) return;
    try {
      const log = await saveStudentDoc(student, isNew, currentUser.name);
      setDb((prev) => {
        if (!prev) return prev;
        const students = isNew
          ? [...prev.students, student]
          : prev.students.map((s) => (s.id === student.id ? student : s));
        return { ...prev, students, auditLog: [log, ...prev.auditLog].slice(0, 100) };
      });
      addToast('Data santri berhasil disimpan ke Firebase.');
    } catch (err) {
      addToast('Gagal menyimpan data santri ke Firebase.', 'error');
      throw err;
    }
  }

  function handleDeleteStudent(student: Student) {
    if (!currentUser) return;
    setConfirmState({
      open: true,
      title: 'Hapus Santri',
      message: `Hapus data santri ${student.name}?`,
      onConfirm: async () => {
        setConfirmState((p) => ({ ...p, loading: true }));
        try {
          const log = await deleteStudentDoc(student, currentUser.name);
          setDb((prev) =>
            prev
              ? {
                  ...prev,
                  students: prev.students.filter((s) => s.id !== student.id),
                  auditLog: [log, ...prev.auditLog].slice(0, 100),
                }
              : prev
          );
          addToast('Data santri dihapus.', 'info');
        } catch {
          addToast('Gagal menghapus data santri.', 'error');
        } finally {
          setConfirmState((p) => ({ ...p, open: false, loading: false }));
        }
      },
    });
  }

  async function handleSaveClass(cls: ClassRoom, isNew: boolean) {
    if (!currentUser) return;
    try {
      const log = await saveClassDoc(cls, isNew, currentUser.name);
      setDb((prev) =>
        prev
          ? {
              ...prev,
              classes: isNew ? [...prev.classes, cls] : prev.classes.map((c) => (c.id === cls.id ? cls : c)),
              auditLog: [log, ...prev.auditLog].slice(0, 100),
            }
          : prev
      );
      addToast('Data kelas disimpan.');
    } catch (err) {
      addToast('Gagal menyimpan data kelas.', 'error');
      throw err;
    }
  }

  function handleDeleteClass(cls: ClassRoom) {
    if (!currentUser) return;
    setConfirmState({
      open: true,
      title: 'Hapus Kelas',
      message: `Yakin hapus kelas ${cls.name}?`,
      onConfirm: async () => {
        setConfirmState((p) => ({ ...p, loading: true }));
        try {
          const log = await deleteClassDoc(cls, currentUser.name);
          setDb((prev) =>
            prev
              ? {
                  ...prev,
                  classes: prev.classes.filter((c) => c.id !== cls.id),
                  auditLog: [log, ...prev.auditLog].slice(0, 100),
                }
              : prev
          );
          addToast('Kelas dihapus.', 'info');
        } catch {
          addToast('Gagal menghapus kelas.', 'error');
        } finally {
          setConfirmState((p) => ({ ...p, open: false, loading: false }));
        }
      },
    });
  }

  async function handleSaveTeacher(teacher: Teacher, isNew: boolean) {
    if (!currentUser) return;
    try {
      const log = await saveTeacherDoc(teacher, isNew, currentUser.name);
      setDb((prev) =>
        prev
          ? {
              ...prev,
              teachers: isNew ? [...prev.teachers, teacher] : prev.teachers.map((t) => (t.id === teacher.id ? teacher : t)),
              auditLog: [log, ...prev.auditLog].slice(0, 100),
            }
          : prev
      );
      addToast('Data pengajar disimpan.');
    } catch (err) {
      addToast('Gagal menyimpan data pengajar.', 'error');
      throw err;
    }
  }

  function handleDeleteTeacher(teacher: Teacher) {
    if (!currentUser) return;
    setConfirmState({
      open: true,
      title: 'Hapus Pengajar',
      message: `Yakin hapus pengajar ${teacher.name}?`,
      onConfirm: async () => {
        setConfirmState((p) => ({ ...p, loading: true }));
        try {
          const log = await deleteTeacherDoc(teacher, currentUser.name);
          setDb((prev) =>
            prev
              ? {
                  ...prev,
                  teachers: prev.teachers.filter((t) => t.id !== teacher.id),
                  auditLog: [log, ...prev.auditLog].slice(0, 100),
                }
              : prev
          );
          addToast('Pengajar dihapus.', 'info');
        } catch {
          addToast('Gagal menghapus data pengajar.', 'error');
        } finally {
          setConfirmState((p) => ({ ...p, open: false, loading: false }));
        }
      },
    });
  }

  async function handleSaveSubject(subject: Subject, isNew: boolean) {
    if (!currentUser) return;
    try {
      const log = await saveSubjectDoc(subject, isNew, currentUser.name);
      setDb((prev) =>
        prev
          ? {
              ...prev,
              subjects: isNew ? [...prev.subjects, subject] : prev.subjects.map((m) => (m.id === subject.id ? subject : m)),
              auditLog: [log, ...prev.auditLog].slice(0, 100),
            }
          : prev
      );
      addToast('Mata pelajaran disimpan.');
    } catch (err) {
      addToast('Gagal menyimpan mata pelajaran.', 'error');
      throw err;
    }
  }

  function handleDeleteSubject(subject: Subject) {
    if (!currentUser) return;
    setConfirmState({
      open: true,
      title: 'Hapus Mata Pelajaran',
      message: `Yakin hapus mata pelajaran ${subject.name}?`,
      onConfirm: async () => {
        setConfirmState((p) => ({ ...p, loading: true }));
        try {
          const log = await deleteSubjectDoc(subject, currentUser.name);
          setDb((prev) =>
            prev
              ? {
                  ...prev,
                  subjects: prev.subjects.filter((m) => m.id !== subject.id),
                  auditLog: [log, ...prev.auditLog].slice(0, 100),
                }
              : prev
          );
          addToast('Mata pelajaran dihapus.', 'info');
        } catch {
          addToast('Gagal menghapus mata pelajaran.', 'error');
        } finally {
          setConfirmState((p) => ({ ...p, open: false, loading: false }));
        }
      },
    });
  }

  async function handleSaveGrade(grade: Grade, studentName: string, subjectName: string, finalScore: number) {
    if (!currentUser) return;
    try {
      const log = await saveGradeDoc(grade, studentName, subjectName, finalScore, currentUser.name);
      setDb((prev) => {
        if (!prev) return prev;
        const idx = prev.grades.findIndex((g) => g.id === grade.id);
        const grades = idx >= 0 ? prev.grades.map((g) => (g.id === grade.id ? grade : g)) : [...prev.grades, grade];
        return { ...prev, grades, auditLog: [log, ...prev.auditLog].slice(0, 100) };
      });
      addToast(`Nilai ${studentName} disimpan (${finalScore}).`);
    } catch (err) {
      addToast('Gagal menyimpan nilai ke Firebase.', 'error');
      throw err;
    }
  }

  async function handleSaveAkhlak(akhlak: Akhlak, studentName: string) {
    if (!currentUser) return;
    try {
      const log = await saveAkhlakDoc(akhlak, studentName, currentUser.name);
      setDb((prev) => {
        if (!prev) return prev;
        const idx = prev.akhlak.findIndex((a) => a.id === akhlak.id);
        const list = idx >= 0 ? prev.akhlak.map((a) => (a.id === akhlak.id ? akhlak : a)) : [...prev.akhlak, akhlak];
        return { ...prev, akhlak: list, auditLog: [log, ...prev.auditLog].slice(0, 100) };
      });
      addToast('Penilaian akhlak disimpan.');
    } catch (err) {
      addToast('Gagal menyimpan penilaian akhlak.', 'error');
      throw err;
    }
  }

  async function handleSaveAttendance(att: Attendance, studentName: string) {
    if (!currentUser) return;
    try {
      const log = await saveAttendanceDoc(att, studentName, currentUser.name);
      setDb((prev) => {
        if (!prev) return prev;
        const idx = prev.attendance.findIndex((a) => a.id === att.id);
        const list = idx >= 0 ? prev.attendance.map((a) => (a.id === att.id ? att : a)) : [...prev.attendance, att];
        return { ...prev, attendance: list, auditLog: [log, ...prev.auditLog].slice(0, 100) };
      });
      addToast('Data kehadiran disimpan.');
    } catch (err) {
      addToast('Gagal menyimpan data kehadiran.', 'error');
      throw err;
    }
  }

  async function handleSaveRecord(record: DisciplineRecord) {
    if (!currentUser) return;
    try {
      const log = await saveRecordDoc(record, currentUser.name);
      setDb((prev) =>
        prev
          ? { ...prev, records: [record, ...prev.records], auditLog: [log, ...prev.auditLog].slice(0, 100) }
          : prev
      );
      addToast('Catatan kedisiplinan ditambahkan.');
    } catch (err) {
      addToast('Gagal menambahkan catatan kedisiplinan.', 'error');
      throw err;
    }
  }

  function handleDeleteRecord(recordId: string) {
    if (!currentUser) return;
    void deleteRecordDoc(recordId, currentUser.name)
      .then((log) => {
        setDb((prev) =>
          prev
            ? {
                ...prev,
                records: prev.records.filter((r) => r.id !== recordId),
                auditLog: [log, ...prev.auditLog].slice(0, 100),
              }
            : prev
        );
        addToast('Catatan poin dihapus.', 'info');
      })
      .catch(() => {
        addToast('Gagal menghapus catatan poin.', 'error');
      });
  }

  async function handleSaveWaliNote(wn: WaliNote, studentName: string) {
    if (!currentUser) return;
    try {
      const log = await saveWaliNoteDoc(wn, studentName, currentUser.name);
      setDb((prev) => {
        if (!prev) return prev;
        const idx = prev.waliNotes.findIndex((w) => w.id === wn.id);
        const list = idx >= 0 ? prev.waliNotes.map((w) => (w.id === wn.id ? wn : w)) : [...prev.waliNotes, wn];
        return { ...prev, waliNotes: list, auditLog: [log, ...prev.auditLog].slice(0, 100) };
      });
      addToast('Catatan wali kelas disimpan.');
    } catch (err) {
      addToast('Gagal menyimpan catatan wali kelas.', 'error');
      throw err;
    }
  }

  async function handleSaveAccount(account: Account, isNew: boolean) {
    if (!currentUser) return;
    try {
      const log = await saveAccountDoc(account, isNew, currentUser.name);
      setDb((prev) =>
        prev
          ? {
              ...prev,
              accounts: isNew ? [...prev.accounts, account] : prev.accounts.map((a) => (a.id === account.id ? account : a)),
              auditLog: [log, ...prev.auditLog].slice(0, 100),
            }
          : prev
      );
      if (!isNew && currentUser.id === account.id) {
        setCurrentUser(account);
      }
      addToast('Akun pengguna berhasil disimpan.');
    } catch (err) {
      addToast('Gagal menyimpan akun pengguna.', 'error');
      throw err;
    }
  }

  function handleDeleteAccount(account: Account) {
    if (!currentUser) return;
    setConfirmState({
      open: true,
      title: 'Hapus Akun',
      message: `Hapus akun username "${account.username}"?`,
      onConfirm: async () => {
        setConfirmState((p) => ({ ...p, loading: true }));
        try {
          const log = await deleteAccountDoc(account, currentUser.name);
          setDb((prev) =>
            prev
              ? {
                  ...prev,
                  accounts: prev.accounts.filter((a) => a.id !== account.id),
                  auditLog: [log, ...prev.auditLog].slice(0, 100),
                }
              : prev
          );
          addToast('Akun pengguna dihapus.', 'info');
        } catch {
          addToast('Gagal menghapus akun pengguna.', 'error');
        } finally {
          setConfirmState((p) => ({ ...p, open: false, loading: false }));
        }
      },
    });
  }

  function resolveRefreshedUser(accounts: Account[], prevUser: Account | null): Account | null {
    const authEmail = auth.currentUser?.email?.trim().toLowerCase() || '';
    if (prevUser?.role === 'admin' && auth.currentUser?.emailVerified && authEmail === ADMIN_GOOGLE_EMAIL.toLowerCase()) {
      return (
        accounts.find((a) => a.role === 'admin') || {
          id: 'u1',
          username: 'admin',
          passwordHash: '',
          name: auth.currentUser.displayName || prevUser.name,
          role: 'admin',
          linkedId: '',
        }
      );
    }
    return prevUser ? accounts.find((a) => a.id === prevUser.id) || null : null;
  }

  async function handleRestoreSnapshot(snapshot: DatabaseSnapshot) {
    setLoading(true);
    try {
      const restored = await seedDatabaseToFirestore(snapshot, true);
      setDb(restored);
      const nextUser = resolveRefreshedUser(restored.accounts, currentUser);
      setCurrentUser(nextUser);
      if (nextUser) {
        sessionStorage.setItem(SESSION_KEY, nextUser.id);
      } else {
        sessionStorage.removeItem(SESSION_KEY);
      }
      addToast('Database berhasil dipulihkan ke Firebase.');
      setCurrentView('dashboard');
    } catch {
      addToast('Gagal memulihkan database.', 'error');
    } finally {
      setLoading(false);
    }
  }

  function handleResetDatabase() {
    setConfirmState({
      open: true,
      title: 'Reset Database Firebase',
      message: 'Seluruh data di Firebase Firestore akan dikembalikan ke data contoh awal. Lanjutkan?',
      onConfirm: async () => {
        setConfirmState((p) => ({ ...p, loading: true }));
        try {
          const seeded = await seedDatabaseToFirestore(undefined, true);
          setDb(seeded);
          const refreshedUser = resolveRefreshedUser(seeded.accounts, currentUser);
          setCurrentUser(refreshedUser);
          if (refreshedUser) {
            sessionStorage.setItem(SESSION_KEY, refreshedUser.id);
          } else {
            sessionStorage.removeItem(SESSION_KEY);
          }
          addToast('Database berhasil dikembalikan ke awal.', 'info');
          setCurrentView('dashboard');
        } catch {
          addToast('Gagal mereset database Firebase.', 'error');
        } finally {
          setConfirmState((p) => ({ ...p, open: false, loading: false }));
        }
      },
    });
  }

  async function handleImportRealRoster() {
    if (!currentUser) return;
    try {
      const result = await importRealRosterToFirestore(currentUser.name);
      setDb((prev) => {
        if (!prev) return prev;
        const mergeById = <T extends { id: string }>(existing: T[], incoming: T[]) => {
          const map = new Map<string, T>();
          existing.forEach((item) => map.set(item.id, item));
          incoming.forEach((item) => map.set(item.id, item));
          return Array.from(map.values());
        };
        return {
          ...prev,
          teachers: mergeById(prev.teachers, result.teachers),
          classes: mergeById(prev.classes, result.classes),
          subjects: mergeById(prev.subjects, result.subjects),
          students: mergeById(prev.students, result.students),
          auditLog: [result.log, ...prev.auditLog].slice(0, 100),
        };
      });
      addToast(`${result.students.length} data santri dan ${result.classes.length} kelas berhasil dimuat.`);
    } catch (err) {
      addToast('Gagal mengimpor data santri ke database.', 'error');
      throw err;
    }
  }

  async function handleImportRealTeachers() {
    if (!currentUser) return;
    try {
      const result = await importRealTeachersToFirestore(currentUser.name);
      setDb((prev) => {
        if (!prev) return prev;
        const map = new Map<string, Teacher>();
        prev.teachers.forEach((t) => map.set(t.id, t));
        result.teachers.forEach((t) => map.set(t.id, t));
        return {
          ...prev,
          teachers: Array.from(map.values()),
          auditLog: [result.log, ...prev.auditLog].slice(0, 100),
        };
      });
      addToast(`${result.teachers.length} data guru resmi berhasil dimuat.`);
    } catch (err) {
      addToast('Gagal mengimpor data guru ke database.', 'error');
      throw err;
    }
  }

  async function handleImportRealSubjects() {
    if (!currentUser) return;
    try {
      const result = await importRealSubjectsToFirestore(currentUser.name);
      setDb((prev) => {
        if (!prev) return prev;
        const map = new Map<string, Subject>();
        prev.subjects.forEach((m) => map.set(m.id, m));
        result.subjects.forEach((m) => map.set(m.id, m));
        return {
          ...prev,
          subjects: Array.from(map.values()),
          auditLog: [result.log, ...prev.auditLog].slice(0, 100),
        };
      });
      addToast(`${result.subjects.length} mata pelajaran resmi berhasil dimuat.`);
    } catch (err) {
      addToast('Gagal mengimpor mata pelajaran ke database.', 'error');
      throw err;
    }
  }

  const content =
    loading && !db ? null : !currentUser || !db ? (
      <LoginView
        accounts={db?.accounts || []}
        needsBootstrap={needsBootstrap}
        bootstrapping={bootstrapping}
        offline={offline}
        onBootstrap={handleBootstrap}
        onLoginSuccess={handleLoginSuccess}
      />
    ) : (() => {
      const allowedNav = NAV_ITEMS.filter((item) => item.roles.includes(currentUser.role));
      const safeView = allowedNav.some((item) => item.id === currentView) ? currentView : allowedNav[0].id;
      const activeNav = allowedNav.find((item) => item.id === safeView) || allowedNav[0];
      return (
        <div className="flex min-h-screen bg-[#f4f6f5]">
          <ConfirmDialog
            open={confirmState.open}
            title={confirmState.title}
            message={confirmState.message}
            loading={confirmState.loading}
            onCancel={() => setConfirmState((prev) => ({ ...prev, open: false }))}
            onConfirm={() => void confirmState.onConfirm()}
          />

      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden no-print"
        />
      )}

      <aside
        className={`no-print fixed left-0 top-0 z-40 flex h-screen w-64 shrink-0 flex-col bg-[#042f24] text-white transition-transform duration-200 lg:sticky lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center gap-3 border-b border-emerald-900/80 px-4 py-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/60 bg-amber-400/15 text-amber-300">
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3c-2.5 2-4 4.5-4 7h8c0-2.5-1.5-5-4-7Z" />
              <path d="M4 21V11a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v10" />
              <path d="M9 21v-5a3 3 0 0 1 6 0v5" />
              <path d="M2 21h20" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="truncate font-display text-sm font-bold text-amber-300">E-Raport Digital</div>
            <div className="truncate text-[11px] text-emerald-200/85">PP Miftahul Ulum Kalisat</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {allowedNav.map((item) => {
            const Icon = item.icon;
            const active = currentView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setCurrentView(item.id);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition ${
                  active
                    ? 'bg-[#065f46] text-white'
                    : 'text-emerald-100/85 hover:bg-emerald-900/60 hover:text-white'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-amber-300' : 'text-emerald-300/80'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-emerald-900/80 bg-[#03251c] p-3">
          <div className="mb-2.5 flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-400 text-xs font-bold text-[#042f24]">
              {getInitials(currentUser.name)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-semibold text-white">{currentUser.name}</div>
              <div className="truncate text-[11px] text-amber-300/90">{getRoleLabel(currentUser.role)}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={requestLogout}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-red-600/20 py-2 text-xs font-medium text-red-100 transition hover:bg-red-600 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            Keluar
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu navigasi"
              className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h2 className="truncate font-display text-base font-bold text-slate-900 sm:text-lg">
                {activeNav.label}
              </h2>
              <p className="truncate text-xs text-slate-500">
                Tahun Ajaran {db.settings.academicYear} · Semester {db.settings.semester}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <span className={`hidden items-center gap-1.5 text-xs font-semibold sm:inline-flex ${
              db.settings.raportLocked ? 'text-amber-800' : 'text-emerald-800'
            }`}>
              {db.settings.raportLocked ? <Lock className="h-3.5 w-3.5" /> : <LockOpen className="h-3.5 w-3.5" />}
              {db.settings.raportLocked ? 'Rapor Terkunci' : 'Periode Input Aktif'}
            </span>
            <button
              type="button"
              onClick={() => setAnnPopupOpen(true)}
              aria-label="Lihat pengumuman pondok"
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-700 transition hover:bg-slate-50"
            >
              <Bell className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="print-container mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          {safeView === 'dashboard' && (
            <DashboardView
              db={db}
              currentUser={currentUser}
              onNavigate={setCurrentView}
              onToggleLock={handleToggleLock}
              onAddAnnouncement={handleAddAnnouncement}
              onDeleteAnnouncement={handleDeleteAnnouncement}
              onImportRealRoster={handleImportRealRoster}
            />
          )}
          {safeView === 'students' && (
            <StudentsView
              db={db}
              currentUser={currentUser}
              onSaveStudent={handleSaveStudent}
              onDeleteStudent={handleDeleteStudent}
              onImportRealRoster={handleImportRealRoster}
              onToast={addToast}
            />
          )}
          {safeView === 'classes' && (
            <ClassesView
              db={db}
              currentUser={currentUser}
              onSaveClass={handleSaveClass}
              onDeleteClass={handleDeleteClass}
              onSaveTeacher={handleSaveTeacher}
              onDeleteTeacher={handleDeleteTeacher}
              onSaveSubject={handleSaveSubject}
              onDeleteSubject={handleDeleteSubject}
              onImportRealTeachers={handleImportRealTeachers}
              onImportRealSubjects={handleImportRealSubjects}
            />
          )}
          {safeView === 'grades' && <GradesView db={db} currentUser={currentUser} onSaveGrade={handleSaveGrade} />}
          {safeView === 'leger' && <LegerView db={db} currentUser={currentUser} onToast={addToast} />}
          {safeView === 'akhlak' && <AkhlakView db={db} currentUser={currentUser} onSaveAkhlak={handleSaveAkhlak} />}
          {safeView === 'attendance' && (
            <AttendanceView
              db={db}
              currentUser={currentUser}
              onSaveAttendance={handleSaveAttendance}
              onSaveRecord={handleSaveRecord}
              onDeleteRecord={handleDeleteRecord}
            />
          )}
          {safeView === 'raport' && (
            <RaportView db={db} currentUser={currentUser} onSaveWaliNote={handleSaveWaliNote} />
          )}
          {safeView === 'settings' && (
            <SettingsView
              db={db}
              currentUser={currentUser}
              onSaveSettings={handleSaveSettings}
              onToggleLock={handleToggleLock}
              onRefresh={async () => {
                await loadDataFromFirestore(true);
                addToast('Data disinkronkan dari Firebase.');
              }}
              onRestore={handleRestoreSnapshot}
              onReset={handleResetDatabase}
              onSaveAccount={handleSaveAccount}
              onDeleteAccount={handleDeleteAccount}
              onToast={addToast}
            />
          )}
        </main>

        <footer className="no-print border-t border-slate-200 bg-white px-6 py-3 text-center text-xs text-slate-400">
          © 2026 E-Raport {db.settings.schoolName}
        </footer>
      </div>

      <Modal open={annPopupOpen} title="Pengumuman Pondok Pesantren" onClose={() => setAnnPopupOpen(false)} maxWidthClass="max-w-lg">
        {db.announcements.length === 0 ? (
          <p className="text-sm text-slate-500">Tidak ada pengumuman.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {db.announcements.map((a) => (
              <div key={a.id} className="py-3 first:pt-0 last:pb-0">
                <h4 className="font-display text-sm font-bold text-slate-900">{a.title}</h4>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{a.body}</p>
                <p className="mt-1 font-mono text-[11px] text-slate-400">{a.date}</p>
              </div>
            ))}
          </div>
        )}
      </Modal>
        </div>
      );
    })();

  return (
    <>
      <ToastContainer toasts={toasts} />
      {content}
      {splashVisible && (
        <SplashScreen
          exiting={splashExiting}
          ready={!loading}
          schoolName={db?.settings.schoolName || 'Pondok Pesantren Miftahul Ulum Kalisat'}
          onSkip={() => {
            setSplashMinDone(true);
            setSplashVisible(false);
          }}
        />
      )}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ERaportApp />
    </ErrorBoundary>
  );
}
