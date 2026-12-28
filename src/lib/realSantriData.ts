import { ClassRoom, Student, Subject, Teacher } from './types';
import { sanitizeId } from './helpers';

export const REAL_TEACHERS: Teacher[] = [
  // Tingkat Wustho (14 orang; K. Ahmad Fauzan juga mengajar di Awwaliyah)
  { id: 't_ws_01', nip: 'WS-01', name: 'K. Mohammad Salim', specialty: 'Hadist (Wustho)' },
  { id: 't_ws_02', nip: 'WS-02', name: 'K. Abdus Salam', specialty: 'Nahwu III (Wustho)' },
  { id: 't_ws_03', nip: 'WS-03', name: 'K. Hanif Abrori', specialty: 'Tarikh (Wustho)' },
  { id: 't_ws_04', nip: 'WS-04', name: 'K. Achmat Afandi, S.H.I.', specialty: 'Fiqh Mawarits (Wustho)' },
  { id: 't_aw_02', nip: 'AW-02 / WS-05', name: 'K. Ahmad Fauzan', specialty: 'Nahwu III (Awwaliyah), Nahwu I (Wustho)' },
  { id: 't_ws_06', nip: 'WS-06', name: 'K. Abdul Basit, S.H.', specialty: 'Ushul Fiqh, Munadhoroh Fiqh (Wustho)' },
  { id: 't_ws_07', nip: 'WS-07', name: 'K. M. Itqon Syauqi, S.Th.I', specialty: 'Ushul Fiqh (Wustho)' },
  { id: 't_ws_08', nip: 'WS-08', name: 'K. A. Badrus Solihin, M.A.', specialty: 'Balaghah (Wustho)' },
  { id: 't_ws_09', nip: 'WS-09', name: 'Dr. KH. Moh. Isomuddin, M.Pd.', specialty: 'Tafsir (Wustho)' },
  { id: 't_ws_10', nip: 'WS-10', name: 'K. Hilmun Nashoh, M.E.', specialty: 'Fiqh (Wustho)' },
  { id: 't_mustain', nip: 'WS-11', name: "Ust. Musta'in", specialty: 'Hadist (Wustho)' },
  { id: 't_ws_12', nip: 'WS-12', name: 'Ust. Mustofa', specialty: 'Hadist (Wustho)' },
  { id: 't_ws_13', nip: 'WS-13', name: 'Ust. Amiruddin, S.Ag.', specialty: 'Nahwu II (Wustho)' },
  { id: 't_ws_14', nip: 'WS-14', name: 'Ust. Syamsul Anam', specialty: 'Tarikh (Wustho)' },

  // Tingkat Awwaliyah (22 orang lainnya; total unik = 36 guru)
  { id: 't_aw_01', nip: 'AW-01', name: 'K. Ali Mansur', specialty: 'Shorrof III (Awwaliyah)' },
  { id: 't_aw_03', nip: 'AW-03', name: 'K. Mohammad Fahmi, S.Pd.', specialty: 'Tauhid-Akhlak (Awwaliyah)' },
  { id: 't_aw_04', nip: 'AW-04', name: 'K. Hotibul Umam, S.H.', specialty: 'Tajwid I (Awwaliyah)' },
  { id: 't_aw_05', nip: 'AW-05', name: 'Ust. M. Ikrom Jailani, S.Hum.', specialty: "Fiqh III, Al-Qur'an II (Awwaliyah)" },
  { id: 't_aw_06', nip: 'AW-06', name: 'Ust. Ahmad Sofyan Lutfiyanto', specialty: 'Fiqh II (Awwaliyah)' },
  { id: 't_aw_07', nip: 'AW-07', name: 'Ust. Ikbal Ghozali, S.Hum.', specialty: 'Shorrof I (Awwaliyah)' },
  { id: 't_aw_08', nip: 'AW-08', name: 'Ust. Aang Salman Alfarisi', specialty: 'Fiqh II (Awwaliyah)' },
  { id: 't_aw_09', nip: 'AW-09', name: 'Ust. Irfan Efendi', specialty: 'Tauhid-Akhlak (Awwaliyah)' },
  { id: 't_aw_10', nip: 'AW-10', name: 'Ust. Moch. Salman Alfarisi, S.Hum.', specialty: 'Fiqh III (Awwaliyah)' },
  { id: 't_aw_11', nip: 'AW-11', name: 'Ust. Muhammad Rival Wahyudi', specialty: 'Fiqh I (Awwaliyah)' },
  { id: 't_aw_12', nip: 'AW-12', name: 'Ust. Aza Helmi Latif, S.Pd.', specialty: 'Shorrof II (Awwaliyah)' },
  { id: 't_aw_13', nip: 'AW-13', name: 'Ust. Mustaqim Siddiq', specialty: "Al-Qur'an II (Awwaliyah)" },
  { id: 't_aw_14', nip: 'AW-14', name: 'Ust. Miftahul Hasan BS', specialty: 'Nahwu II (Awwaliyah)' },
  { id: 't_aw_15', nip: 'AW-15', name: 'Ust. Abdullah Yusriel Amri', specialty: 'Fiqh I (Awwaliyah)' },
  { id: 't_aw_16', nip: 'AW-16', name: 'Ust. M. Hisyam Hidayatullah', specialty: "Al-Qur'an I (Awwaliyah)" },
  { id: 't_aw_17', nip: 'AW-17', name: 'Ust. Rafi Raesa Hafsah', specialty: 'Nahwu II (Awwaliyah)' },
  { id: 't_aw_18', nip: 'AW-18', name: 'Ust. Moch. Rafif Maulana Ibrohim', specialty: "Al-Qur'an (Awwaliyah)" },
  { id: 't_aw_19', nip: 'AW-19', name: 'Ust. M. Alfin Firdaus', specialty: 'Shorrof II (Awwaliyah)' },
  { id: 't_aw_20', nip: 'AW-20', name: 'Ust. Deni Mualana', specialty: 'Shorrof I (Awwaliyah)' },
  { id: 't_aw_21', nip: 'AW-21', name: 'Ust. M. Fakhri Fadhli', specialty: "Al-Qur'an III (Awwaliyah)" },
  { id: 't_aw_22', nip: 'AW-22', name: 'Ust. Saiful Bahri', specialty: 'Tajwid I (Awwaliyah)' },
  { id: 't_aw_23', nip: 'AW-23', name: 'Ust. Muhammad Rifal Azizi', specialty: "Al-Qur'an III (Awwaliyah)" },
];

export const REAL_CLASSES: ClassRoom[] = [
  { id: 'c_1a_aww', name: '1A Awwaliyah Putra', level: 'Awwaliyah', waliId: '' },
  { id: 'c_1b_aww', name: '1B Awwaliyah', level: 'Awwaliyah', waliId: '' },
  { id: 'c_2a_aww', name: '2A Awwaliyah', level: 'Awwaliyah', waliId: '' },
  { id: 'c_2b_aww', name: '2B Awwaliyah', level: 'Awwaliyah', waliId: '' },
  { id: 'c_3a_aww', name: '3A Awwaliyah', level: 'Awwaliyah', waliId: '' },
  { id: 'c_3b_aww', name: '3B Awwaliyah', level: 'Awwaliyah', waliId: '' },
  { id: 'c_1_wus', name: '1 Wustho', level: 'Wustho', waliId: '' },
  { id: 'c_2_wus', name: '2 Wustho', level: 'Wustho', waliId: 't_mustain' },
  { id: 'c_3_wus', name: '3 Wustho', level: 'Wustho', waliId: '' },
];

export const REAL_SUBJECTS: Subject[] = [
  { id: 'm_hds', code: 'HDS', name: 'Hadist', kkm: 70 },
  { id: 'm_fqh', code: 'FQH', name: 'Fiqh', kkm: 70 },
  { id: 'm_fqhp', code: 'FQHP', name: 'Fiqh Praktek', kkm: 70 },
  { id: 'm_fqhm', code: 'FQHM', name: 'Fiqh Mawarits', kkm: 70 },
  { id: 'm_ufqh', code: 'UFQH', name: 'Ushul Fiqh', kkm: 70 },
  { id: 'm_mfqh', code: 'MFQH', name: 'Munadhoroh Fiqh', kkm: 70 },
  { id: 'm_nhw', code: 'NHW', name: 'Nahwu', kkm: 70 },
  { id: 'm_shrf', code: 'SHRF', name: 'Shorrof', kkm: 70 },
  { id: 'm_alq', code: 'ALQ', name: "Al-Qur'an", kkm: 70 },
  { id: 'm_tjw', code: 'TJW', name: 'Tajwid', kkm: 70 },
  { id: 'm_bta', code: 'BTA', name: 'BTA', kkm: 70 },
  { id: 'm_thd', code: 'THD', name: 'Tauhid-Akhlak', kkm: 70 },
  { id: 'm_tfs', code: 'TFS', name: 'Tafsir', kkm: 70 },
  { id: 'm_trk', code: 'TRK', name: 'Tarikh', kkm: 70 },
  { id: 'm_blg', code: 'BLG', name: 'Balaghah', kkm: 70 },
];

// Pemetaan resmi mata pelajaran sesuai Jadwal Ujian Awwaliyah & Wustho 2026/2027
export const CLASS_SUBJECT_IDS: Record<string, string[]> = {
  c_1a_aww: ['m_fqh', 'm_tjw', 'm_alq', 'm_shrf', 'm_thd'],
  c_1b_aww: ['m_alq', 'm_fqh', 'm_thd', 'm_shrf', 'm_tjw'],
  c_2a_aww: ['m_fqh', 'm_alq', 'm_shrf', 'm_nhw', 'm_fqhp', 'm_bta'],
  c_2b_aww: ['m_nhw', 'm_shrf', 'm_alq', 'm_fqh', 'm_fqhp', 'm_bta'],
  c_3a_aww: ['m_fqh', 'm_nhw', 'm_alq', 'm_fqhp', 'm_shrf', 'm_bta'],
  c_3b_aww: ['m_fqh', 'm_nhw', 'm_alq', 'm_fqhp', 'm_shrf', 'm_bta'],
  c_1_wus: ['m_tfs', 'm_fqhm', 'm_fqh', 'm_hds', 'm_nhw', 'm_trk'],
  c_2_wus: ['m_ufqh', 'm_blg', 'm_nhw', 'm_mfqh', 'm_trk', 'm_hds'],
  c_3_wus: ['m_blg', 'm_ufqh', 'm_hds', 'm_mfqh', 'm_nhw', 'm_trk'],
};

const REAL_SUBJECT_NAME_BY_ID = new Map<string, string>(
  REAL_SUBJECTS.map((m) => [m.id, m.name.toLowerCase()])
);

function resolveScheduleClassKey(cls?: ClassRoom | null): string | null {
  if (!cls) return null;
  if (CLASS_SUBJECT_IDS[cls.id]) return cls.id;
  const name = (cls.name || '').toLowerCase().replace(/\s+/g, '');
  const level = (cls.level || '').toLowerCase();
  if (name.includes('1a') && (name.includes('aww') || level.includes('aww'))) return 'c_1a_aww';
  if (name.includes('1b') && (name.includes('aww') || level.includes('aww'))) return 'c_1b_aww';
  if (name.includes('2a') && (name.includes('aww') || level.includes('aww'))) return 'c_2a_aww';
  if (name.includes('2b') && (name.includes('aww') || level.includes('aww'))) return 'c_2b_aww';
  if (name.includes('3a') && (name.includes('aww') || level.includes('aww'))) return 'c_3a_aww';
  if (name.includes('3b') && (name.includes('aww') || level.includes('aww'))) return 'c_3b_aww';
  if ((name.includes('1wus') || name === '1' || name.startsWith('iwus')) && (name.includes('wus') || level.includes('wus'))) return 'c_1_wus';
  if ((name.includes('2wus') || name === '2' || name.startsWith('iiwus')) && (name.includes('wus') || level.includes('wus'))) return 'c_2_wus';
  if ((name.includes('3wus') || name === '3' || name.startsWith('iiiwus')) && (name.includes('wus') || level.includes('wus'))) return 'c_3_wus';
  return null;
}

export function getSubjectsForClass(
  cls: ClassRoom | null | undefined,
  allSubjects: Subject[],
  extraSubjectIds?: Set<string>
): Subject[] {
  const key = resolveScheduleClassKey(cls);
  if (!key) return allSubjects;

  const targetIds = CLASS_SUBJECT_IDS[key];
  const byId = new Map(allSubjects.map((m) => [m.id, m]));
  const byName = new Map(allSubjects.map((m) => [m.name.trim().toLowerCase(), m]));
  const result: Subject[] = [];
  const usedIds = new Set<string>();

  for (const tid of targetIds) {
    const found =
      byId.get(tid) || byName.get(REAL_SUBJECT_NAME_BY_ID.get(tid) || '');
    if (found && !usedIds.has(found.id)) {
      result.push(found);
      usedIds.add(found.id);
    }
  }

  if (extraSubjectIds && extraSubjectIds.size > 0) {
    for (const m of allSubjects) {
      if (extraSubjectIds.has(m.id) && !usedIds.has(m.id)) {
        result.push(m);
        usedIds.add(m.id);
      }
    }
  }

  return result.length > 0 ? result : allSubjects;
}

type RawRosterEntry = [nis: string, name: string];

const ROSTER_BY_CLASS: { classId: string; entries: RawRosterEntry[] }[] = [
  {
    classId: 'c_1a_aww',
    entries: [
      ['25726', 'ABIZAR ARDYONA ALGIFRI'],
      ['25826', 'ACHMAD NABIL ALBAR SANUSI'],
      ['25926', 'AHMAD SIDQI ARROSID'],
      ['26026', 'AHMAD YAZID TAUFIQUR RAHMAN'],
      ['26126', 'AUGI FITRA YUGA'],
      ['26226', 'IKHWANUL MUSTHOFA AL BAHRONI'],
      ['26326', 'M. YUSUF ABDILLAH'],
      ['26426', 'MOCH. FACHRI IRSYADUL IBAD AZMIL'],
      ['26526', 'MOH. ALFI FARIH'],
      ['26626', 'MOHAMMAD ROSI MAULANA'],
      ['26726', 'MUHAMMAD ADIFIL AFGAL ABRORI'],
      ['26826', 'MUHAMMAD AFANDI FIRDAUS'],
      ['26926', 'MUHAMMAD ALFIAN KAMALI'],
      ['27026', 'MUHAMMAD ALIF ZAKI MAULANA'],
      ['27126', 'MUHAMMAD FIKRIH RAMDANI'],
      ['27226', 'MUHAMMAD IRFAN ALI MUNIR'],
      ['27326', 'MUHAMMAD RADITYA MIRZA'],
      ['27426', 'MUHAMMAD REZA MIFTAHUL R'],
      ['27526', 'MUHAMMAD SURYA DARMA ALI'],
      ['27626', 'NUAIM HARIFAISYI DAROMI'],
      ['27726', 'MUHAMAD KHOIRIL ANWAR'],
      ['27826', 'SULTON AULIYA'],
      ['27926', 'MUHAMMAD WIDAD HUSEIN'],
      ['28026', 'MUHAMMAD BIRRU EL ALIM'],
      ['28126', 'MUHAMAD FADIL ALFARISI'],
      ['28226', 'ROYHAN ROBBANI'],
    ],
  },
  {
    classId: 'c_1b_aww',
    entries: [
      ['23526', 'AHMAD LABIB'],
      ['23626', 'ANGGI PRATAMA'],
      ['23726', 'ASWIN MISBAH MAULANA'],
      ['23926', 'M. ALMER RAIHAN AL-MAHFUDZ'],
      ['24026', 'M. YUSRIL MAULIDI FIRMAN DANILLAH'],
      ['24126', 'MOCHAMMAD HISYAM'],
      ['24226', 'MOH JALAL UDIN AL ABRORI'],
      ['24326', 'MUAMMAR KADAFI'],
      ['24426', 'MUHAMMAD REZANUL YAQIN'],
      ['24526', 'MUHAMMAD AGIL MUBAROK'],
      ['24626', 'MUHAMMAD ALFAN ARDIANSYAH'],
      ['24726', 'MUHAMMAD EVANSYAH SUCKRON S.'],
      ['24826', 'MUHAMMAD FAHRI AKIL'],
      ['24926', 'MUHAMMAD KIROMIL KARIM'],
      ['25026', 'MUHAMMAD RADITIA WARDANI'],
      ['25126', 'MUHAMMAD RIZQON HABIBI'],
      ['25226', 'MUHAMMAD SULTONUL IHSAN'],
      ['25326', 'REZA FAHLEVI AINUN FQIH'],
      ['25426', 'MUHAMMAD TOHIR ZAINUL HASAN'],
      ['25526', 'MOCH. NUR ALIFIN'],
      ['25626', 'AKBAR FAQIH DZULKIFLI'],
    ],
  },
  {
    classId: 'c_2a_aww',
    entries: [
      ['17526', 'ABDULLAH FAQIH'],
      ['17626', 'AHMAD FAJAR ROSI'],
      ['17726', 'AHMAD NUR SYAMSI BAYU ZAKARIYA'],
      ['17826', 'ALVIAN AHMAD RAMADHANI'],
      ['17926', 'DAFFA BAHTIAR'],
      ['18026', 'FADIL BAIROBI'],
      ['18126', 'M. ABDILLAH'],
      ['18226', 'M. AFFIN NAZILUL HAQ'],
      ['18326', 'M. ANDIKA MAULIDI'],
      ['18426', 'M. FARHAN ABRORI'],
      ['18526', 'M. REZA HAMDANI'],
      ['18626', 'M. RIFQI HUSNAYAYNI'],
      ['18726', 'M. ROIHAN ALFARIZI'],
      ['18826', 'MOCH. IJLAL RAMDHANI AL GHOFARI H.M.'],
      ['18926', 'MOCH. LUCKY MAULANA ISHAK'],
      ['19026', 'MOH FARIL RAMADHONI'],
      ['19126', 'MOH. BURHANUDDIN ASSAGHAF'],
      ['19226', 'MUHAMMAD AFAN FERDIANSYAH'],
      ['19326', 'MUHAMMAD AUFAR BILHAQ'],
      ['19426', 'MUHAMMAD DAFFA NUR ILYAS'],
      ['19526', 'MUHAMMAD FARIZ FIRMANSYAH'],
      ['19626', 'MUHAMMAD FEBRIANSYAH MAULIDI'],
      ['19726', 'MUHAMMAD FERDI IHSAN'],
      ['19826', 'MUHAMMAD ILHAM ZAH HUSEIN'],
      ['19926', 'MUHAMMAD NARDA RAFIF SETIAWAN'],
      ['20026', 'MUHAMMAD ROMI HASAN AZIZ'],
      ['20126', 'MUMTAZ MUBAROK'],
      ['20226', 'ROHMAD GILANG FIRMANSYAH'],
      ['20326', 'ZIDAN ALFIAN AFTHONI'],
    ],
  },
  {
    classId: 'c_2b_aww',
    entries: [
      ['20426', 'ABDUR ROHMAN'],
      ['20526', 'AHMAD AFRIL SETIAWAN'],
      ['20626', 'AHMAD RIZAL AFANDI'],
      ['14125', 'DAWAS MAKSUM DAKI MAHMUD'],
      ['20826', 'FARHAN ABDILLAH'],
      ['20926', 'FATIR ABDULLAH'],
      ['21026', 'FEBRIANSYAH'],
      ['20726', 'HAUZAN AZKA ZULFADILAN PRIVIADI'],
      ['21126', 'KHOIRUNNAS AL - FADILI'],
      ['21226', 'M. ABIM BAIHAQI'],
      ['21426', 'MIKO ARDYANSYAH'],
      ['21526', 'MOHAMMAD FAJAR ANDIKA PUTRA'],
      ['21626', 'MUHAMMAD ABROR KARIMULLAH'],
      ['23826', 'MUHAMMAD AFDEN ILMAN HUDA'],
      ['21726', 'MUHAMMAD AHYAR WIDADI'],
      ['22026', 'MUHAMMAD FAIS FIRMANSYAH'],
      ['22226', 'MUHAMMAD KAFA AL FARIQI'],
      ['22426', 'MUHAMMAD RAFA KISKA'],
      ['22526', 'MUHAMMAD REZA AINURROHMAN'],
      ['22726', 'MUHAMMAD SYAFIQ KHAIRI NASWAN'],
      ['22826', 'MUHAMMAD TAUFIK HIDAYATULLAH'],
      ['22926', 'MUHAMMAD YUSUF ALI MANSUR'],
      ['23026', 'MUHAMMAD ZAENAL ARIFIN'],
      ['23226', "RADIL UBAIDILLAH SYANI'"],
      ['23426', 'ZAIFUL BAHRI'],
    ],
  },
  {
    classId: 'c_3a_aww',
    entries: [
      ['10925', 'ABDUR GHOFUR'],
      ['11025', 'AHMAD FAHRIZAL WABIL ABRORI'],
      ['11225', 'AHMAD SOFI HAMDANI'],
      ['11325', 'ANDIKA PUTRA PRATAMA'],
      ['11425', 'DANIEL MUBAROK'],
      ['11625', 'KHOIRUL FAHMI'],
      ['11725', 'MOCH. KAFIN NASRHULLAH'],
      ['11825', 'MIFTAHUS SURUR'],
      ['11925', 'MOCH. WILDAN AINUL YAQIN'],
      ['12025', 'M. FADIL MAULANA'],
      ['12225', 'MUHAMMAD EGA SAPUTRA'],
      ['12325', 'MUHAMMAD HAMZAH'],
      ['12425', 'MOH HUSNUL MUALLIFIN FADIL AL WASIL'],
      ['12525', 'MUHAMMAD ILZAM MUSTOFI'],
      ['12625', 'MUHAMMAD RIDWAN'],
      ['12825', 'RAYHAN ABDURRAHMAN'],
      ['13025', 'REZA ARDIANSYAH PUTRA PRATAMA'],
      ['13125', 'SYARIF DIYAULHAK HIDAYATULLOH'],
    ],
  },
  {
    classId: 'c_3b_aww',
    entries: [
      ['13525', 'ACHMAD BAYHAQI RAMADANI'],
      ['17325', 'AHMAD FARHAN'],
      ['13625', 'AHMAD FIRMANSYAH'],
      ['17225', 'ALAIKAL FIRDAUSI'],
      ['14025', 'ARYA BIMA SUKAMTO'],
      ['14525', 'FURKON RADITIA'],
      ['15125', 'M. NUR HAMZAH'],
      ['15625', 'MUHAMMAD FAKHRI ARDIANSYAH'],
      ['15725', 'MUHAMMAD FAREL GUSTIANSA'],
      ['15925', 'MUHAMMAD HAFIZ'],
      ['16025', 'MUHAMMAD MAHFUD ANDRIAN KENZIL MATIN'],
      ['15025', 'MUHAMMAD MAULANA IBRAHIM'],
      ['16125', 'MUHAMMAD RAFQI PRATAMA'],
      ['23113', 'MUHAMMAD ROHIT'],
      ['16425', 'MUHAMMAD SAIFUL HAMDI'],
      ['16525', 'MUHAMMAD SUFYAN'],
      ['16625', 'MUHAMMAD YUSRON'],
      ['16725', 'SAMSUL ARIFIN'],
      ['17025', 'VASTABIQUL KHOIROT'],
    ],
  },
  {
    classId: 'c_1_wus',
    entries: [
      ['23081', 'AKILLI BISMA KAYANA'],
      ['23083', 'ACHMAD FACHRY ISMIZZAIN'],
      ['22043', 'ACHMAD NUR ANDRIANSYAH'],
      ['24121', 'AHMAD DANIL'],
      ['23101', 'AHMAD MUSTOFI AZIZ'],
      ['23102', 'AHMAD RAKA ILHAMSYAH'],
      ['23107', 'FAJAR SAID'],
      ['23108', 'FIRDZONSYAH BIMO ERZA GHIFARI'],
      ['23117', 'IKBAL YASIR'],
      ['23086', 'INDRIK MAHENDRA ALFAH RIZI'],
      ['23087', 'ISHOM BACHTIAR HADY'],
      ['23088', "KEVIN WILDAN FAWAZ SYU'AIBI"],
      ['20011', 'M. ALFIN'],
      ['42012', 'M. AZMI SYAUQI RAMADHANI'],
      ['04424', 'M. BAHRUL ULUM'],
      ['23092', 'MOH. FAREL'],
      ['23094', 'MOHAMMAD ARIF RISKI ROMADON'],
      ['02121', 'MUHAMMAD AHID MATIN AFANDI'],
      ['23091', 'MUHAMMAD ALIEF MAULANA'],
      ['25205', 'MUHAMMAD BARIK IMDADIL MAULA'],
      ['20026', 'MUHAMMAD FAHIM RIZQI RAMADHAN'],
      ['22063', 'MUHAMMAD HILMI MASKANI'],
      ['06324', 'MUHAMMAD IQBAL AFANDI'],
      ['23098', 'MUHAMMAD NABIL FAHRURROSI'],
      ['06524', 'MUHAMMAD RAFLI NUR DIANSYAH'],
      ['23111', 'MUHAMMAD RIFQI MAULANA'],
      ['23114', 'MUHAMMAD SULTAN PUTRA SYAHREZA'],
      ['06764', 'MUHAMMAD SYAMSUL ARFIN'],
      ['23124', 'UMAR WIRA HADI KUSUMA'],
    ],
  },
  {
    classId: 'c_2_wus',
    entries: [
      ['02424', 'ABDULLAH FAUZIEL AMRI'],
      ['02524', 'AGUNG DWI SAPUTRA'],
      ['02624', 'AHMAD HAFIZ FATHUR ROHMAN'],
      ['00323', 'AHMAD RIDHO'],
      ['10002', 'AHMAD SURYANTO'],
      ['02924', 'AKMIL FAHRIEL HAMDANI'],
      ['03024', 'BAGUS ARDIANSYAH'],
      ['03324', 'FIRMANSYAH'],
      ['10242', 'FITRAH RAMADAN'],
      ['03524', 'IQBAL KAUTSAR FAQIH ARRASYIDI'],
      ['05224', 'MIFTAHUL ASROR'],
      ['05024', 'MOCH HASBI AS SHIDDIQI'],
      ['04724', 'MOCH. FAREL'],
      ['05424', 'MOH. RAFI AGUS RAMADANI'],
      ['04824', 'MOHAMMAD FAOZEN'],
      ['24502', 'MUCHAMAD ANABI FITRA RAMA'],
      ['03924', 'MUH. ADI BURROHMAN'],
      ['06024', 'MUHAMMAD ABDULLAH FAQIH'],
      ['04024', 'MUHAMMAD AHSAN MASYKUR'],
      ['04524', 'MUHAMMAD DELFIN PUTRA RIYALDI'],
      ['04624', "MUHAMMAD FA'IS ABDUL ASIS"],
      ['04924', 'MUHAMMAD HAFID REFIANDI'],
      ['06224', 'MUHAMMAD ILHAM ATILANAL MUFTI'],
      ['05124', 'MUHAMMAD KHAVIN BILLAH'],
      ['05624', "MUHAMMAD ROYHAN FA'IZ"],
      ['08624', 'RISKI AJI FAEKUS SOLEH'],
    ],
  },
  {
    classId: 'c_3_wus',
    entries: [
      ['00523', 'A. ROYHAN'],
      ['00623', 'ACHMAD ZAINUR RIDLA'],
      ['00123', 'AHMAD FIRJAUN ALGHOZALI'],
      ['00223', 'AHMAD MIFTAH ARIFIN'],
      ['00423', 'AHMAD ROFIDA FAISOL RAHMAN'],
      ['00823', 'ARIF AFANDI'],
      ['00923', 'DANIL AHMAD FATONI'],
      ['00723', 'M. ALVIANSYAH REZA'],
      ['01623', 'MOCH. HAFIDZ ZAINI TAUFIQURROHMAN'],
      ['01023', 'MOCHAMMAD ABDUL AZIZ'],
      ['01223', 'MUH FAREL'],
      ['01323', 'MUHAMMAD RIFKI'],
      ['01423', 'MUHAMMAD SULTON ROMADON'],
      ['01523', "MUHAMMAD ZA'IM"],
      ['01723', 'MUKOFFA ADSYA RIFKON'],
      ['02323', 'RAFI AHMAD IBRAHIM'],
    ],
  },
];

export const REAL_STUDENTS: Student[] = ROSTER_BY_CLASS.flatMap(({ classId, entries }) =>
  entries.map(([nis, name], idx) => ({
    id: sanitizeId(`s_${classId}_${nis}_${idx + 1}`),
    nis,
    name,
    birthPlace: '-',
    birthDate: '-',
    gender: 'L',
    address: '-',
    parentName: '-',
    classId,
    status: 'Aktif',
    photo: '',
  }))
);
