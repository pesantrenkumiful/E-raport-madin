const PASSWORD_SALT = 'PPMU_KALISAT_ERAPORT_2026_';

export async function hashPassword(plain: string): Promise<string> {
  const input = `${PASSWORD_SALT}${plain}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoder = new TextEncoder();
    const data = encoder.encode(input);
    const buffer = await crypto.subtle.digest('SHA-256', data);
    const bytes = Array.from(new Uint8Array(buffer));
    return bytes.map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback deterministic hash for non-HTTPS local contexts
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_');
  return cleaned.slice(0, 128) || 'id';
}

export function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return sanitizeId(`${prefix}${Date.now()}_${rand}`);
}

export const SEMESTER_EFFECTIVE_DAYS = 120;

export function calcAttendancePercent(
  att?: { sakit?: number; izin?: number; alpa?: number },
  totalDays: number = SEMESTER_EFFECTIVE_DAYS
): number {
  const safeTotal = Math.max(1, Number(totalDays) || SEMESTER_EFFECTIVE_DAYS);
  const sakit = Math.max(0, Number(att?.sakit) || 0);
  const izin = Math.max(0, Number(att?.izin) || 0);
  const alpa = Math.max(0, Number(att?.alpa) || 0);
  const absent = sakit + izin + alpa;
  const pct = ((safeTotal - absent) / safeTotal) * 100;
  return Math.max(0, Math.min(100, Math.round(pct * 10) / 10));
}

export function calcFinalScore(
  g?: {
    tugas?: number;
    harian?: number;
    uts: number;
    uas: number;
    praktik?: number;
  },
  attendancePercent?: number
): number {
  if (!g) return 0;
  const n = (v: number | undefined) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  const kehadiran = attendancePercent !== undefined ? n(attendancePercent) : n(g.harian);
  return Math.round((kehadiran * 0.25 + n(g.uts) * 0.25 + n(g.uas) * 0.5) * 10) / 10;
}

export function getPredicate(score: number): {
  p: 'A' | 'B' | 'C' | 'D';
  label: string;
  textClass: string;
  bgClass: string;
} {
  if (score >= 90) {
    return { p: 'A', label: 'Sangat Baik', textClass: 'text-emerald-800', bgClass: 'bg-emerald-50 border-emerald-200' };
  }
  if (score >= 80) {
    return { p: 'B', label: 'Baik', textClass: 'text-sky-800', bgClass: 'bg-sky-50 border-sky-200' };
  }
  if (score >= 70) {
    return { p: 'C', label: 'Cukup', textClass: 'text-amber-800', bgClass: 'bg-amber-50 border-amber-200' };
  }
  return { p: 'D', label: 'Perlu Bimbingan', textClass: 'text-red-800', bgClass: 'bg-red-50 border-red-200' };
}

export function autoDesc(subjectName: string, score: number): string {
  if (score >= 90) {
    return `Menunjukkan penguasaan yang sangat baik dan istimewa pada mata pelajaran ${subjectName}.`;
  }
  if (score >= 80) {
    return `Menunjukkan penguasaan yang baik dalam memahami materi ${subjectName}.`;
  }
  if (score >= 70) {
    return `Cukup menguasai materi dasar ${subjectName}, disarankan meningkatkan latihan.`;
  }
  return `Perlu pendampingan dan bimbingan lebih lanjut dalam memahami materi ${subjectName}.`;
}

export function getRoleLabel(role: string): string {
  const map: Record<string, string> = {
    admin: 'Administrator',
    kepala: 'Kepala Pondok',
    ustaz: 'Ustaz / Ustazah',
    wali: 'Wali Kelas',
    santri: 'Santri / Wali',
  };
  return map[role] || role;
}

export function getWaliClass(
  user: { role: string; linkedId?: string; name?: string },
  classes: { id: string; name: string; level: string; waliId: string }[],
  teachers: { id: string; name: string }[]
) {
  if (user.role !== 'wali') return null;
  if (user.linkedId) {
    const byId = classes.find((c) => c.waliId === user.linkedId);
    if (byId) return byId;
  }
  const cleanName = (user.name || '').trim().toLowerCase();
  if (cleanName) {
    const teacher = teachers.find((t) => t.name.trim().toLowerCase() === cleanName);
    if (teacher) {
      return classes.find((c) => c.waliId === teacher.id) || null;
    }
  }
  return null;
}

export function getInitials(name: string): string {
  return (
    (name || 'S')
      .trim()
      .split(/\s+/)
      .map((w) => w[0] || '')
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'S'
  );
}

export function formatTimestampNow(): string {
  const now = new Date();
  const pad = (v: number) => String(v).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

export function compressImageFile(file: File, maxSize = 200, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = (ev) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak valid.'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas tidak tersedia.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const result = canvas.toDataURL('image/jpeg', quality);
        if (result.length > 115000) {
          reject(new Error('Ukuran gambar terlalu besar setelah dikompres.'));
          return;
        }
        resolve(result);
      };
      img.src = String(ev.target?.result || '');
    };
    reader.readAsDataURL(file);
  });
}
