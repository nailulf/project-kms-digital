import { VaccineItem, MilestoneItem, CommonIssue } from "./types";

// WHO Genderized growth references (0-12 months medians)
export interface WHOGrowthStandard {
  ageMonths: number;
  boyWeight: number;    // kg
  girlWeight: number;   // kg
  boyLength: number;    // cm
  girlLength: number;   // cm
  boyHeadCirc: number;  // cm
  girlHeadCirc: number; // cm
}

export const WHO_GROWTH_STANDARDS: WHOGrowthStandard[] = [
  { ageMonths: 0, boyWeight: 3.3, girlWeight: 3.2, boyLength: 49.9, girlLength: 49.1, boyHeadCirc: 34.5, girlHeadCirc: 33.9 },
  { ageMonths: 1, boyWeight: 4.5, girlWeight: 4.2, boyLength: 54.7, girlLength: 53.7, boyHeadCirc: 37.3, girlHeadCirc: 36.5 },
  { ageMonths: 2, boyWeight: 5.6, girlWeight: 5.1, boyLength: 58.4, girlLength: 57.1, boyHeadCirc: 39.1, girlHeadCirc: 38.3 },
  { ageMonths: 3, boyWeight: 6.4, girlWeight: 5.8, boyLength: 61.4, girlLength: 59.8, boyHeadCirc: 40.5, girlHeadCirc: 39.5 },
  { ageMonths: 4, boyWeight: 7.0, girlWeight: 6.4, boyLength: 63.9, girlLength: 62.1, boyHeadCirc: 41.6, girlHeadCirc: 40.6 },
  { ageMonths: 5, boyWeight: 7.5, girlWeight: 6.9, boyLength: 65.9, girlLength: 64.0, boyHeadCirc: 42.6, girlHeadCirc: 41.5 },
  { ageMonths: 6, boyWeight: 7.9, girlWeight: 7.3, boyLength: 67.6, girlLength: 65.7, boyHeadCirc: 43.3, girlHeadCirc: 42.2 },
  { ageMonths: 7, boyWeight: 8.3, girlWeight: 7.6, boyLength: 69.2, girlLength: 67.3, boyHeadCirc: 44.0, girlHeadCirc: 42.8 },
  { ageMonths: 8, boyWeight: 8.6, girlWeight: 7.9, boyLength: 70.6, girlLength: 68.7, boyHeadCirc: 44.5, girlHeadCirc: 43.4 },
  { ageMonths: 9, boyWeight: 8.9, girlWeight: 8.2, boyLength: 72.0, girlLength: 70.1, boyHeadCirc: 45.0, girlHeadCirc: 43.8 },
  { ageMonths: 10, boyWeight: 9.2, girlWeight: 8.5, boyLength: 73.3, girlLength: 71.5, boyHeadCirc: 45.4, girlHeadCirc: 44.2 },
  { ageMonths: 11, boyWeight: 9.4, girlWeight: 8.7, boyLength: 74.5, girlLength: 72.8, boyHeadCirc: 45.8, girlHeadCirc: 44.6 },
  { ageMonths: 12, boyWeight: 9.6, girlWeight: 8.9, boyLength: 75.7, girlLength: 74.0, boyHeadCirc: 46.1, girlHeadCirc: 45.0 }
];

export const INITIAL_VACCINES: VaccineItem[] = [
  {
    id: "v-hepb",
    name: "Hepatitis B (HB0)",
    ageMonths: 0,
    description: "Vaksin wajib nasional diberikan dalam waktu 24 jam setelah kelahiran untuk melindungi dari virus penyakit hati (Hepatitis B).",
    type: "compulsory",
    completed: true
  },
  {
    id: "v-bcg",
    name: "BCG",
    ageMonths: 1,
    description: "Melindungi bayi dari infeksi Tuberkulosis (TBC), terutama bentuk parah seperti meningitis TBC.",
    type: "compulsory",
    completed: false
  },
  {
    id: "v-polio1",
    name: "Polio Oral (OPV) 1",
    ageMonths: 1,
    description: "Dosis pertama untuk melindungi bayi Anda dari virus polio yang menyebabkan kelumpuhan.",
    type: "compulsory",
    completed: false
  },
  {
    id: "v-combination1",
    name: "DPT-HB-Hib 1 + OPV 2",
    ageMonths: 2,
    description: "Melindungi dari 5 penyakit (Pentavalen): Difteri, Pertusis (Batuk Rejan), Tetanus, Hepatitis B, dan Hemophilus influenzae tipe b.",
    type: "compulsory",
    completed: false
  },
  {
    id: "v-pcv1",
    name: "PCV 1 (Pneumokokus)",
    ageMonths: 2,
    description: "Vaksin wajib untuk melindungi bayi dari infeksi bakteri pneumokokus penyebab pneumonia (paru-paru basah) dan meningitis.",
    type: "compulsory",
    completed: false
  },
  {
    id: "v-rv1",
    name: "Rotavirus 1",
    ageMonths: 2,
    description: "Tetesan oral (diminum) yang direkomendasikan untuk melindungi bayi dari diare parah akibat virus rotavirus.",
    type: "recommended",
    completed: false
  },
  {
    id: "v-combination2",
    name: "DPT-HB-Hib 2 + OPV 3",
    ageMonths: 3,
    description: "Dosis booster Pentavalen kedua untuk kelanjutan pembentukan kekebalan tubuh.",
    type: "compulsory",
    completed: false
  },
  {
    id: "v-rv2",
    name: "Rotavirus 2",
    ageMonths: 3,
    description: "Booster tetes oral kedua untuk perlindungan lanjutan terhadap diare akut karena virus.",
    type: "recommended",
    completed: false
  },
  {
    id: "v-combination3",
    name: "DPT-HB-Hib 3 + OPV 4 + IPV 1",
    ageMonths: 4,
    description: "Dosis Pentavalen ketiga anak beserta kombinasi suntikan vaksin Polio Inaktif (IPV).",
    type: "compulsory",
    completed: false
  },
  {
    id: "v-pcv2",
    name: "PCV 2",
    ageMonths: 4,
    description: "Dosis kedua perlindungan pneumokokus untuk paru-paru yang aman.",
    type: "compulsory",
    completed: false
  },
  {
    id: "v-measles",
    name: "MR 1 (Campak & Rubela)",
    ageMonths: 9,
    description: "Melindungi dari penyakit Campak dan Rubela yang sangat menular dan berbahaya.",
    type: "compulsory",
    completed: false
  },
  {
    id: "v-pcv3",
    name: "PCV 3 Booster",
    ageMonths: 12,
    description: "Booster PCV ketiga yang diberikan pada usia 1 tahun untuk perlindungan jangka panjang berkelanjutan.",
    type: "compulsory",
    completed: false
  }
];

export const INITIAL_MILESTONES: MilestoneItem[] = [
  {
    id: "m-1m-gross",
    ageMonths: 1,
    category: "gross_motor",
    title: "Mengangkat kepala sejenak",
    description: "Dapat mengangkat atau menahan kepalanya sedikit saat diletakkan tengkurap di permukaan datar (tummy time).",
    completed: false
  },
  {
    id: "m-1m-social",
    ageMonths: 1,
    category: "social",
    title: "Menatap wajah orang tua",
    description: "Menatap mata orang tua atau pengasuh dan mengikuti objek dengan kontras tinggi secara fokus.",
    completed: false
  },
  {
    id: "m-3m-gross",
    ageMonths: 3,
    category: "gross_motor",
    title: "Kontrol Kepala Tegak",
    description: "Dapat menahan kepalanya tegak dan stabil tanpa penyangga saat dipegang dalam posisi duduk.",
    completed: false
  },
  {
    id: "m-3m-lang",
    ageMonths: 3,
    category: "language",
    title: "Tertawa keras & berceloteh (Coos)",
    description: "Mengeluarkan suara vokal riang ('oooh', 'ahhh') dan mulai tertawa lepas keras.",
    completed: false
  },
  {
    id: "m-3m-social",
    ageMonths: 3,
    category: "social",
    title: "Senyum Sosial",
    description: "Tersenyum secara sadar dan sengaja sebagai respons terhadap tatapan wajah, suara, atau sentuhan orang tua.",
    completed: false
  },
  {
    id: "m-6m-gross",
    ageMonths: 6,
    category: "gross_motor",
    title: "Berguling",
    description: "Dapat berguling ke dua arah dengan lancar (dari telungkup ke telentang dan sebaliknya).",
    completed: false
  },
  {
    id: "m-6m-fine",
    ageMonths: 6,
    category: "fine_motor",
    title: "Meraih & Menggenggam",
    description: "Secara aktif menjangkau, menggenggam mainan di dekatnya, dan memindahkan mainan antartangan.",
    completed: false
  },
  {
    id: "m-6m-lang",
    ageMonths: 6,
    category: "language",
    title: "Celoteh Suku Kata (Babbling)",
    description: "Menghasilkan celoteh suku kata konsonan/vokal sederhana (seperti 'ma-ma', 'ba-ba', 'da-da').",
    completed: false
  },
  {
    id: "m-9m-gross",
    ageMonths: 9,
    category: "gross_motor",
    title: "Duduk tanpa bantuan",
    description: "Dapat mempertahankan posisi duduk secara mandiri untuk beberapa waktu tanpa ditopang tangan.",
    completed: false
  },
  {
    id: "m-9m-fine",
    ageMonths: 9,
    category: "fine_motor",
    title: "Menjepit dengan Jari (Pincer Grasp)",
    description: "Mulai menjumput remah makanan atau benda kecil menggunakan ibu jari dan jari telunjuk.",
    completed: false
  },
  {
    id: "m-9m-social",
    ageMonths: 9,
    category: "social",
    title: "Melambai Dada & Bertepuk Tangan",
    description: "Menunjukkan perilaku sosial responsif seperti bertepuk tangan gembira dan melambaikan tangan saat berpisah.",
    completed: false
  },
  {
    id: "m-12m-gross",
    ageMonths: 12,
    category: "gross_motor",
    title: "Melangkah pertama sendiri",
    description: "Dapat berdiri sendiri dengan stabil dan mengambil beberapa langkah kecil tanpa berpegangan.",
    completed: false
  },
  {
    id: "m-12m-lang",
    ageMonths: 12,
    category: "language",
    title: "Mengucapkan 1-2 kata bermakna",
    description: "Mengucapkan 1-2 kata spesifik yang memiliki arti (misalnya, memanggil 'Mama' hanya untuk ibunya).",
    completed: false
  }
];

export const PED_DATA_ISSUES: CommonIssue[] = [
  {
    id: "issue-fever",
    title: "Demam pada Bayi",
    category: "fever",
    symptoms: "Suhu tubuh di atas 38,0°C secara oral atau rektal. Kulit terasa hangat saat disentuh, pipi kemerahan, pernapasan lebih cepat.",
    remedy: "Pastikan bayi memakai pakaian tipis dan longgar. Berikan ASI atau formula yang cukup untuk mencegah dehidrasi. Kompres air hangat di dahi/lipatan badan untuk menurunkan suhu. Konsultasikan dengan dokter spesialis anak untuk dosis parasetamol bayi yang aman jika bayi tidak nyaman.",
    redFlags: "Demam pada bayi di bawah 3 bulan adalah kondisi darurat medis (segera ke IGD). Untuk bayi di atas 3 bulan, segera cari pertolongan medis jika demam melebihi 39°C, berlangsung lebih dari 3 hari, atau disertai dengan lemas luar biasa (lethargic/lunglai) atau muntah terus-menerus."
  },
  {
    id: "issue-cough",
    title: "Batuk dan Pilek (Common Cold)",
    category: "cough",
    symptoms: "Hidung tersumbat atau berair, bersin-bersin, batuk berdahak atau kering, serta sedikit rewel.",
    remedy: "Gunakan pelembap udara di kamar bayi. Gunakan tetes hidung garam fisiologis (saline nasal drops) dan penyedot ingus bayi berujung lunak sebelum menyusui. Berikan cairan ekstra. Jaga agar kepala bayi sedikit lebih tinggi saat tidur.",
    redFlags: "Napas cepat atau sangat berat (tampak tarikan dinding dada ke dalam / retraksi), napas berbunyi mengorok atau merintih, warna kebiruan di sekitar bibir/kuku, batuk hebat hingga memicu muntah, atau frekuensi napas melebihi 60 kali per menit."
  },
  {
    id: "issue-colic",
    title: "Kolik & Perut Kembung",
    category: "stomach",
    symptoms: "Bayi menangis terus-menerus lebih dari 3 jam sehari tanpa sebab jelas, sering menarik kakinya ke arah perut, mengepalkan tangan, serta perut terasa keras akibat banyak gas.",
    remedy: "Lakukan gerakan kaki bersepeda saat bayi telentang. Pijat perut secara perlahan searah jarum jam dengan teknik pijat ILU. Sendawakan bayi dengan benar selepas menyusui. Gendong bayi secara tengkurap di sepanjang lengan bawah pengasuh (teknik 'tiger in the tree').",
    redFlags: "Muntah cairan kuning/empedu, feses berwarna hitam atau berdarah, demam, penurunan berat badan, atau jika tangisan disertai bengkak pada perut yang sangat nyeri saat disentuh."
  },
  {
    id: "issue-rash",
    title: "Ruam Popok",
    category: "skin",
    symptoms: "Kulit tampak kemerahan dan iritasi di area pantat, selangkangan, atau paha bayi. Kulit mungkin terasa hangat saat disentuh.",
    remedy: "Ganti popok sesering mungkin, SEGERA setelah bayi buang air besar. Bersihkan kulit secara lembut dengan air hangat (hindari tisu basah beralkohol). Biarkan area popok kering sepenuhnya sebelum memakai popok baru. Oleskan krim pelindung ruam bernutrisi tipis-tipis.",
    redFlags: "Jika ruam melepuh, berdarah, mengelupas, mulai mengeluarkan cairan kuning/nanah (menunjukkan infeksi bakteri atau jamur), disertai demam yang tidak dapat dijelaskan, atau tidak kunjung membaik setelah 4-5 hari perawatan intensif."
  },
  {
    id: "issue-diarrhea",
    title: "Diare Akut pada Bayi",
    category: "emergency",
    symptoms: "Feses bayi tiba-kira berubah menjadi sangat cair, berair, dan frekuensinya jauh lebih sering dari biasanya.",
    remedy: "Tingkatkan frekuensi menyusui ASI. Jika dianjurkan dokter, berikan cairan Oralit khusus anak dalam sesendok kecil sesering mungkin untuk mencegah dehidrasi. Jaga kulit pantat bayi tetap bersih.",
    redFlags: "Tanda dehidrasi berat (tidak buang air kecil lebih dari 6 jam, mulut sangat kering, menangis tanpa air mata, mata cekung, atau ubun-ubun terasa sangat cekung), ada darah dalam tinja, muntah terus-menerus, atau bayi tampak sangat mengantuk/sulit dibangunkan."
  }
];
