import React, { useState, useEffect, useRef } from 'react';
import { doc, getDoc, getDocs, collection } from 'firebase/firestore';
import { auth, db } from './firebase';
import { 
  loginWithGoogle, 
  logoutUser, 
  saveUserData, 
  saveGrowthRecord, 
  deleteGrowthRecord,
  saveVaccineRecord,
  saveMilestoneRecord,
  saveMilkIntakeRecord,
  deleteMilkIntakeRecord,
  saveRecipeRecord
} from './firebaseUtils';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Baby, 
  Calendar, 
  Heart, 
  ShieldAlert, 
  Award, 
  Plus, 
  RefreshCw, 
  Send, 
  Sparkles, 
  BookOpen, 
  CheckCircle2, 
  ChevronRight, 
  User, 
  Scale, 
  Ruler, 
  Activity,
  ThumbsUp,
  AlertCircle,
  Stethoscope,
  Trash2
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend 
} from 'recharts';
import { 
  BabyInfo, 
  GrowthRecord, 
  VaccineItem, 
  MilestoneItem, 
  GameStats, 
  ChatMessage,
  MilkIntake,
  MPASIRecipe
} from './types';
import { 
  WHO_GROWTH_STANDARDS, 
  INITIAL_VACCINES, 
  INITIAL_MILESTONES, 
  PED_DATA_ISSUES 
} from './data';

// Default mock metrics represent Budi (around 4.5 months old, level 3!)
const DEFAULT_BABY: BabyInfo = {
  name: "Budi",
  birthdate: "2026-01-10", // Born around 4.5 months ago relative to 2026-05-25
  gender: "boy",
  avatarIcon: "👶"
};

const DEFAULT_GROWTH_RECORDS: GrowthRecord[] = [
  { id: "g-0", date: "2026-01-10", ageMonths: 0, weight: 3.3, length: 50.0, headCirc: 34.5, notes: "Weight at birth" },
  { id: "g-1", date: "2026-02-10", ageMonths: 1, weight: 4.4, length: 54.0, headCirc: 37.0, notes: "1 month well-baby checkup" },
  { id: "g-2", date: "2026-03-10", ageMonths: 2, weight: 5.4, length: 58.0, headCirc: 39.0, notes: "Routine immunization" },
  { id: "g-3", date: "2026-04-10", ageMonths: 3, weight: 6.2, length: 61.0, headCirc: 40.2, notes: "Holding head up well!" },
  { id: "g-4", date: "2026-05-15", ageMonths: 4, weight: 6.9, length: 64.2, headCirc: 41.4, notes: "Growing fast!" }
];

const DEFAULT_GAME_STATS: GameStats = {
  exp: 240, // Level 3 starts around 200 exp
  level: 3,
  health: 88,
  happiness: 75,
  lastInteraction: new Date().toISOString()
};

const PARENT_LEVEL_TITLES = [
  "Novice Explorer 🥚",
  "Caring Nurturer 🌱",
  "Cuddle Specialist 🧸",
  "Diaper Champion 🏆",
  "Sleep Whisperer 💤",
  "Super Parent 🦸‍♂️"
];

interface StimulationItem {
  text: string;
  category: string;
  completedAward: string;
}

const STIMULATIONS_BY_MONTH: Record<number, { title: string; list: StimulationItem[] }> = {
  0: {
    title: "Usia 0-1 Bulan (Newborn / Bayi Baru Lahir)",
    list: [
      { text: "Lakukan Inisiasi Menyusu Dini (IMD) & kontak kulit ke kulit (skin-to-skin contact)", category: "Sensory & Bonding", completedAward: "Merasa hangat & aman" },
      { text: "Bicara atau menyanyi lembut dengan wajah berjarak 20-25 cm dari bayi", category: "Language", completedAward: "Mengenali suara orang tua" },
      { text: "Tunjukkan mainan bermotif hitam-putih kontras tinggi", category: "Visual & Sensory", completedAward: "Melatih fokus mata" },
      { text: "Elus lembut tangan, kaki, dan punggung untuk stimulus taktil", category: "Motoric & Sensory", completedAward: "Relaksasi otot bayi" }
    ]
  },
  1: {
    title: "Usia 1-2 Bulan",
    list: [
      { text: "Latih tummy time singkat (1-2 menit) saat terjaga & diawasi", category: "Gross Motor", completedAward: "Memperkuat otot leher & bahu" },
      { text: "Gantung mainan berbunyi krincing atau berputar di atas kasur", category: "Visual & Auditory", completedAward: "Melatih pelacakan arah suara" },
      { text: "Keluarkan bunyi-bunyi vokal lembut merespons senyuman bayi", category: "Social & Language", completedAward: "Bayi tersenyum sosial" },
      { text: "Gendong dalam posisi tegak agar bayi mengeksplorasi pandangan mata", category: "Cognitive", completedAward: "Memperluas rasa ingin tahu" }
    ]
  },
  2: {
    title: "Usia 2-3 Bulan",
    list: [
      { text: "Latih tummy time lebih lama (3-5 menit) dengan cermin plastik di depannya", category: "Gross Motor", completedAward: "Mencoba mengangkat kepala 45 derajat" },
      { text: "Letakkan mainan warna-warni cerah di genggaman tangan bayi", category: "Fine Motor", completedAward: "Menggenggam mainan secara sadar" },
      { text: "Putar musik tenang atau bacakan buku cerita bergambar besar", category: "Language", completedAward: "Menenangkan & meningkatkan kosakata" },
      { text: "Ajak bayi tersenyum dan tirukan ekspresi wajahnya", category: "Social & Emotional", completedAward: "Membangun ikatan emosional" }
    ]
  },
  3: {
    title: "Usia 3 Bulan",
    list: [
      { text: "Latih bayi membalikkan badan dari telungkup ke telentang dengan bantuan lembut", category: "Gross Motor", completedAward: "Meningkatkan kontrol otot inti" },
      { text: "Beri mainan rattle ringan yang mengeluarkan bunyi saat digoyang", category: "Fine Motor", completedAward: "Menyadari hubungan sebab-akibat suara" },
      { text: "Dekap erat bayi sambil menatap matanya saat bercerita", category: "Social & Language", completedAward: "Gurgling & tertawa kecil" },
      { text: "Gantung mainan empuk bertekstur berbeda untuk diraba", category: "Sensory", completedAward: "Mengeksplorasi sensoris jari tangan" }
    ]
  },
  4: {
    title: "Usia 4 Bulan (Fokus Budi Saat Ini!)",
    list: [
      { text: "Bantu bayi duduk dengan penyangga bantal atau di pangkuan (help baby sit with pillow)", category: "Gross Motor", completedAward: "Melatih kekuatan punggung & keseimbangan" },
      { text: "Berikan mainan jari yang aman digigit / teether (give baby finger toys)", category: "Fine Motor", completedAward: "Meredakan gusi gatal & melatih genggaman" },
      { text: "Stimulasi bayi dengan berbagai suara menceritakannya (stimulate baby with some baby noise)", category: "Language & Auditory", completedAward: "Melatih respons vokal & tawa riang" },
      { text: "Ajak melihat buku cerita bergambar warna-warni kontras tinggi (stimulate baby with simple color book)", category: "Cognitive & Visual", completedAward: "Mata berbinar melacak gambar" },
      { text: "Latih meraih mainan yang diletakkan sedikit di luar jangkauan saat tummy time", category: "Gross Motor", completedAward: "Merangkak mendekat & memegang erat" }
    ]
  },
  5: {
    title: "Usia 5 Bulan (Menuju Bulan Ke-5!)",
    list: [
      { text: "Latih berguling mandiri dari telentang ke telungkup dan sebaliknya", category: "Gross Motor", completedAward: "Kemampuan berguling penuh" },
      { text: "Sediakan mainan yang bisa dipindahkan dari tangan kanan ke tangan kiri", category: "Fine Motor", completedAward: "Melatih koordinasi bilateral/dua tangan" },
      { text: "Mainkan game cilukba (peek-a-boo) menggunakan saputangan atau tangan", category: "Cognitive", completedAward: "Memahami konsep kepermanenan objek" },
      { text: "Ajak bayi mengobrol dengan merespons ocehannya babbling (baba, dada, mama)", category: "Language", completedAward: "Memicu ocehan berantai (babbling)" }
    ]
  },
  6: {
    title: "Usia 6 Bulan (Waktunya MPASI & Eksplorasi Lebih Jauh!)",
    list: [
      { text: "Dudukkan bayi tegak di high-chair untuk persiapan makan pertama (MPASI)", category: "Gross Motor / MPASI", completedAward: "Siap menelan makanan padat pertama!" },
      { text: "Berikan finger food ukuran genggaman aman (seperti wortel kukus lunak)", category: "Fine Motor", completedAward: "Koordinasi tangan-ke-mulut (hand-to-mouth)" },
      { text: "Sediakan mainan sebab-akibat seperti tombol yang berbunyi saat ditekan", category: "Cognitive", completedAward: "Mengetahui menekan tombol memicu lagu" },
      { text: "Ajak bermain cermin lebih interaktif (menyentuh hidung bayi di cermin)", category: "Social & Emotional", completedAward: "Sosialisasi diri sendiri" }
    ]
  }
};

const DEFAULT_MILK_INTAKES: MilkIntake[] = [
  { id: "m-1", date: "2026-05-25", time: "08:15", type: "breast_milk", duration: 15, side: "left" },
  { id: "m-2", date: "2026-05-25", time: "11:30", type: "pumped_milk", amount: 120 },
  { id: "m-3", date: "2026-05-25", time: "15:00", type: "formula", amount: 90 },
  { id: "m-4", date: "2026-05-24", time: "21:00", type: "breast_milk", duration: 20, side: "both" }
];

const INITIAL_RECIPES: MPASIRecipe[] = [
  {
    id: "r-1",
    name: "Pure Alpukat Halus Gurih",
    ageMonths: 6,
    texture: "Saring Lembut (Puree)",
    ingredients: [
      "1/2 buah Alpukat Mentega matang rindang",
      "50ml ASI atau Susu Formula",
      "1 sdt Butter atau Minyak Zaitun (lemak tambahan)"
    ],
    instructions: [
      "Kerok daging alpukat mentega yang matang sempurna secara bersih.",
      "Lumatkan di atas saringan kawat (jangan blender agar serat lemak tidak hancur berair) hingga berbusa lembut.",
      "Campurkan ASI atau susu formula hangat bertahap untuk mengatur tingkat kekentalan.",
      "Tambahkan butter sebagai lemak tambahan berkualitas pendukung kecerdasan otak bayi.",
      "Sajikan segera sebelum berubah warna (teroksidasi) menjadi kecokelatan."
    ],
    nutritionValue: "Kaya Lemak Sehat Lembut (MUFA), Kalori Alami Tinggi"
  },
  {
    id: "r-2",
    name: "Bubur Saring Hati Ayam Kaya Zat Besi",
    ageMonths: 6,
    texture: "Saring Bubur Lembut",
    ingredients: [
      "1 pasang Hati Ayam segar ukuran sedang",
      "2 sdm Beras Merah organik matang bubur",
      "1 potong Tahu Sutra kecil",
      "1 block Keju Belcube",
      "1 siung Bawang Putih untuk tumis amis"
    ],
    instructions: [
      "Tumis hati ayam cincang dengan butter penyedap menggunakan jahe/bawang putih secukupnya agar tidak amis.",
      "Rebus tumbukan beras merah bersama tumisan hati ayam dan tahu sutra menggunakan air kaldu murni.",
      "Setelah matang lembek, saring bubur di atas saringan besi, kikis bagian bawah saringan.",
      "Atur kekentalan agar cukup padat (tidak langsung tumpah dari sendok miring sesuai standar WHO).",
      "Keju Belcube diaduk rata saat hangat sebelum penyajian."
    ],
    nutritionValue: "Sangat Tinggi Zat Besi Pembentuk Sel Darah Merah (Anthem-Stunting)"
  },
  {
    id: "r-3",
    name: "Pure Labu Parang Manis Serat",
    ageMonths: 6,
    texture: "Saring Lembut (Puree)",
    ingredients: [
      "50 gram Labu Kuning (Labu Parang) manis",
      "1 iris Wortel manis",
      "50 ml air rebusan kaldu wortel",
      "30 ml ASI hangat"
    ],
    instructions: [
      "Kukus labu kuning parang dan wortel potong dadu kecil selama 15 menit hingga empuk.",
      "Lumatkan bahan kukus hangat-hangat di atas saringan kawat bayi.",
      "Larutkan hasil saringan menggunakan kaldu wortel dan ASI secara bertahap.",
      "Sajikan dalam wadah mangkuk bersih. Menu ini ramah pencernaan transisi."
    ],
    nutritionValue: "Tinggi Vitamin A (Beta Karoten) & Serat Halus Ramah Perut"
  },
  {
    id: "r-4",
    name: "Bubur Kasir Beras Merah Daging Sapi Lumat",
    ageMonths: 8,
    texture: "Cincang Halus Kasar (Mashed)",
    ingredients: [
      "3 sdm Beras Merah matang lembek",
      "20 gram Daging Sapi cincang halus tanpa urat",
      "1/4 kuntum kecil Kembang Kol parut",
      "1 sdt Margarin Blueband",
      "Kaldu sapi murni gurih"
    ],
    instructions: [
      "Masak beras merah lembek bersama daging sapi cincang halus dan kaldu sapi murni hingga daging matang matang sempurna sembari diaduk.",
      "Masukkan sayur parutan kembang kol di 5 menit terakhir proses memasak untuk menjaga vitaminnya.",
      "Hancurkan kasar menggunakan garpu atau saringan lubang agak lebar agar bayi terstimulasi menggigit lancar.",
      "Sajikan dengan margarin gurih."
    ],
    nutritionValue: "Tinggi Seng (Zinc), Protein Hewani Padat, zat pembangun tulang"
  }
];


export default function App() {
  // --- Firebase Auth & Sync States ---
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const isSyncingRef = useRef<boolean>(false);
  const [isCloudSyncing, setIsCloudSyncing] = useState<boolean>(false);

  // --- Local States with LocalStorage Persistence ---
  const [baby, setBaby] = useState<BabyInfo>(() => {
    const saved = localStorage.getItem('kms_baby_info');
    return saved ? JSON.parse(saved) : DEFAULT_BABY;
  });

  const [records, setRecords] = useState<GrowthRecord[]>(() => {
    const saved = localStorage.getItem('kms_growth_records');
    return saved ? JSON.parse(saved) : DEFAULT_GROWTH_RECORDS;
  });

  const [vaccines, setVaccines] = useState<VaccineItem[]>(() => {
    const saved = localStorage.getItem('kms_vaccines');
    return saved ? JSON.parse(saved) : INITIAL_VACCINES;
  });

  const [milestones, setMilestones] = useState<MilestoneItem[]>(() => {
    const saved = localStorage.getItem('kms_milestones');
    return saved ? JSON.parse(saved) : INITIAL_MILESTONES;
  });

  const [gameStats, setGameStats] = useState<GameStats>(() => {
    const saved = localStorage.getItem('kms_game_stats');
    return saved ? JSON.parse(saved) : DEFAULT_GAME_STATS;
  });

  const [milkIntakes, setMilkIntakes] = useState<MilkIntake[]>(() => {
    const saved = localStorage.getItem('kms_milk_intakes');
    return saved ? JSON.parse(saved) : DEFAULT_MILK_INTAKES;
  });

  const [recipes, setRecipes] = useState<MPASIRecipe[]>(() => {
    const saved = localStorage.getItem('kms_mpathy_recipes');
    return saved ? JSON.parse(saved) : INITIAL_RECIPES;
  });

  // --- Interaction States ---
  const [activeTab, setActiveTab] = useState<'tracker' | 'schedule' | 'milestones' | 'emergency' | 'momNotes'>('tracker');
  const [selectedMetric, setSelectedMetric] = useState<'weight' | 'length' | 'headCirc'>('weight');
  const [babyStatusText, setBabyStatusText] = useState<string>("Budi is smiling happily!");
  const [tamagotchiActionEffect, setTamagotchiActionEffect] = useState<string | null>(null);
  const [showLogModal, setShowLogModal] = useState<boolean>(false);
  const [showEditBabyModal, setShowEditBabyModal] = useState<boolean>(false);
  const [showStimulationModal, setShowStimulationModal] = useState<boolean>(false);
  const [activeStimulationIdx, setActiveStimulationIdx] = useState<number>(0);
  const [selectedStimulationViewMonth, setSelectedStimulationViewMonth] = useState<number | null>(null);

  // --- Mom's Log Inputs ---
  const [milkType, setMilkType] = useState<'breast_milk' | 'formula' | 'pumped_milk'>('breast_milk');
  const [milkAmount, setMilkAmount] = useState<string>("120");
  const [milkDuration, setMilkDuration] = useState<string>("15");
  const [milkSide, setMilkSide] = useState<'left' | 'right' | 'both'>('left');
  const [milkTime, setMilkTime] = useState<string>("10:30");
  const [milkDate, setMilkDate] = useState<string>("2026-05-25");

  // --- MPASI Custom Recipe Inputs ---
  const [recipeName, setRecipeName] = useState<string>("");
  const [recipeAge, setRecipeAge] = useState<number>(6);
  const [recipeTexture, setRecipeTexture] = useState<string>("Saring Lembut (Puree)");
  const [recipeIngredients, setRecipeIngredients] = useState<string>("");
  const [recipeInstructions, setRecipeInstructions] = useState<string>("");
  const [recipeNutrition, setRecipeNutrition] = useState<string>("Tinggi protein & vitamin alami");
  const [recipeFilterAge, setRecipeFilterAge] = useState<string>("all");
  const [showAddRecipeModal, setShowAddRecipeModal] = useState<boolean>(false);

  // --- Growth Inputs ---
  const [weightInput, setWeightInput] = useState<string>("7.0");
  const [lengthInput, setLengthInput] = useState<string>("64.0");
  const [headCircInput, setHeadCircInput] = useState<string>("41.5");
  const [ageMonthsInput, setAgeMonthsInput] = useState<string>("4");
  const [logNotesInput, setLogNotesInput] = useState<string>("");

  // --- Edit Baby Inputs ---
  const [babyName, setBabyName] = useState<string>(baby.name);
  const [babyBirthdate, setBabyBirthdate] = useState<string>(baby.birthdate);
  const [babyGender, setBabyGender] = useState<'boy' | 'girl'>(baby.gender);

  // --- AI Chat Drawer States ---
  const [isChatOpen, setIsChatOpen] = useState<boolean>(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      sender: "bot",
      text: `Halo! Saya AI Advisor Tumbuh Kembang dari KMS. Saya di sini untuk membantu Anda memantau milestones dan kesehatan bayi Anda berdasarkan standar Kementerian Kesehatan RI dan WHO.

Tanya saya tentang:
• Jadwal imunisasi anak
• Batuk, demam, atau masalah umum bayi
• Apakah tinggi & berat bayi Anda ideal?`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [chatInput, setChatInput] = useState<string>("");
  const [isChatTyping, setIsChatTyping] = useState<boolean>(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // --- Sync storage ---
  useEffect(() => {
    localStorage.setItem('kms_baby_info', JSON.stringify(baby));
    if (currentUser && !isSyncingRef.current) {
      saveUserData(currentUser.uid, { baby, gameStats });
    }
  }, [baby]);

  useEffect(() => {
    localStorage.setItem('kms_growth_records', JSON.stringify(records));
  }, [records]);

  useEffect(() => {
    localStorage.setItem('kms_vaccines', JSON.stringify(vaccines));
  }, [vaccines]);

  useEffect(() => {
    localStorage.setItem('kms_milestones', JSON.stringify(milestones));
  }, [milestones]);

  useEffect(() => {
    localStorage.setItem('kms_game_stats', JSON.stringify(gameStats));
    if (currentUser && !isSyncingRef.current) {
      saveUserData(currentUser.uid, { baby, gameStats });
    }
  }, [gameStats]);

  useEffect(() => {
    localStorage.setItem('kms_milk_intakes', JSON.stringify(milkIntakes));
  }, [milkIntakes]);

  useEffect(() => {
    localStorage.setItem('kms_mpathy_recipes', JSON.stringify(recipes));
  }, [recipes]);

  // Auth Observer to automatically load cloud records or back up guest records
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      setAuthLoading(true);
      if (user) {
        setCurrentUser(user);
        isSyncingRef.current = true;
        setIsCloudSyncing(true);
        try {
          const userDocRef = doc(db, 'users', user.uid);
          const userDoc = await getDoc(userDocRef);
          
          if (!userDoc.exists()) {
            console.log("Saving initial local guest session values to Firebase");
            await saveUserData(user.uid, { baby, gameStats });
            
            for (const rec of records) {
              await saveGrowthRecord(user.uid, rec);
            }
            for (const vac of vaccines) {
              await saveVaccineRecord(user.uid, vac);
            }
            for (const mil of milestones) {
              await saveMilestoneRecord(user.uid, mil);
            }
            for (const milk of milkIntakes) {
              await saveMilkIntakeRecord(user.uid, milk);
            }
            const customRecipes = recipes.filter(r => r.isCustom);
            for (const recp of customRecipes) {
              await saveRecipeRecord(user.uid, recp);
            }
          } else {
            const userData = userDoc.data();
            if (userData?.baby) setBaby(userData.baby);
            if (userData?.gameStats) setGameStats(userData.gameStats);

            const [grSnap, vacSnap, milSnap, milkSnap, recpSnap] = await Promise.all([
              getDocs(collection(db, 'users', user.uid, 'growthRecords')),
              getDocs(collection(db, 'users', user.uid, 'vaccines')),
              getDocs(collection(db, 'users', user.uid, 'milestones')),
              getDocs(collection(db, 'users', user.uid, 'milkIntakes')),
              getDocs(collection(db, 'users', user.uid, 'recipes'))
            ]);

            if (!grSnap.empty) {
              const grList = grSnap.docs.map(d => d.data() as GrowthRecord);
              setRecords(grList.sort((a,b) => a.date.localeCompare(b.date)));
            } else {
              setRecords([]);
            }

            if (!vacSnap.empty) {
              const vacList = vacSnap.docs.map(d => d.data() as VaccineItem);
              setVaccines(vacList.sort((a,b) => a.ageMonths - b.ageMonths));
            } else {
              setVaccines(INITIAL_VACCINES);
            }

            if (!milSnap.empty) {
              const milList = milSnap.docs.map(d => d.data() as MilestoneItem);
              setMilestones(milList.sort((a,b) => a.ageMonths - b.ageMonths));
            } else {
              setMilestones(INITIAL_MILESTONES);
            }

            if (!milkSnap.empty) {
              const milkList = milkSnap.docs.map(d => d.data() as MilkIntake);
              setMilkIntakes(milkList.sort((a,b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`)));
            } else {
              setMilkIntakes([]);
            }

            if (!recpSnap.empty) {
              const recpList = recpSnap.docs.map(d => d.data() as MPASIRecipe);
              const merged = [...recpList, ...INITIAL_RECIPES.filter(initR => !recpList.some(r => r.id === initR.id))];
              setRecipes(merged);
            } else {
              setRecipes(INITIAL_RECIPES);
            }
          }
        } catch (err) {
          console.error("Firebase fetch error, proceeding with local fallback", err);
        } finally {
          isSyncingRef.current = false;
          setIsCloudSyncing(false);
        }
      } else {
        setCurrentUser(null);
        const savedBaby = localStorage.getItem('kms_baby_info');
        setBaby(savedBaby ? JSON.parse(savedBaby) : DEFAULT_BABY);

        const savedRecords = localStorage.getItem('kms_growth_records');
        setRecords(savedRecords ? JSON.parse(savedRecords) : DEFAULT_GROWTH_RECORDS);

        const savedVaccines = localStorage.getItem('kms_vaccines');
        setVaccines(savedVaccines ? JSON.parse(savedVaccines) : INITIAL_VACCINES);

        const savedMilestones = localStorage.getItem('kms_milestones');
        setMilestones(savedMilestones ? JSON.parse(savedMilestones) : INITIAL_MILESTONES);

        const savedGame = localStorage.getItem('kms_game_stats');
        setGameStats(savedGame ? JSON.parse(savedGame) : DEFAULT_GAME_STATS);

        const savedMilk = localStorage.getItem('kms_milk_intakes');
        setMilkIntakes(savedMilk ? JSON.parse(savedMilk) : DEFAULT_MILK_INTAKES);

        const savedRecipes = localStorage.getItem('kms_mpathy_recipes');
        setRecipes(savedRecipes ? JSON.parse(savedRecipes) : INITIAL_RECIPES);
      }
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, [INITIAL_RECIPES, INITIAL_VACCINES, INITIAL_MILESTONES]);

  // Scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, isChatTyping]);

  // Calculate dynamic age string based on current user time
  const getBabyAgeText = () => {
    const birth = new Date(baby.birthdate);
    const now = new Date("2026-05-25"); // Anchor to modern timestamp given
    
    let diffYears = now.getFullYear() - birth.getFullYear();
    let diffMonths = now.getMonth() - birth.getMonth();
    let diffDays = now.getDate() - birth.getDate();

    if (diffDays < 0) {
      diffMonths -= 1;
      const prevMonth = new Date(now.getFullYear(), now.getMonth(), 0);
      diffDays += prevMonth.getDate();
    }
    if (diffMonths < 0) {
      diffYears -= 1;
      diffMonths += 12;
    }

    const yrText = diffYears > 0 ? `${diffYears} Yr ` : "";
    const moText = diffMonths > 0 ? `${diffMonths} Months ` : "";
    const dayText = diffDays > 0 ? `${diffDays} Days` : "";
    return `${yrText}${moText}${dayText || "Newborn"}`.trim();
  };

  const getBabyAgeInMonths = () => {
    const birth = new Date(baby.birthdate);
    const now = new Date("2026-05-25");
    const diffTime = Math.abs(now.getTime() - birth.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return parseFloat((diffDays / 30.4).toFixed(1));
  };

  const getShortStimulationTitle = (text: string) => {
    if (text.toLowerCase().includes("pillow") || text.toLowerCase().includes("bantal")) return "Latih Duduk (Pillow) 🛋️";
    if (text.toLowerCase().includes("finger toys") || text.toLowerCase().includes("mainan jari") || text.toLowerCase().includes("teether")) return "Mainan Jari Teether 🧸";
    if (text.toLowerCase().includes("baby noise") || text.toLowerCase().includes("suara")) return "Stimulasi Suara Humor 🗣️";
    if (text.toLowerCase().includes("color book") || text.toLowerCase().includes("buku")) return "Baca Buku Bergambar 📚";
    if (text.toLowerCase().includes("meraih") || text.toLowerCase().includes("reach")) return "Latih Meraih Mainan 🏃";
    if (text.toLowerCase().includes("miring") || text.toLowerCase().includes("roll")) return "Latih Miring & Tengkurap 🔄";
    if (text.toLowerCase().includes("telinga") || text.toLowerCase().includes("suara") || text.toLowerCase().includes("rattle")) return "Goyang Mainan Rattle 🪇";
    if (text.toLowerCase().includes("berguling") || text.toLowerCase().includes("guling")) return "Latih Berguling Mandiri 🔄";
    if (text.toLowerCase().includes("pindahkan") || text.toLowerCase().includes("pindah")) return "Pindahkan Mainan Tangan 🫱";
    if (text.toLowerCase().includes("cilukba") || text.toLowerCase().includes("peek")) return "Main Game Cilukba 🙈";
    if (text.toLowerCase().includes("bicara") || text.toLowerCase().includes("bicara") || text.toLowerCase().includes("story")) return "Dekap & Bacakan Cerita 📖";
    if (text.toLowerCase().includes("high-chair") || text.toLowerCase().includes("duduk tegak")) return "Duduk Tegak High-Chair 🪑";
    if (text.toLowerCase().includes("finger food") || text.toLowerCase().includes("fingerfood")) return "Beri Finger Food Lunak 🥕";
    if (text.toLowerCase().includes("tombol") || text.toLowerCase().includes("pijat")) return "Tekan Tombol Berbunyi 🎹";
    if (text.toLowerCase().includes("cermin") || text.toLowerCase().includes("mirror")) return "Bermain Cermin Interaktif 🪞";
    
    // fallback or translate
    return text.substring(0, 36) + (text.length > 36 ? "..." : "");
  };

  const getActiveSuggestiveActivity = () => {
    const age = Math.floor(getBabyAgeInMonths());
    const matchedAgeGroup = age > 6 ? 6 : (age < 0 ? 0 : age);
    const stimData = STIMULATIONS_BY_MONTH[matchedAgeGroup] || STIMULATIONS_BY_MONTH[4];
    const stimIdx = activeStimulationIdx % stimData.list.length;
    const item = stimData.list[stimIdx];
    return `${getShortStimulationTitle(item.text)}`;
  };

  // --- Gameplay Mechanisms (Gamification / Interactions) ---
  const addExp = (amount: number) => {
    setGameStats(prev => {
      const nextExp = prev.exp + amount;
      const nextLevel = Math.floor(nextExp / 100) + 1;
      return {
        ...prev,
        exp: nextExp,
        level: nextLevel > 6 ? 6 : nextLevel,
        happiness: Math.min(prev.happiness + 5, 100)
      };
    });
  };

  const playInteraction = (type: 'feed' | 'play' | 'sing' | 'cleandirty', detailText?: string, awardText?: string) => {
    let statModifier = {};
    let soundEmoji = "";

    if (type === 'feed') {
      setBabyStatusText(`${baby.name} is gulping down warm breastmilk! Delicious!`);
      statModifier = { health: 100, happiness: Math.min(gameStats.happiness + 10, 100) };
      soundEmoji = "🍼 DELICIOUS";
      addExp(15);
    } else if (type === 'play') {
      if (detailText) {
        setBabyStatusText(`Latih: "${detailText}". Budi merespons positif: ${awardText || 'Sangat gembira!'}`);
      } else {
        const playlines = [
          `You played Peek-a-boo! ${baby.name} is giggling!`,
          `Rattling baby keys! ${baby.name} gasps happily!`,
          `Tummy time support! Look at that posture!`
        ];
        setBabyStatusText(playlines[Math.floor(Math.random() * playlines.length)]);
      }
      statModifier = { happiness: 100 };
      soundEmoji = "🧸 STIMULATION!";
      addExp(25); // 25 EXP for specific scheduled stimulation games
    } else if (type === 'sing') {
      setBabyStatusText(`Singing "Nina Bobo". ${baby.name} yawned and fell into a peaceful sleep.`);
      statModifier = { happiness: Math.min(gameStats.happiness + 15, 100), health: Math.min(gameStats.health + 10, 100) };
      soundEmoji = "🎵 SLEEPY Zzz";
      addExp(10);
    }

    setTamagotchiActionEffect(soundEmoji);
    setGameStats(prev => ({
      ...prev,
      ...statModifier,
      lastInteraction: new Date().toISOString()
    }));

    setTimeout(() => {
      setTamagotchiActionEffect(null);
    }, 1800);
  };

  // Check off vaccines
  const toggleVaccine = (vaccineId: string) => {
    setVaccines(prev => prev.map(v => {
      if (v.id === vaccineId) {
        const nextCompleted = !v.completed;
        const updated = nextCompleted 
          ? { ...v, completed: nextCompleted, completedDate: new Date().toLocaleDateString() } 
          : { ...v, completed: nextCompleted, completedDate: undefined };
        
        if (nextCompleted) {
          // Just completed! Show game action and award EXP
          addExp(35);
          setTamagotchiActionEffect("💉 IMMUNE! +35 EXP");
          setTimeout(() => setTamagotchiActionEffect(null), 2000);
        }

        // Write to Firebase concurrently
        if (currentUser) {
          saveVaccineRecord(currentUser.uid, updated);
        }

        return updated;
      }
      return v;
    }));
  };

  // Check off milestones
  const toggleMilestone = (milestoneId: string) => {
    setMilestones(prev => prev.map(m => {
      if (m.id === milestoneId) {
        const nextCompleted = !m.completed;
        const updated = { ...m, completed: nextCompleted };
        if (nextCompleted) {
          addExp(40);
          setTamagotchiActionEffect("🌟 HERO COMPLETED! +40 EXP");
          setTimeout(() => setTamagotchiActionEffect(null), 2000);
        }

        // Write to Firebase concurrently
        if (currentUser) {
          saveMilestoneRecord(currentUser.uid, updated);
        }

        return updated;
      }
      return m;
    }));
  };

  // Record custom growth log
  const handleAddNewRecord = (e: React.FormEvent) => {
    e.preventDefault();
    const newRecord: GrowthRecord = {
      id: `g-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      ageMonths: parseFloat(ageMonthsInput) || 0,
      weight: parseFloat(weightInput) || 0,
      length: parseFloat(lengthInput) || 0,
      headCirc: parseFloat(headCircInput) || 0,
      notes: logNotesInput
    };

    setRecords(prev => [...prev, newRecord].sort((a, b) => a.ageMonths - b.ageMonths));
    setShowLogModal(false);
    setActiveTab('tracker');
    addExp(50); // Big check-up logging bonus
    setBabyStatusText(`Recorded new medical measurements! Look at ${baby.name} grow!`);
    setTamagotchiActionEffect("📏 LEVEL UP SCALE! +50 EXP");
    setTimeout(() => setTamagotchiActionEffect(null), 2000);
    
    // reset inputs
    setLogNotesInput("");

    // Save to Firestore concurrently
    if (currentUser) {
      saveGrowthRecord(currentUser.uid, newRecord);
    }
  };

  // Delete growth record
  const handleDeleteRecord = (id: string) => {
    setRecords(prev => prev.filter(r => r.id !== id));
    setBabyStatusText("Data catatan pengukuran berhasil dihapus.");
    if (currentUser) {
      deleteGrowthRecord(currentUser.uid, id);
    }
  };

  // --- Mom's Notebook Helpers ---
  const handleAddMilkIntake = (e: React.FormEvent) => {
    e.preventDefault();
    const newIntake: MilkIntake = {
      id: `milk-${Date.now()}`,
      date: milkDate,
      time: milkTime,
      type: milkType,
      amount: milkType !== 'breast_milk' ? (parseInt(milkAmount) || 0) : undefined,
      duration: milkType === 'breast_milk' ? (parseInt(milkDuration) || 0) : undefined,
      side: milkType === 'breast_milk' ? milkSide : undefined
    };
    setMilkIntakes(prev => [newIntake, ...prev].sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`)));
    
    // reset inputs (keep date)
    setMilkAmount("120");
    setMilkDuration("15");
    
    // gamification reward
    addExp(10);
    setBabyStatusText("Asupan susu bayi berhasil dicatat! Nutrisi terpenuhi 🍼");
    setTamagotchiActionEffect("🍼 SUSU LEZAT! +10 EXP");
    setTimeout(() => setTamagotchiActionEffect(null), 2000);

    // Save to Firestore concurrently
    if (currentUser) {
      saveMilkIntakeRecord(currentUser.uid, newIntake);
    }
  };

  const handleDeleteMilkIntake = (id: string) => {
    setMilkIntakes(prev => prev.filter(m => m.id !== id));
    setBabyStatusText("Log asupan susu berhasil dihapus.");
    if (currentUser) {
      deleteMilkIntakeRecord(currentUser.uid, id);
    }
  };

  const handleCreateRecipe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipeName.trim()) return;

    const newRecipe: MPASIRecipe = {
      id: `recipe-${Date.now()}`,
      name: recipeName,
      ageMonths: recipeAge,
      texture: recipeTexture,
      ingredients: recipeIngredients.split('\n').map(i => i.trim()).filter(Boolean),
      instructions: recipeInstructions.split('\n').map(i => i.trim()).filter(Boolean),
      nutritionValue: recipeNutrition || "Tinggi protein & gizi anak sehat",
      isCustom: true
    };

    setRecipes(prev => [newRecipe, ...prev]);
    setShowAddRecipeModal(false);

    // reset inputs
    setRecipeName("");
    setRecipeIngredients("");
    setRecipeInstructions("");
    setRecipeNutrition("Tinggi protein & vitamin alami");

    // gamification reward
    addExp(20);
    setBabyStatusText(`Resep harian "${recipeName}" sukses disimpan! Ibu Hebat! 🥕`);
    setTamagotchiActionEffect("🥕 MPASI BARU! +20 EXP");
    setTimeout(() => setTamagotchiActionEffect(null), 2000);

    // Save to Firestore concurrently
    if (currentUser) {
      saveRecipeRecord(currentUser.uid, newRecipe);
    }
  };

  const handleDeleteRecipe = (id: string) => {
    setRecipes(prev => prev.filter(r => r.id !== id));
    setBabyStatusText("Resep kustom berhasil dihapus.");
    if (currentUser) {
      import('firebase/firestore').then(({ deleteDoc, doc }) => {
        deleteDoc(doc(db, 'users', currentUser.uid, 'recipes', id));
      });
    }
  };

  // Edit general baby metadata
  const handleUpdateBabyValues = (e: React.FormEvent) => {
    e.preventDefault();
    setBaby({
      name: babyName,
      birthdate: babyBirthdate,
      gender: babyGender,
      avatarIcon: babyGender === 'boy' ? "👶" : "👧"
    });
    setShowEditBabyModal(false);
    setBabyStatusText(`${babyName}'s profile has been updated!`);
  };

  // --- Dynamic Avatar visual representation based on age ---
  // egg (0 mos) -> chick (1-3 mos) -> toddler 👶 (4-8) -> playground kid 🏃‍♂️ (9-12+)
  const selectTamagotchiSprite = () => {
    const age = getBabyAgeInMonths();
    if (age <= 1.0) return "🥚"; // Fresh hatched or hatching egg
    if (age <= 3.5) return "🐣"; // Baby check cute chick
    if (age <= 8.5) return "👶"; // Standard cute infant with pacifier
    return "👶🏼"; // Cute toddlers playing
  };

  // Standard health advisory analysis of last tracked metrics compared to WHO
  const getLastRecord = () => {
    if (records.length === 0) return null;
    return records[records.length - 1];
  };

  const getWHOReferenceForCurrentAge = () => {
    const lastRec = getLastRecord();
    if (!lastRec) return null;
    const roundedAge = Math.min(Math.max(Math.round(lastRec.ageMonths), 0), 12);
    return WHO_GROWTH_STANDARDS.find(std => std.ageMonths === roundedAge) || null;
  };

  // Analyze metrics against WHO median growth rates to advise parents
  const analyzeBabyMetrics = () => {
    const lastRec = getLastRecord();
    if (!lastRec) {
      return { 
        wStatus: { text: "NO DATA", color: "text-slate-400", sign: "● NO RECORDS" }, 
        lStatus: { text: "NO DATA", color: "text-slate-400", sign: "● NO RECORDS" }, 
        hStatus: { text: "NO DATA", color: "text-slate-400", sign: "● NO RECORDS" },
        generalAdvice: "Silakan tambahkan data tumbuh kembang bayi Anda untuk memulai analisis standar KMS Kemenkes.",
        clinicalClassification: "Belum Ada Data"
      };
    }

    const roundedAge = Math.min(Math.max(Math.round(lastRec.ageMonths), 0), 12);
    const whoStd = WHO_GROWTH_STANDARDS.find(std => std.ageMonths === roundedAge) || WHO_GROWTH_STANDARDS[0];
    const isBoy = baby.gender === 'boy';
    
    // 1. Calculate Weight SDs
    let w_sd3_neg = 0, w_sd2_neg = 0, w_sd1_neg = 0, w_sd1_pos = 0, w_sd2_pos = 0, w_sd3_pos = 0;
    if (isBoy) {
      const boysWeightZPoints: Record<number, {sd3_neg: number, sd2_neg: number, sd1_neg: number, sd1_pos: number, sd2_pos: number, sd3_pos: number}> = {
        0:  { sd3_neg: 2.1, sd2_neg: 2.5, sd1_neg: 2.9, sd1_pos: 3.9, sd2_pos: 4.4, sd3_pos: 5.0 },
        1:  { sd3_neg: 2.9, sd2_neg: 3.4, sd1_neg: 3.9, sd1_pos: 5.1, sd2_pos: 5.8, sd3_pos: 6.6 },
        2:  { sd3_neg: 3.8, sd2_neg: 4.3, sd1_neg: 4.9, sd1_pos: 6.3, sd2_pos: 7.1, sd3_pos: 8.0 },
        3:  { sd3_neg: 4.4, sd2_neg: 5.0, sd1_neg: 5.7, sd1_pos: 7.2, sd2_pos: 8.0, sd3_pos: 9.0 },
        4:  { sd3_neg: 4.9, sd2_neg: 5.6, sd1_neg: 6.2, sd1_pos: 7.8, sd2_pos: 8.7, sd3_pos: 9.7 },
        5:  { sd3_neg: 5.3, sd2_neg: 6.0, sd1_neg: 6.7, sd1_pos: 8.4, sd2_pos: 9.3, sd3_pos: 10.4 },
        6:  { sd3_neg: 5.7, sd2_neg: 6.4, sd1_neg: 7.1, sd1_pos: 8.8, sd2_pos: 9.8, sd3_pos: 10.9 },
        7:  { sd3_neg: 5.9, sd2_neg: 6.7, sd1_neg: 7.4, sd1_pos: 9.3, sd2_pos: 10.3, sd3_pos: 11.4 },
        8:  { sd3_neg: 6.2, sd2_neg: 6.9, sd1_neg: 7.7, sd1_pos: 9.6, sd2_pos: 10.7, sd3_pos: 11.9 },
        9:  { sd3_neg: 6.4, sd2_neg: 7.1, sd1_neg: 8.0, sd1_pos: 9.9, sd2_pos: 11.0, sd3_pos: 12.3 },
        10: { sd3_neg: 6.6, sd2_neg: 7.4, sd1_neg: 8.2, sd1_pos: 10.2, sd2_pos: 11.4, sd3_pos: 12.7 },
        11: { sd3_neg: 6.8, sd2_neg: 7.6, sd1_neg: 8.5, sd1_pos: 10.5, sd2_pos: 11.7, sd3_pos: 13.0 },
        12: { sd3_neg: 6.9, sd2_neg: 7.7, sd1_neg: 8.6, sd1_pos: 10.8, sd2_pos: 12.0, sd3_pos: 13.3 }
      };
      const pts = boysWeightZPoints[roundedAge] || boysWeightZPoints[12];
      w_sd3_neg = pts.sd3_neg;
      w_sd2_neg = pts.sd2_neg;
      w_sd1_neg = pts.sd1_neg;
      w_sd1_pos = pts.sd1_pos;
      w_sd2_pos = pts.sd2_pos;
      w_sd3_pos = pts.sd3_pos;
    } else {
      const girlsWeightZPoints: Record<number, {sd3_neg: number, sd2_neg: number, sd1_neg: number, sd1_pos: number, sd2_pos: number, sd3_pos: number}> = {
        0:  { sd3_neg: 2.0, sd2_neg: 2.4, sd1_neg: 2.8, sd1_pos: 3.7, sd2_pos: 4.2, sd3_pos: 4.8 },
        1:  { sd3_neg: 2.7, sd2_neg: 3.2, sd1_neg: 3.6, sd1_pos: 4.8, sd2_pos: 5.5, sd3_pos: 6.2 },
        2:  { sd3_neg: 3.4, sd2_neg: 3.9, sd1_neg: 4.5, sd1_pos: 5.8, sd2_pos: 6.6, sd3_pos: 7.5 },
        3:  { sd3_neg: 4.0, sd2_neg: 4.5, sd1_neg: 5.1, sd1_pos: 6.6, sd2_pos: 7.5, sd3_pos: 8.5 },
        4:  { sd3_neg: 4.4, sd2_neg: 5.0, sd1_neg: 5.7, sd1_pos: 7.2, sd2_pos: 8.2, sd3_pos: 9.3 },
        5:  { sd3_neg: 4.8, sd2_neg: 5.4, sd1_neg: 6.1, sd1_pos: 7.8, sd2_pos: 8.8, sd3_pos: 10.0 },
        6:  { sd3_neg: 5.1, sd2_neg: 5.7, sd1_neg: 6.5, sd1_pos: 8.2, sd2_pos: 9.3, sd3_pos: 10.6 },
        7:  { sd3_neg: 5.3, sd2_neg: 6.0, sd1_neg: 6.8, sd1_pos: 8.6, sd2_pos: 9.8, sd3_pos: 11.1 },
        8:  { sd3_neg: 5.6, sd2_neg: 6.3, sd1_neg: 7.0, sd1_pos: 9.0, sd2_pos: 10.2, sd3_pos: 11.6 },
        9:  { sd3_neg: 5.8, sd2_neg: 6.5, sd1_neg: 7.3, sd1_pos: 9.3, sd2_pos: 10.5, sd3_pos: 12.0 },
        10: { sd3_neg: 5.9, sd2_neg: 6.7, sd1_neg: 7.5, sd1_pos: 9.6, sd2_pos: 10.9, sd3_pos: 12.4 },
        11: { sd3_neg: 6.1, sd2_neg: 6.9, sd1_neg: 7.7, sd1_pos: 9.9, sd2_pos: 11.2, sd3_pos: 12.8 },
        12: { sd3_neg: 6.3, sd2_neg: 7.0, sd1_neg: 7.9, sd1_pos: 10.1, sd2_pos: 11.5, sd3_pos: 13.1 }
      };
      const pts = girlsWeightZPoints[roundedAge] || girlsWeightZPoints[12];
      w_sd3_neg = pts.sd3_neg;
      w_sd2_neg = pts.sd2_neg;
      w_sd1_neg = pts.sd1_neg;
      w_sd1_pos = pts.sd1_pos;
      w_sd2_pos = pts.sd2_pos;
      w_sd3_pos = pts.sd3_pos;
    }

    // Weight classification according to Kemenkes:
    let wText = "";
    let wColor = "";
    let wSign = "";
    const wVal = lastRec.weight;
    if (wVal < w_sd3_neg) {
      wText = "Sangat Kurang";
      wColor = "text-[#d64141]";
      wSign = "▼ BB SANGAT KURANG";
    } else if (wVal >= w_sd3_neg && wVal < w_sd2_neg) {
      wText = "Kurang (Underweight)";
      wColor = "text-[#ff6b6b]";
      wSign = "▼ BB KURANG";
    } else if (wVal >= w_sd2_neg && wVal <= w_sd1_pos) {
      wText = "Normal";
      wColor = "text-[#2ec4b6]";
      wSign = "● BB NORMAL";
    } else if (wVal > w_sd1_pos && wVal <= w_sd2_pos) {
      wText = "Risiko Overweight";
      wColor = "text-[#ffca28]";
      wSign = "▲ RISIKO LEBIH";
    } else {
      wText = "Obesitas (Overweight)";
      wColor = "text-[#d64141]";
      wSign = "▲ BB SANGAT LEBIH";
    }

    // 2. Calculate Length SDs
    let l_median = isBoy ? whoStd.boyLength : whoStd.girlLength;
    let l_sd = 1.8 + 0.05 * roundedAge;
    let l_sd2_neg = l_median - 2 * l_sd;
    let l_sd1_neg = l_median - 1 * l_sd;
    let l_sd1_pos = l_median + 1 * l_sd;
    let l_sd2_pos = l_median + 2 * l_sd;
    
    let lText = "";
    let lColor = "";
    let lSign = "";
    const lVal = lastRec.length;
    if (lVal < l_sd2_neg) {
      lText = "Sangat Pendek / Stunted";
      lColor = "text-[#d64141]";
      lSign = "▼ TINGGI SANGAT KURANG";
    } else if (lVal >= l_sd2_neg && lVal < l_sd1_neg) {
      lText = "Pendek (Stunted)";
      lColor = "text-[#ff6b6b]";
      lSign = "▼ TINGGI KURANG";
    } else if (lVal >= l_sd1_neg && lVal <= l_sd2_pos) {
      lText = "Normal";
      lColor = "text-[#2ec4b6]";
      lSign = "● TINGGI NORMAL";
    } else {
      lText = "Tinggi";
      lColor = "text-[#2ec4b6]";
      lSign = "▲ TINGGI SANGAT LEBIH";
    }

    // 3. Calculate Head SDs
    let h_median = isBoy ? whoStd.boyHeadCirc : whoStd.girlHeadCirc;
    let h_sd = 1.1 + 0.01 * roundedAge;
    let h_sd2_neg = h_median - 2 * h_sd;
    let h_sd2_pos = h_median + 2 * h_sd;
    
    let hText = "";
    let hColor = "";
    let hSign = "";
    const hVal = lastRec.headCirc;
    if (hVal < h_sd2_neg) {
      hText = "Mikrosefali";
      hColor = "text-[#d64141]";
      hSign = "▼ LINGKAR PERSENTIL RENDAH";
    } else if (hVal >= h_sd2_neg && hVal <= h_sd2_pos) {
      hText = "Normal";
      hColor = "text-[#2ec4b6]";
      hSign = "● LINGKAR NORMAL";
    } else {
      hText = "Makrosefali";
      hColor = "text-[#d64141]";
      hSign = "▲ LINGKAR PERSENTIL TINGGI";
    }

    // Advice text
    let generalAdvice = `Hebat! Tumbuh kembang ${baby.name} terpantau dalam kondisi baik. `;
    if (wVal < w_sd2_neg) {
      generalAdvice = `Berat badan ${baby.name} berada Di Bawah Garis Merah (BGM) atau di bawah rata-rata WHO. Pertimbangkan konsultasi menyusui, pemberian ASI lebih intensif, atau MPASI kaya zat besi (jika sudah usia >6 bulan). `;
    } else if (wVal > w_sd1_pos) {
      generalAdvice = `Berat badan ${baby.name} di atas median WHO (+1 SD). Jika mendapatkan ASI eksklusif, hal ini sangat normal dan sehat. Tetap pantau berat badan secara berkala. `;
    } else {
      generalAdvice = `Berat badan ${baby.name} sangat ideal dan sesuai dengan standar KMS Kemenkes. Pertahankan pola makan/menyusui yang sehat dan ikuti jadwal imunisasi rutin. `;
    }

    if (lVal < l_sd1_neg) {
      generalAdvice += `Serta pastikan stimulasi motorik halus dan asupan gizi yang kaya kalsium dan vitamin D untuk mendukung pertumbuhan fisiknya yang optimal.`;
    }

    return {
      wStatus: { text: wText, color: wColor, sign: wSign },
      lStatus: { text: lText, color: lColor, sign: lSign },
      hStatus: { text: hText, color: hColor, sign: hSign },
      generalAdvice,
      clinicalClassification: `Status: berat badan Anda menurut umur ${wVal >= w_sd2_neg && wVal <= w_sd1_pos ? 'Normal' : wText.toLowerCase()}`
    };
  };

  const analysis = analyzeBabyMetrics();
  const lastRec = getLastRecord();

  // --- Recharts Chart Formatting ---
  const getChartData = () => {
    return WHO_GROWTH_STANDARDS.map(std => {
      const match = records.find(r => Math.round(r.ageMonths) === std.ageMonths);
      const isBoy = baby.gender === 'boy';
      
      let median = 0;
      let sd3_neg = 0, sd2_neg = 0, sd1_neg = 0;
      let sd1_pos = 0, sd2_pos = 0, sd3_pos = 0;
      let babyVal: number | null = null;

      if (selectedMetric === 'weight') {
        median = isBoy ? std.boyWeight : std.girlWeight;
        babyVal = match ? match.weight : null;
        
        if (isBoy) {
          const boysWeightZPoints: Record<number, {sd3_neg: number, sd2_neg: number, sd1_neg: number, sd1_pos: number, sd2_pos: number, sd3_pos: number}> = {
            0:  { sd3_neg: 2.1, sd2_neg: 2.5, sd1_neg: 2.9, sd1_pos: 3.9, sd2_pos: 4.4, sd3_pos: 5.0 },
            1:  { sd3_neg: 2.9, sd2_neg: 3.4, sd1_neg: 3.9, sd1_pos: 5.1, sd2_pos: 5.8, sd3_pos: 6.6 },
            2:  { sd3_neg: 3.8, sd2_neg: 4.3, sd1_neg: 4.9, sd1_pos: 6.3, sd2_pos: 7.1, sd3_pos: 8.0 },
            3:  { sd3_neg: 4.4, sd2_neg: 5.0, sd1_neg: 5.7, sd1_pos: 7.2, sd2_pos: 8.0, sd3_pos: 9.0 },
            4:  { sd3_neg: 4.9, sd2_neg: 5.6, sd1_neg: 6.2, sd1_pos: 7.8, sd2_pos: 8.7, sd3_pos: 9.7 },
            5:  { sd3_neg: 5.3, sd2_neg: 6.0, sd1_neg: 6.7, sd1_pos: 8.4, sd2_pos: 9.3, sd3_pos: 10.4 },
            6:  { sd3_neg: 5.7, sd2_neg: 6.4, sd1_neg: 7.1, sd1_pos: 8.8, sd2_pos: 9.8, sd3_pos: 10.9 },
            7:  { sd3_neg: 5.9, sd2_neg: 6.7, sd1_neg: 7.4, sd1_pos: 9.3, sd2_pos: 10.3, sd3_pos: 11.4 },
            8:  { sd3_neg: 6.2, sd2_neg: 6.9, sd1_neg: 7.7, sd1_pos: 9.6, sd2_pos: 10.7, sd3_pos: 11.9 },
            9:  { sd3_neg: 6.4, sd2_neg: 7.1, sd1_neg: 8.0, sd1_pos: 9.9, sd2_pos: 11.0, sd3_pos: 12.3 },
            10: { sd3_neg: 6.6, sd2_neg: 7.4, sd1_neg: 8.2, sd1_pos: 10.2, sd2_pos: 11.4, sd3_pos: 12.7 },
            11: { sd3_neg: 6.8, sd2_neg: 7.6, sd1_neg: 8.5, sd1_pos: 10.5, sd2_pos: 11.7, sd3_pos: 13.0 },
            12: { sd3_neg: 6.9, sd2_neg: 7.7, sd1_neg: 8.6, sd1_pos: 10.8, sd2_pos: 12.0, sd3_pos: 13.3 }
          };
          const pts = boysWeightZPoints[std.ageMonths] || boysWeightZPoints[12];
          sd3_neg = pts.sd3_neg;
          sd2_neg = pts.sd2_neg;
          sd1_neg = pts.sd1_neg;
          sd1_pos = pts.sd1_pos;
          sd2_pos = pts.sd2_pos;
          sd3_pos = pts.sd3_pos;
        } else {
          const girlsWeightZPoints: Record<number, {sd3_neg: number, sd2_neg: number, sd1_neg: number, sd1_pos: number, sd2_pos: number, sd3_pos: number}> = {
            0:  { sd3_neg: 2.0, sd2_neg: 2.4, sd1_neg: 2.8, sd1_pos: 3.7, sd2_pos: 4.2, sd3_pos: 4.8 },
            1:  { sd3_neg: 2.7, sd2_neg: 3.2, sd1_neg: 3.6, sd1_pos: 4.8, sd2_pos: 5.5, sd3_pos: 6.2 },
            2:  { sd3_neg: 3.4, sd2_neg: 3.9, sd1_neg: 4.5, sd1_pos: 5.8, sd2_pos: 6.6, sd3_pos: 7.5 },
            3:  { sd3_neg: 4.0, sd2_neg: 4.5, sd1_neg: 5.1, sd1_pos: 6.6, sd2_pos: 7.5, sd3_pos: 8.5 },
            4:  { sd3_neg: 4.4, sd2_neg: 5.0, sd1_neg: 5.7, sd1_pos: 7.2, sd2_pos: 8.2, sd3_pos: 9.3 },
            5:  { sd3_neg: 4.8, sd2_neg: 5.4, sd1_neg: 6.1, sd1_pos: 7.8, sd2_pos: 8.8, sd3_pos: 10.0 },
            6:  { sd3_neg: 5.1, sd2_neg: 5.7, sd1_neg: 6.5, sd1_pos: 8.2, sd2_pos: 9.3, sd3_pos: 10.6 },
            7:  { sd3_neg: 5.3, sd2_neg: 6.0, sd1_neg: 6.8, sd1_pos: 8.6, sd2_pos: 9.8, sd3_pos: 11.1 },
            8:  { sd3_neg: 5.6, sd2_neg: 6.3, sd1_neg: 7.0, sd1_pos: 9.0, sd2_pos: 10.2, sd3_pos: 11.6 },
            9:  { sd3_neg: 5.8, sd2_neg: 6.5, sd1_neg: 7.3, sd1_pos: 9.3, sd2_pos: 10.5, sd3_pos: 12.0 },
            10: { sd3_neg: 5.9, sd2_neg: 6.7, sd1_neg: 7.5, sd1_pos: 9.6, sd2_pos: 10.9, sd3_pos: 12.4 },
            11: { sd3_neg: 6.1, sd2_neg: 6.9, sd1_neg: 7.7, sd1_pos: 9.9, sd2_pos: 11.2, sd3_pos: 12.8 },
            12: { sd3_neg: 6.3, sd2_neg: 7.0, sd1_neg: 7.9, sd1_pos: 10.1, sd2_pos: 11.5, sd3_pos: 13.1 }
          };
          const pts = girlsWeightZPoints[std.ageMonths] || girlsWeightZPoints[12];
          sd3_neg = pts.sd3_neg;
          sd2_neg = pts.sd2_neg;
          sd1_neg = pts.sd1_neg;
          sd1_pos = pts.sd1_pos;
          sd2_pos = pts.sd2_pos;
          sd3_pos = pts.sd3_pos;
        }
      } else if (selectedMetric === 'length') {
        median = isBoy ? std.boyLength : std.girlLength;
        babyVal = match ? match.length : null;
        
        const sdVal = 1.8 + 0.05 * std.ageMonths;
        sd3_neg = parseFloat((median - 3 * sdVal).toFixed(1));
        sd2_neg = parseFloat((median - 2 * sdVal).toFixed(1));
        sd1_neg = parseFloat((median - 1 * sdVal).toFixed(1));
        sd1_pos = parseFloat((median + 1 * sdVal).toFixed(1));
        sd2_pos = parseFloat((median + 2 * sdVal).toFixed(1));
        sd3_pos = parseFloat((median + 3 * sdVal).toFixed(1));
      } else {
        median = isBoy ? std.boyHeadCirc : std.girlHeadCirc;
        babyVal = match ? match.headCirc : null;
        
        const sdVal = 1.1 + 0.01 * std.ageMonths;
        sd3_neg = parseFloat((median - 3 * sdVal).toFixed(1));
        sd2_neg = parseFloat((median - 2 * sdVal).toFixed(1));
        sd1_neg = parseFloat((median - 1 * sdVal).toFixed(1));
        sd1_pos = parseFloat((median + 1 * sdVal).toFixed(1));
        sd2_pos = parseFloat((median + 2 * sdVal).toFixed(1));
        sd3_pos = parseFloat((median + 3 * sdVal).toFixed(1));
      }

      return {
        age: `Mo ${std.ageMonths}`,
        "-3 SD": sd3_neg,
        "-2 SD": sd2_neg,
        "-1 SD": sd1_neg,
        "Median": median,
        "+1 SD": sd1_pos,
        "+2 SD": sd2_pos,
        "+3 SD": sd3_pos,
        "Baby's Val": babyVal
      };
    });
  };

  // --- AI Consultation Integration ---
  const handleAISendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: chatInput,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setChatMessages(prev => [...prev, userMsg]);
    setIsChatTyping(true);
    const userQuery = chatInput;
    setChatInput("");

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          babyInfo: {
            name: baby.name,
            birthdate: baby.birthdate,
            ageText: getBabyAgeText(),
            weight: lastRec?.weight,
            length: lastRec?.length,
            headCirc: lastRec?.headCirc
          },
          message: userQuery,
          chatHistory: chatMessages.slice(-5) // Send some context history
        })
      });

      const data = await response.json();
      const aiResponse: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: "bot",
        text: data.text || "Failed to analyze your concern. Please try again.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setChatMessages(prev => [...prev, aiResponse]);
    } catch (err) {
      console.error(err);
      const errResponse: ChatMessage = {
        id: `err-${Date.now()}`,
        sender: "bot",
        text: "Koneksi ke server terputus. Pastikan server Anda aktif untuk melakukan konsultasi real-time.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setChatMessages(prev => [...prev, errResponse]);
    } finally {
      setIsChatTyping(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FDF6EC] text-[#333] font-sans antialiased p-3 sm:p-6 pb-20">
      
      {/* --- RETRO CLOUD AUTH & SYNC BAR --- */}
      <div className="max-w-7xl mx-auto mb-4 bg-[#FFFBEC] border-4 border-[#333] p-3 shadow-[4px_4px_0_#333] flex flex-col md:flex-row justify-between items-center gap-3 select-none">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-slate-100 border-2 border-[#333] flex items-center justify-center font-bold text-lg overflow-hidden shrink-0 shadow-[1px_1px_0_#333]">
            {currentUser?.photoURL ? (
              <img src={currentUser.photoURL} alt="Avatar" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
            ) : (
              "👤"
            )}
          </div>
          <div className="text-left">
            <div className="text-[11px] font-black uppercase text-[#111] flex items-center gap-1.5 leading-tight">
              {currentUser ? (
                <>
                  <span>Akun Terhubung: {currentUser.displayName || currentUser.email}</span>
                  <span className="text-[9px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded-full border border-emerald-300 font-mono font-bold font-retro animate-pulse">
                    {isCloudSyncing ? "⏳ SINKRON..." : "☁️ CLOUD SYNCED"}
                  </span>
                </>
              ) : (
                <>
                  <span className="text-amber-700">⚠️ Mode Guest (Penyimpanan Lokal)</span>
                </>
              )}
            </div>
            <p className="text-[9px] font-bold text-slate-500 font-mono leading-none mt-0.5">
              {currentUser 
                ? "Seluruh data KMS Anda aman tersimpan dan ter-sinkronisasi di cloud secara real-time." 
                : "Masuk dengan Google untuk mengamankan dan mensimulasikan data rekam medis, imunisasi, kuis & MPASI di Cloud."}
            </p>
          </div>
        </div>

        <div className="shrink-0">
          {authLoading ? (
            <div className="text-xs font-mono font-bold animate-pulse text-indigo-600">Checking session...</div>
          ) : currentUser ? (
            <button
              onClick={async () => {
                if (window.confirm("Apakah Anda yakin ingin keluar? Sesi lokal Anda akan kembali ke data dummy default.")) {
                  await logoutUser();
                }
              }}
              className="pixel-btn bg-[#FFD3B6] hover:bg-[#ffbfa3] text-[9px] sm:text-[10px] font-black uppercase text-[#111] py-1.5 px-3 border-2 border-[#333] shadow-[2px_2px_0_#333] transition-all"
            >
              🚪 Keluar Akun
            </button>
          ) : (
            <button
              onClick={async () => {
                try {
                  await loginWithGoogle();
                } catch (e) {
                  alert("Gagal login dengan Google. Hubungkan koneksi atau coba sesaat lagi.");
                }
              }}
              className="pixel-btn bg-[#A8D8B9] hover:bg-[#8ecba2] text-[9px] sm:text-[10px] font-black uppercase text-[#111] py-1.5 px-3 border-2 border-[#333] shadow-[2px_2px_0_#333] transition-all flex items-center gap-1"
            >
              🌐 Hubungkan Google Cloud
            </button>
          )}
        </div>
      </div>
      
      {/* --- CONFETTI / DYNAMIC PIXEL GAME FX --- */}
      {tamagotchiActionEffect && (
        <div className="fixed inset-0 pointer-events-none z-50 flex items-center justify-center">
          <motion.div 
            initial={{ scale: 0.3, opacity: 0, y: 50 }}
            animate={{ scale: 1.2, opacity: 1, y: -40 }}
            exit={{ opacity: 0 }}
            className="bg-[#A8E6CF] text-[#333] font-retro text-xs p-4 border-4 border-[#333] shadow-[4px_4px_0_#333] z-50"
          >
            {tamagotchiActionEffect}
          </motion.div>
        </div>
      )}

      {/* --- DASHBOARD HEADER PANEL (REVAMPED & TIDIED) --- */}
      <header className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-stretch sm:items-center bg-white border-4 border-[#333] p-4 shadow-[4px_4px_0_#333] mb-6 gap-4 animate-fadeIn">
        <div className="flex items-center space-x-3.5">
          <div className="w-14 h-14 bg-amber-100 border-2 border-[#333] flex items-center justify-center font-bold text-3xl select-none shrink-0 shadow-[2px_2px_0_#333]">
            {baby.gender === 'boy' ? "👶" : "👧"}
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-lg sm:text-xl font-black tracking-tight uppercase font-display select-none text-slate-950 leading-tight">
                KMS {baby.name}
              </h1>
              <button 
                onClick={() => setShowEditBabyModal(true)}
                className="text-[9px] font-black uppercase text-indigo-600 hover:text-indigo-800 underline active:translate-y-[0.5px]"
              >
                ✏️ Edit
              </button>
            </div>
            <p className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase leading-none mt-1 font-mono select-none">
              Parent Level {gameStats.level} • {getBabyAgeText()} • {baby.gender === 'boy' ? "Laki-laki" : "Perempuan"}
            </p>
          </div>
        </div>

        <div className="flex gap-2 shrink-0 self-stretch sm:self-auto">
          <button 
            onClick={() => setShowLogModal(true)}
            className="flex-1 sm:flex-none pixel-btn bg-[#A8E6CF] hover:bg-[#8ee0be] text-[11px] font-black uppercase text-[#111] py-2 px-3.5 flex items-center justify-center gap-1.5 shadow-[2px_2px_0_#333] transition-colors"
            id="btn-log-entry"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah Data KMS
          </button>

          <button 
            onClick={() => setIsChatOpen(!isChatOpen)}
            className={`flex-1 sm:flex-none pixel-btn text-[11px] font-black uppercase text-[#333] py-2 px-3.5 flex items-center justify-center gap-1.5 shadow-[2px_2px_0_#333] transition-colors ${isChatOpen ? 'bg-amber-100 text-amber-900' : 'bg-[#DCE7F3] hover:bg-[#c2d7ed]'}`}
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" /> Tanya AI Advisor
          </button>
        </div>
      </header>

      {/* --- MAIN SPLIT CONTAINER --- */}
      <main className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: THE HIGHLIGHT TAMAGOTCHI GAME CORE (Lg: 5 columns) */}
        <section className={`col-span-1 lg:col-span-5 flex flex-col space-y-6 ${activeTab === 'momNotes' || activeTab === 'emergency' ? 'hidden' : ''}`}>
          
          {/* Virtual Handheld Game Screen Container */}
          <div className="bg-[#FFB347] p-4 pixel-border-lg rounded-tl-xl rounded-br-xl">
            
            {/* Handheld Game Title/Status LED */}
            <div className="flex justify-between items-center bg-transparent border-b-2 border-[#333] pb-2 mb-3 font-retro text-[8px] text-[#333] font-bold">
              <span className="tracking-widest flex items-center gap-1">🎮 SMART-KMS BANDAI</span>
              <span className="animate-pulse text-[#d64141]">● ONLINE</span>
            </div>

            {/* Handheld Green LCD Screen */}
            <div className="handheld-screen h-72 flex flex-col items-center justify-between p-4 relative">
              
              {/* Battery and State indicator */}
              <div className="absolute top-2 left-2 flex items-center space-x-1 font-retro text-[7px] text-[#2c4745] font-black">
                <Heart className="w-3 h-3 fill-red-600 stroke-none" />
                <span>HP: {gameStats.health}%</span>
              </div>
              <div className="absolute top-2 right-2 font-retro text-[7px] text-[#2c4745] font-black">
                <span>EXP: {gameStats.exp % 100}/100</span>
              </div>

              {/* Central Floating Baby Character */}
              <div className="flex-1 flex flex-col items-center justify-center mt-6">
                
                {/* Visual Avatar with bounce animation */}
                <div className="relative w-36 h-36 flex items-center justify-center">
                  
                  {/* Outer Orbit Spark or Clean bubble */}
                  <div className="absolute inset-0 bg-white/25 rounded-full border-2 border-dashed border-[#222] opacity-60 animate-[spin-pixel_10s_linear_infinite]" />
                  
                  {/* Main Sprite */}
                  <span className="text-7xl animate-pixel-bounce relative drop-shadow-md select-none">
                    {selectTamagotchiSprite()}
                  </span>
                </div>

                {/* Growth indicator badge */}
                <div className="mt-2 bg-white/95 px-3 py-1.5 border-2 border-[#333] shadow-[2px_2px_0_#333] text-[9px] font-retro font-black uppercase text-[#e15907] select-none text-center max-w-[95%]">
                  🎯 TARGET: {getActiveSuggestiveActivity()}
                </div>
              </div>

              {/* Interactive Status Text Box */}
              <div className="w-full bg-[#f1fcfb] p-2 border-2 border-[#333] flex items-center space-x-2 rounded">
                <span className="text-sm select-none">💬</span>
                <p className="text-[10px] font-mono font-bold leading-tight text-emerald-950">
                  {babyStatusText}
                </p>
              </div>

              <div className="absolute bottom-1 right-2 text-[7px] font-mono uppercase text-[#2c4745] select-none">
                Lahir: {baby.birthdate}
              </div>
            </div>

            {/* Tamagotchi Physical Game Console Controls */}
            <div className="mt-4 grid grid-cols-3 gap-3">
              <button 
                onClick={() => playInteraction('feed')}
                className="pixel-btn bg-white hover:bg-slate-100 flex flex-col items-center justify-center p-2 text-center rounded shadow-[2px_2px_0_#333]"
              >
                <span className="text-base">🍼</span>
                <span className="text-[9px] font-black font-display tracking-tight text-[#111] uppercase mt-1">BERI SUSU</span>
              </button>
              
              <button 
                onClick={() => setShowStimulationModal(true)}
                className="pixel-btn bg-white hover:bg-slate-100 flex flex-col items-center justify-center p-2 text-center rounded shadow-[2px_2px_0_#333] border-2 border-dashed border-orange-400"
              >
                <span className="text-base animate-pulse">🧸</span>
                <span className="text-[9px] font-black font-display tracking-tight text-orange-600 uppercase mt-1">BERMAIN</span>
              </button>

              <button 
                onClick={() => playInteraction('sing')}
                className="pixel-btn bg-white hover:bg-slate-100 flex flex-col items-center justify-center p-2 text-center rounded shadow-[2px_2px_0_#333]"
              >
                <span className="text-base">🎵</span>
                <span className="text-[9px] font-black font-display tracking-tight text-[#111] uppercase mt-1">NINA BOBO</span>
              </button>
            </div>

            {/* QUICK SCREENS ENTRY POINTS */}
            <div className="mt-4 pt-3.5 border-t-2 border-dashed border-[#333]/30 flex flex-col gap-2">
              <button 
                onClick={() => {
                  setActiveTab('momNotes');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`w-full pixel-btn bg-[#FFD3B6] hover:bg-orange-200 text-xs font-black uppercase text-slate-900 py-3.5 flex items-center justify-center gap-2 shadow-[2px_2px_0_#333] transition-all`}
              >
                <BookOpen className="w-4 h-4 text-orange-600 animate-bounce" />
                <span>📔 Buka Buku KIA (Catatan Ibu & MPASI) ➔</span>
              </button>

              <button 
                onClick={() => {
                  setActiveTab('emergency');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`w-full pixel-btn bg-[#FF8B94] hover:bg-rose-400 text-xs font-black uppercase text-white py-3.5 flex items-center justify-center gap-2 shadow-[2px_2px_0_#333] transition-all`}
              >
                <ShieldAlert className="w-4 h-4 text-white" />
                <span>🆘 Buka Panduan Medis Darurat ➔</span>
              </button>
            </div>
          </div>

          {/* Core Growth Statistics Panel (KMS Quick Triage) */}
          <div className="bg-white p-4 pixel-border">
            <h3 className="text-xs font-black uppercase tracking-wider font-display mb-3 text-[#333] flex items-center justify-between">
              <span>📊 DOKUMEN KMS MAJU (KEMENKES)</span>
              <span className="text-[#FFB347] font-mono font-normal">WHO Standard</span>
            </h3>

            {records.length > 0 ? (
              <div className="grid grid-cols-3 gap-3">
                
                {/* Weight Stats */}
                <div className="stat-card">
                  <span className="text-[9px] font-bold text-gray-400 uppercase tracking-tight flex items-center gap-1">
                    <Scale className="w-3 h-3 text-[#333]" /> Berat Badan
                  </span>
                  <span className="text-lg font-black mt-1 select-none">
                    {lastRec?.weight} <span className="text-[10px] font-normal font-sans">kg</span>
                  </span>
                  <span className={`text-[8px] font-bold font-mono mt-1 ${analysis.wStatus.color}`}>
                    {analysis.wStatus.sign}
                  </span>
                </div>

                {/* Length Stats */}
                <div className="stat-card">
                  <span className="text-[9px] font-bold text-gray-400 uppercase tracking-tight flex items-center gap-1">
                    <Ruler className="w-3 h-3 text-[#333]" /> Tinggi Badan
                  </span>
                  <span className="text-lg font-black mt-1 select-none">
                    {lastRec?.length} <span className="text-[10px] font-normal font-sans">cm</span>
                  </span>
                  <span className={`text-[8px] font-bold font-mono mt-1 ${analysis.lStatus.color}`}>
                    {analysis.lStatus.sign}
                  </span>
                </div>

                {/* Head circumference stats */}
                <div className="stat-card">
                  <span className="text-[9px] font-bold text-gray-400 uppercase tracking-tight flex items-center gap-1">
                    <Activity className="w-3 h-3 text-[#333]" /> Lingkar Kepala
                  </span>
                  <span className="text-lg font-black mt-1 select-none">
                    {lastRec?.headCirc} <span className="text-[10px] font-normal font-sans">cm</span>
                  </span>
                  <span className={`text-[8px] font-bold font-mono mt-1 ${analysis.hStatus.color}`}>
                    {analysis.hStatus.sign}
                  </span>
                </div>

              </div>
            ) : (
              <div className="text-center p-4">
                <p className="text-xs text-slate-400 font-bold mb-2">Tidak Ada Data Tumbuh Kembang</p>
                <button onClick={() => setShowLogModal(true)} className="pixel-btn bg-[#A8E6CF] text-[10px] py-1">
                  Tambah metrik sekarang
                </button>
              </div>
            )}

            {/* Diagnostic Triage Text */}
            <div className="mt-3 bg-[#FDF6EC] border-2 border-[#333] p-3 text-[11px] font-mono leading-relaxed rounded text-slate-700 flex items-start space-x-2">
              <span className="text-base select-none">🩺</span>
              <div>
                <strong className="text-slate-900 block font-display uppercase text-[10px] mb-1">
                  Analisis Triage Pediatrik (KMS):
                </strong>
                {analysis.generalAdvice}
              </div>
            </div>
          </div>

          {/* Gamified Parenting Level Tracker Card */}
          <div className="bg-[#DCE7F3] pixel-border p-4">
            <div className="flex justify-between items-center mb-2">
              <span className="text-xs font-black uppercase font-display flex items-center gap-1">
                <Award className="w-4 h-4 text-[#e2aa1e]" /> Progres Level EXP Pengasuhan
              </span>
              <span className="text-[10px] font-bold font-mono">
                Level {gameStats.level} / 6
              </span>
            </div>
            
            {/* Custom Pixel Progress Bar */}
            <div className="w-full h-5 bg-white border-2 border-[#333] relative">
              <div 
                className="progress-fill" 
                style={{ width: `${Math.min(gameStats.exp % 100, 100)}%` }} 
              />
              <span className="absolute inset-0 flex items-center justify-center font-retro text-[8px] font-bold tracking-widest text-slate-800 drop-shadow select-none">
                EXP {gameStats.exp % 100} / 100
              </span>
            </div>
            <p className="text-[10px] font-mono font-medium text-slate-500 mt-2 block leading-snug">
              Lengkapi log tumbuh kembang, centang milestones atau imunisasi untuk mendapatkan EXP pengasuhan dan naik level! 
            </p>
          </div>

        </section>

        {/* RIGHT COLUMN: GRAPHS & TABBED TRACKING SYSTEMS (Lg: 7 columns) */}
        <section className={`col-span-1 flex flex-col space-y-6 ${activeTab === 'momNotes' || activeTab === 'emergency' ? 'col-span-12 lg:col-span-12' : 'lg:col-span-7'}`}>
          
          {/* Main Chart Card - Custom Visual Weight comparison */}
          {activeTab !== 'momNotes' && activeTab !== 'emergency' && (
            <div className="chart-container">
            <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b-2 border-slate-100 pb-3 mb-4 gap-2">
              <div>
                <h3 className="text-sm font-black uppercase font-display text-[#333] tracking-wide">
                  📈 Kurva Referensi Tumbuh Kembang (KMS)
                </h3>
                <p className="text-[11px] font-bold text-slate-400 font-mono">
                  Membandingkan {baby.name} dengan Standar Median World Health Organization (WHO)
                </p>
              </div>
              
              <div className="flex bg-[#FDF6EC] border-2 border-[#333] rounded overflow-hidden text-[9px] font-bold select-none">
                <button 
                  onClick={() => setSelectedMetric('weight')}
                  className={`px-3 py-1 ${selectedMetric === 'weight' ? 'bg-[#FFB347] text-white' : 'hover:bg-amber-100'}`}
                >
                  Berat Badan
                </button>
                <button 
                  onClick={() => setSelectedMetric('length')}
                  className={`px-3 py-1 ${selectedMetric === 'length' ? 'bg-[#FFB347] text-white border-l-2 border-r-2 border-[#333]' : 'hover:bg-amber-100 border-l-2 border-r-2 border-[#333]'}`}
                >
                  Tinggi Badan
                </button>
                <button 
                  onClick={() => setSelectedMetric('headCirc')}
                  className={`px-3 py-1 ${selectedMetric === 'headCirc' ? 'bg-[#FFB347] text-white' : 'hover:bg-amber-100'}`}
                >
                  Lingkar Kepala
                </button>
              </div>
            </header>

            {/* Recharts responsive block */}
            <div className="h-64 sm:h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart 
                  data={getChartData()}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#eef2f3" />
                  <XAxis dataKey="age" />
                  <YAxis 
                    domain={
                      selectedMetric === 'weight' 
                        ? [1.5, 'auto'] 
                        : selectedMetric === 'length' 
                        ? [40, 'auto'] 
                        : [30, 'auto']
                    } 
                    tickLine={false}
                    axisLine={true}
                    width={35}
                    style={{ fontSize: '10px', fontFamily: 'monospace' }}
                  />
                  <Tooltip 
                    content={({ active, payload, label }) => {
                      if (active && payload && payload.length) {
                        const ageStr = label || "";
                        const babyVal = payload.find(p => p.dataKey === "Baby's Val")?.value;
                        const medianVal = payload.find(p => p.dataKey === "Median")?.value;
                        const sd3Neg = payload.find(p => p.dataKey === "-3 SD")?.value;
                        const sd3Pos = payload.find(p => p.dataKey === "+3 SD")?.value;
                        const unit = selectedMetric === 'weight' ? 'kg' : 'cm';

                        return (
                          <div className="bg-white border-2 border-[#333] p-2 shadow-[2px_2px_0px_#333] rounded text-[10px] font-sans text-slate-700 max-w-[170px] leading-tight select-none pointer-events-none">
                            <p className="font-mono font-black text-slate-950 border-b border-slate-200 pb-1 mb-1 text-[11px] flex justify-between">
                              <span>📅 {ageStr}</span>
                              <span className="text-[8px] uppercase bg-amber-100 px-1 py-0.5 rounded text-amber-800 font-mono font-bold">{selectedMetric === 'weight' ? 'BB' : selectedMetric === 'length' ? 'PB' : 'LK'}</span>
                            </p>
                            <div className="space-y-1">
                              {babyVal !== undefined && babyVal !== null ? (
                                <p className="text-blue-600 font-black flex justify-between gap-2 text-[10.5px] bg-blue-50 px-1.5 py-0.5 rounded">
                                  <span>👶 Anak ({baby.name}):</span>
                                  <span className="font-mono font-black">{babyVal} {unit}</span>
                                </p>
                              ) : (
                                <p className="text-slate-400 italic text-[9px] bg-slate-50 px-1.5 py-0.5 rounded">Belum ada data</p>
                              )}
                              <div className="text-[9.5px] text-slate-500 pt-1 space-y-0.5">
                                <p className="flex justify-between">
                                  <span>🟢 Ideal (Median):</span> 
                                  <span className="font-mono font-bold text-teal-600">{medianVal} {unit}</span>
                                </p>
                                <p className="flex justify-between text-red-500 font-mediumScatter">
                                  <span>🔴 Batas Bawah (-3):</span> 
                                  <span className="font-mono font-bold">{sd3Neg} {unit}</span>
                                </p>
                                <p className="flex justify-between text-red-500 font-mediumScatter">
                                  <span>🔴 Batas Atas (+3):</span> 
                                  <span className="font-mono font-bold">{sd3Pos} {unit}</span>
                                </p>
                              </div>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Legend 
                    iconType="circle"
                    wrapperStyle={{ fontSize: '10px', fontWeight: 'bold' }}
                  />
                  
                  {/* WHO percentile curve references */}
                  <Line 
                    type="monotone" 
                    name="-3 SD (Merah)"
                    dataKey="-3 SD"
                    stroke="#d64141" 
                    strokeWidth={1.5}
                    strokeDasharray="3 3"
                    dot={false}
                    activeDot={false}
                  />
                  <Line 
                    type="monotone" 
                    name="-2 SD (Kuning-Merah)"
                    dataKey="-2 SD"
                    stroke="#ff6b6b" 
                    strokeWidth={1.5}
                    dot={false}
                    activeDot={false}
                  />
                  <Line 
                    type="monotone" 
                    name="-1 SD (Kuning)"
                    dataKey="-1 SD"
                    stroke="#ffca28" 
                    strokeWidth={1.5}
                    dot={false}
                    activeDot={false}
                  />
                  <Line 
                    type="monotone" 
                    name="Median (Ideal / Hijau)"
                    dataKey="Median"
                    stroke="#2ec4b6" 
                    strokeWidth={3}
                    dot={false}
                    activeDot={false}
                  />
                  <Line 
                    type="monotone" 
                    name="+1 SD (Kuning)"
                    dataKey="+1 SD"
                    stroke="#ffca28" 
                    strokeWidth={1.5}
                    dot={false}
                    activeDot={false}
                  />
                  <Line 
                    type="monotone" 
                    name="+2 SD (Kuning-Merah)"
                    dataKey="+2 SD"
                    stroke="#ff6b6b" 
                    strokeWidth={1.5}
                    dot={false}
                    activeDot={false}
                  />
                  <Line 
                    type="monotone" 
                    name="+3 SD (Merah)"
                    dataKey="+3 SD"
                    stroke="#d64141" 
                    strokeWidth={1.5}
                    strokeDasharray="3 3"
                    dot={false}
                    activeDot={false}
                  />

                  {/* Baby's Actual tracked line - Stand-out beautiful blue */}
                  <Line 
                    type="monotone" 
                    name={`Anak Anda (${baby.name})`}
                    dataKey="Baby's Val"
                    stroke="#2563eb" 
                    strokeWidth={4.5}
                    dot={{ stroke: '#1d4ed8', strokeWidth: 3, r: 6, fill: '#60a5fa' }}
                    activeDot={{ r: 9, stroke: '#1d4ed8', strokeWidth: 3, fill: '#3b82f6' }}
                    connectNulls
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* indonesian government-style green status card below the chart */}
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-[#7cb342] border-2 border-[#333] shadow-[3px_3px_0px_#333] text-white rounded">
              <div className="font-sans text-xs space-y-2 border-r-0 md:border-r border-white/20 pr-0 md:pr-4">
                <h4 className="font-extrabold uppercase text-[13px] tracking-wider mb-2 select-none border-b border-white/25 pb-1 flex items-center justify-between">
                  <span>📋 Biodata Anak Anda</span>
                  <span className="text-[10px] bg-white/25 px-1.5 py-0.5 rounded font-mono font-bold">KMS Kemenkes</span>
                </h4>
                <p className="font-bold flex justify-between">
                  <span>👶 Nama Lengkap:</span>
                  <span className="font-mono bg-white/10 px-1 rounded">{baby.name}</span>
                </p>
                <p className="font-bold flex justify-between">
                  <span>⚧️ Jenis Kelamin:</span>
                  <span>{baby.gender === 'boy' ? 'Laki-Laki ♂️' : 'Perempuan ♀️'}</span>
                </p>
                <p className="font-bold flex justify-between">
                  <span>📅 Usia / Umur:</span>
                  <span>{getBabyAgeText()} / {lastRec ? `${Math.round(lastRec.ageMonths)} Bulan` : '0 Bulan'}</span>
                </p>
                
                <div className="pt-2 border-t border-white/20 text-[11px] space-y-1">
                  <p className="flex justify-between font-medium">
                    <span>⚖️ Berat Badan Terakhir:</span>
                    <span className="font-mono bg-black/15 px-1.5 rounded font-black">{lastRec ? `${lastRec.weight} Kg` : '-_--'}</span>
                  </p>
                  <p className="flex justify-between font-medium">
                    <span>📏 Tinggi / Panjang Badan:</span>
                    <span className="font-mono bg-black/15 px-1.5 rounded font-black">{lastRec ? `${lastRec.length} Cm` : '-_--'}</span>
                  </p>
                  <p className="flex justify-between font-medium">
                    <span>🧠 Lingkar Kepala:</span>
                    <span className="font-mono bg-black/15 px-1.5 rounded font-black">{lastRec ? `${lastRec.headCirc} Cm` : '-_--'}</span>
                  </p>
                </div>
              </div>

              <div className="font-sans text-xs flex flex-col justify-between pl-0 md:pl-2">
                <div>
                  <h4 className="font-extrabold uppercase text-[13px] tracking-wider mb-2 select-none border-b border-white/25 pb-1">
                    🍏 Berat Badan Menurut Umur (BB/U)
                  </h4>
                  <div className="bg-white/15 p-2.5 rounded border border-white/10 mb-2">
                    <p className="font-mono text-[9px] text-white/80">Status KMS Terpilih:</p>
                    <p className="text-sm font-black capitalize tracking-wide flex items-center justify-between mt-0.5">
                      <span>🎯 {selectedMetric === 'weight' ? 'Berat Badan' : selectedMetric === 'length' ? 'Panjang Badan' : 'Lingkar Kepala'}:</span>
                      <span className="font-black bg-yellow-400 text-slate-900 px-2 py-0.5 rounded text-[11px] shadow-sm uppercase animate-pulse">
                        {selectedMetric === 'weight' ? analysis.wStatus.text : selectedMetric === 'length' ? analysis.lStatus.text : analysis.hStatus.text}
                      </span>
                    </p>
                  </div>
                  <p className="font-medium text-[11px] leading-relaxed text-yellow-50">
                    {analysis.generalAdvice}
                  </p>
                </div>

                <div className="pt-2 border-t border-white/20 mt-3 text-[10px] text-lime-100 italic flex items-center justify-between">
                  <span>💡 Evaluasi Berdasarkan Buku KIA Kemenkes RI</span>
                  <span className="font-mono text-[8px] tracking-wide not-italic bg-black/20 px-1 py-0.5 rounded text-white/80">
                    WHO-MGRS
                  </span>
                </div>
              </div>
            </div>
          </div>
          )}

          {/* Sub-Tabs Selector for Schedules, Checklist, etc. */}
          <div className="bg-white pixel-border overflow-hidden" id="bottom-content">
            {activeTab !== 'momNotes' && activeTab !== 'emergency' && (
              <nav className="flex bg-[#FFD3B6] border-b-4 border-[#333] text-[10px] sm:text-xs font-black select-none uppercase font-display">
                <button 
                  onClick={() => setActiveTab('tracker')}
                  className={`flex-1 text-center py-3 border-r-2 border-[#333] hover:bg-[#ffc6a2] transition-colors ${activeTab === 'tracker' ? 'bg-white text-slate-950 font-black border-b-2 border-white' : 'text-slate-800'}`}
                >
                  📝 Riwayat Catatan
                </button>
                <button 
                  onClick={() => setActiveTab('schedule')}
                  className={`flex-1 text-center py-3 border-r-2 border-[#333] hover:bg-[#ffc6a2] transition-colors ${activeTab === 'schedule' ? 'bg-white text-slate-950 font-black border-b-2 border-white' : 'text-slate-800'}`}
                >
                  📅 Imunisasi ({vaccines.filter(v => v.completed).length}/{vaccines.length})
                </button>
                <button 
                  onClick={() => setActiveTab('milestones')}
                  className={`flex-1 text-center py-3 hover:bg-[#ffc6a2] transition-colors ${activeTab === 'milestones' ? 'bg-white text-slate-950 font-black border-b-2 border-white' : 'text-slate-800'}`}
                >
                  🌟 Milestones
                </button>
              </nav>
            )}

            {activeTab === 'momNotes' && (
              <header className="flex justify-between items-center bg-[#FFD3B6] border-b-4 border-[#333] p-4 gap-4 select-none animate-fadeIn">
                <button 
                  onClick={() => {
                    setActiveTab('tracker');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="pixel-btn bg-white hover:bg-slate-50 text-[11px] font-black uppercase flex items-center gap-1.5 text-[#111] shadow-[2px_2px_0_#333] py-2 px-4 border-2 border-[#333] rounded"
                >
                  ← KEMBALI
                </button>
                <div className="text-right">
                  <span className="font-display text-sm sm:text-base font-black uppercase text-slate-950 flex items-center justify-end gap-1.5 leading-none">
                    📔 Buku KIA Digital
                  </span>
                  <span className="font-mono text-[9.5px] font-bold text-slate-700 block mt-1.5">
                    Dashboard Pemantauan Ibu & MPASI Mandiri • {baby.name}
                  </span>
                </div>
              </header>
            )}

            {activeTab === 'emergency' && (
              <header className="flex justify-between items-center bg-[#FF8B94] border-b-4 border-[#333] p-4 gap-4 select-none animate-fadeIn">
                <button 
                  onClick={() => {
                    setActiveTab('tracker');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="pixel-btn bg-white hover:bg-slate-50 text-[11px] font-black uppercase flex items-center gap-1.5 text-[#111] shadow-[2px_2px_0_#333] py-2 px-4 border-2 border-[#333] rounded"
                >
                  ← KEMBALI
                </button>
                <div className="text-right">
                  <span className="font-display text-sm sm:text-base font-black uppercase text-white flex items-center justify-end gap-1.5 leading-none">
                    🆘 EMERGENCY GUIDE
                  </span>
                  <span className="font-mono text-[9.5px] font-bold text-rose-100 block mt-1.5">
                    Panduan Triage Cepat Bahaya Kesehatan & Gejala Bayi • {baby.name}
                  </span>
                </div>
              </header>
            )}

            <div className="p-4 sm:p-5 min-h-[350px]">
              
              {/* TAB 1: RECORDS HISTORY TABLE */}
              {activeTab === 'tracker' && (
                <div className="relative">
                  <div className="flex justify-between items-center mb-4">
                    <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500 font-mono">
                      Riwayat Tabel Pencatatan KMS
                    </h4>
                    <button 
                      onClick={() => setShowLogModal(true)}
                      className="pixel-btn bg-[#A8E6CF] text-[10px] py-1 px-3 shadow-[2px_2px_0_#333]"
                    >
                      + Catat Metrik
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs text-slate-700">
                      <thead className="bg-[#DCE7F3] uppercase text-[10px] font-black tracking-wider text-slate-700 font-display border-b-2 border-slate-300">
                        <tr>
                          <th className="p-3 text-center">📅 Tanggal</th>
                          <th className="p-3 text-center">👶 Usia</th>
                          <th className="p-3 text-center">⚖️ Berat (kg)</th>
                          <th className="p-3 text-center">📏 Panjang (cm)</th>
                          <th className="p-3 text-center">🧠 Kepala (cm)</th>
                          <th className="p-3">📝 Catatan Perkembangan</th>
                          <th className="p-3 text-center">🗑️ Hapus</th>
                        </tr>
                      </thead>
                      <tbody>
                        {records.map((r) => (
                          <tr key={r.id} className="border-b border-slate-100 hover:bg-slate-50 font-medium">
                            <td className="p-3 font-mono font-bold text-slate-900 text-center">{r.date}</td>
                            <td className="p-3 font-mono text-slate-800 text-center">{r.ageMonths} bln</td>
                            <td className="p-3 font-bold font-mono text-indigo-700 text-center bg-indigo-50/50">{r.weight} kg</td>
                            <td className="p-3 font-bold font-mono text-emerald-700 text-center bg-emerald-50/50">{r.length} cm</td>
                            <td className="p-3 font-bold font-mono text-amber-700 text-center bg-amber-50/50">{r.headCirc} cm</td>
                            <td className="p-3 text-slate-600 text-[11px] italic font-normal">{r.notes || "-"}</td>
                            <td className="p-3 text-center">
                              <button 
                                onClick={() => handleDeleteRecord(r.id)}
                                className="inline-flex items-center justify-center p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded border border-transparent hover:border-rose-200 transition-colors"
                                title="Hapus catatan"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {records.length > 5 && (
                    <div className="mt-4 flex justify-end text-[10px] font-bold">
                      <button 
                        onClick={() => {
                          if(confirm("Apakah Anda yakin ingin mengatur ulang data kustom? Ini akan memulihkan data bawaan.")) {
                            setRecords(DEFAULT_GROWTH_RECORDS);
                          }
                        }}
                        className="text-red-500 hover:underline"
                      >
                        Atur Ulang Catatan ke Default
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: VACCINATIONS SCHEDULE */}
              {activeTab === 'schedule' && (
                <div>
                  <div className="flex justify-between items-center mb-4">
                    <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500 font-mono">
                      Jadwal Imunisasi Nasional (IDAI/WHO)
                    </h4>
                    <span className="text-[10px] bg-[#DCE7F3] text-indigo-900 font-bold px-2 py-0.5 rounded">
                      Gulir dan berikan centang bila sudah selesai
                    </span>
                  </div>

                  <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                    {vaccines.map((v) => (
                      <div 
                        key={v.id} 
                        onClick={() => toggleVaccine(v.id)}
                        className={`p-3 border-2 border-[#333] flex items-start gap-3 cursor-pointer transition-colors shadow-[2px_2px_0_#333] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[1px_1px_0_#333] ${v.completed ? 'bg-emerald-50 opacity-75' : 'bg-white'}`}
                      >
                        <button className="flex-shrink-0 mt-0.5">
                          {v.completed ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-600 fill-emerald-100" />
                          ) : (
                            <div className="w-5 h-5 rounded-sm border-2 border-slate-400 bg-white hover:border-indigo-600" />
                          )}
                        </button>
                        
                        <div className="flex-1">
                          <div className="flex flex-wrap justify-between items-start gap-1">
                            <h5 className="text-xs font-black font-display text-slate-900">{v.name}</h5>
                            <span className="text-[9px] bg-slate-100 border border-slate-300 text-slate-600 font-bold px-1.5 py-0.2 uppercase font-mono">
                              Jadwal: {v.ageMonths === 0 ? "Lahir" : `${v.ageMonths} Bulan`}
                            </span>
                          </div>
                          
                          <p className="text-[11px] text-slate-600 mt-1 mr-1">
                            {v.description}
                          </p>
                          
                          {v.completed && v.completedDate && (
                            <span className="text-[9px] text-[#A8E6CF] font-black uppercase font-mono mt-1 block">
                              ✓ Selesai {v.completedDate} • +35 EXP
                            </span>
                          )}
                        </div>
                        
                        <div className="flex-shrink-0">
                          <span className={`text-[8px] font-black uppercase px-2 py-0.5 border border-[#333] ${v.type === 'compulsory' ? 'bg-[#FF8B94] text-white' : 'bg-white text-slate-700'}`}>
                            {v.type === 'compulsory' ? 'Wajib' : 'Rekomendasi'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 3: DEVELOPMENT MILESTONES */}
              {activeTab === 'milestones' && (
                <div>
                  <div className="flex justify-between items-center mb-4">
                    <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500 font-mono">
                      Pemantauan Tumbuh Kembang 0 - 12 Bulan
                    </h4>
                    <span className="text-[10px] bg-amber-50 text-indigo-900 border border-[#333] font-black px-2 py-1 uppercase shadow-[1px_1px_0_#333] select-none">
                      Checklist Selesai: {milestones.filter(m => m.completed).length} / {milestones.length}
                    </span>
                  </div>

                  <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                    {milestones.map((m) => (
                      <div 
                        key={m.id} 
                        onClick={() => toggleMilestone(m.id)}
                        className={`p-3 border-2 border-[#333] flex items-start gap-3 cursor-pointer transition-colors shadow-[2px_2px_0_#333] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[1px_1px_0_#333] ${m.completed ? 'bg-orange-50 opacity-75' : 'bg-white'}`}
                      >
                        <button className="flex-shrink-0 mt-0.5">
                          {m.completed ? (
                            <CheckCircle2 className="w-5 h-5 text-amber-600 fill-amber-100" />
                          ) : (
                            <div className="w-5 h-5 rounded-sm border-2 border-slate-400 bg-white" />
                          )}
                        </button>
                        
                        <div className="flex-1">
                          <div className="flex justify-between items-start flex-wrap gap-1">
                            <h5 className="text-xs font-black font-display text-slate-900">{m.title}</h5>
                            <span className="text-[9px] bg-slate-100 border border-slate-300 text-slate-600 font-bold px-1.5 py-0.2 uppercase font-mono">
                              Usia: {m.ageMonths} Bulan
                            </span>
                          </div>
                          
                          <p className="text-[11px] text-slate-600 mt-1 mr-1 leading-snug">
                            {m.description}
                          </p>
                        </div>
                        
                        <div className="flex-shrink-0">
                          <span className="text-[8px] font-black uppercase bg-[#FFD3B6] text-amber-950 px-2 py-0.5 border border-[#333]">
                            {m.category.replace('_', ' ')}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 4: MOM'S NOTEBOOK & MPASI DIARY */}
              {activeTab === 'momNotes' && (
                <div className="space-y-6">
                  {/* Top Header info banner styled beautifully like Kemenkes KIA booklet */}
                  <header className="bg-gradient-to-r from-amber-50 to-orange-100 border-2 border-[#333] p-4 text-xs leading-relaxed text-slate-700 rounded shadow-[3px_3px_0_#333] flex flex-col md:flex-row items-center gap-4 justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2 font-black uppercase text-[11px] text-amber-900">
                        <BookOpen className="w-4 h-4 text-orange-600" />
                        <span>📔 Buku Catatan Ibu & Panduan MPASI Sehat</span>
                      </div>
                      <p className="font-semibold text-slate-800">
                        Pantau jadwal asupan ASI, susu formula, serta temukan resep MPASI bergizi tinggi sesuai rekomendasi KMS Kemenkes RI untuk bayi usia 6 bulan ke atas.
                      </p>
                    </div>
                    <button
                      onClick={() => setShowAddRecipeModal(true)}
                      className="pixel-btn bg-[#FFB347] text-[10px] sm:text-xs py-1.5 px-4 shadow-[2px_2px_0_#333] shrink-0 font-bold whitespace-nowrap"
                    >
                      + Buat Resep MPASI Baru
                    </button>
                  </header>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* LEFT COLUMN: Milk Intake Tracker */}
                    <div className="lg:col-span-5 space-y-4">
                      <div className="bg-white border-2 border-[#333] p-4 shadow-[3px_3px_0_#333] rounded animate-fadeIn">
                        <h4 className="font-extrabold uppercase text-[12px] tracking-wide text-slate-900 border-b-2 border-slate-200 pb-2 mb-3 flex items-center justify-between">
                          <span>🍼 Log Asupan Susu (ASI/Formula)</span>
                          <span className="text-[9px] bg-indigo-100 text-indigo-800 font-mono px-1.5 py-0.5 rounded font-black">Harian</span>
                        </h4>

                        {/* Quick Add Form */}
                        <form onSubmit={handleAddMilkIntake} className="space-y-3 bg-slate-50 p-3 border-2 border-dashed border-slate-300 rounded mb-4">
                          <div className="grid grid-cols-2 gap-2 text-[11px]">
                            <div>
                              <label className="block font-bold text-slate-700 mb-1">📅 Tanggal</label>
                              <input 
                                type="date" 
                                value={milkDate} 
                                onChange={(e) => setMilkDate(e.target.value)}
                                className="w-full text-xs p-1.5 border-2 border-[#333] rounded"
                                required
                              />
                            </div>
                            <div>
                              <label className="block font-bold text-slate-700 mb-1">⏰ Waktu</label>
                              <input 
                                type="time" 
                                value={milkTime} 
                                onChange={(e) => setMilkTime(e.target.value)}
                                className="w-full text-xs p-1.5 border-2 border-[#333] rounded"
                                required
                              />
                            </div>
                          </div>

                          <div className="text-[11px]">
                            <label className="block font-bold text-slate-700 mb-1">🍼 Jenis Asupan</label>
                            <div className="grid grid-cols-3 gap-1">
                              {[
                                { val: 'breast_milk', label: 'ASI Langsung' },
                                { val: 'pumped_milk', label: 'ASI Perah (Botol)' },
                                { val: 'formula', label: 'Formula (Sufor)' }
                              ].map(item => (
                                <button
                                  key={item.val}
                                  type="button"
                                  onClick={() => setMilkType(item.val as any)}
                                  className={`p-1.5 text-[9px] font-extrabold border-2 border-[#333] rounded uppercase leading-none ${milkType === item.val ? 'bg-indigo-600 text-white shadow-[1px_1px_0_#333]' : 'bg-white text-slate-800 hover:bg-slate-100'}`}
                                >
                                  {item.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Dynamic inputs based on type */}
                          {milkType === 'breast_milk' ? (
                            <div className="grid grid-cols-2 gap-2 text-[11px] animate-fadeIn">
                              <div>
                                <label className="block font-bold text-slate-700 mb-0.5">⏱️ Durasi (Menit)</label>
                                <input 
                                  type="number" 
                                  min="1" 
                                  max="120"
                                  value={milkDuration} 
                                  onChange={(e) => setMilkDuration(e.target.value)}
                                  className="w-full text-xs p-1 border-2 border-[#333] rounded"
                                />
                              </div>
                              <div>
                                <label className="block font-bold text-slate-700 mb-0.5">🧭 Sisi Payudara</label>
                                <select 
                                  value={milkSide} 
                                  onChange={(e) => setMilkSide(e.target.value as any)}
                                  className="w-full text-xs p-1 border-2 border-[#333] rounded"
                                >
                                  <option value="left">Kiri (L)</option>
                                  <option value="right">Kanan (R)</option>
                                  <option value="both">Keduanya (L+R)</option>
                                </select>
                              </div>
                            </div>
                          ) : (
                            <div className="text-[11px] animate-fadeIn">
                              <label className="block font-bold text-slate-700 mb-0.5">🧪 Volume Susu (ml)</label>
                              <div className="relative">
                                <input 
                                  type="number" 
                                  min="5" 
                                  max="500"
                                  value={milkAmount} 
                                  onChange={(e) => setMilkAmount(e.target.value)}
                                  className="w-full text-xs p-1 pl-1.5 border-2 border-[#333] rounded"
                                />
                                <span className="absolute right-2 top-1.5 text-[9px] font-mono font-bold text-slate-400">ml</span>
                              </div>
                            </div>
                          )}

                          <button
                            type="submit"
                            className="w-full bg-indigo-600 hover:bg-indigo-700 active:translate-y-[1px] text-white text-[10px] sm:text-xs font-black py-1.5 border-2 border-[#333] rounded uppercase tracking-wide transition-colors"
                          >
                            ➕ Catat Asupan Susu
                          </button>
                        </form>

                        {/* Summary of Today's entries */}
                        {(() => {
                          const todayStr = "2026-05-25"; // standard index current date in app
                          const todaysIntakes = milkIntakes.filter(m => m.date === todayStr);
                          const totalFormulaAndASIP = todaysIntakes.reduce((acc, curr) => acc + (curr.amount || 0), 0);
                          const totalNursingTime = todaysIntakes.reduce((acc, curr) => acc + (curr.duration || 0), 0);

                          return (
                            <div className="bg-[#E0F2FE] border-2 border-[#333] p-2.5 rounded text-[10px] space-y-1 mb-4 select-none font-sans font-bold text-indigo-950 flex justify-between items-center gap-2">
                              <div>
                                <p className="text-[9px] uppercase tracking-wider text-indigo-800">📊 Statistik Asupan Hari Ini ({todayStr})</p>
                                <p className="text-[11px] mt-0.5">
                                  🍼 Susu Botol: <span className="font-mono bg-indigo-200/50 px-1 rounded text-indigo-950">{totalFormulaAndASIP} ml</span>
                                </p>
                                <p className="text-[11px]">
                                  🤰 ASI Langsung: <span className="font-mono bg-indigo-200/50 px-1 rounded text-indigo-950">{totalNursingTime} Menit</span>
                                </p>
                              </div>
                              <div className="bg-indigo-600 text-white text-[10px] p-1.5 rounded text-center border border-[#333]">
                                <span className="block font-black text-xs leading-none">{todaysIntakes.length}</span>
                                <span className="text-[7.5px] uppercase font-bold tracking-tight text-indigo-100">Klip</span>
                              </div>
                            </div>
                          );
                        })()}

                        {/* List of Intakes */}
                        <div className="max-h-[300px] overflow-y-auto pr-1 space-y-2">
                          {milkIntakes.length === 0 ? (
                            <p className="text-[11px] text-slate-500 text-center py-6 italic">Belum ada catatan asupan susu.</p>
                          ) : (
                            milkIntakes.map(m => (
                              <div key={m.id} className="relative bg-white border-2 border-[#333] p-2.5 rounded shadow-[1.5px_1.5px_0_#333] hover:translate-y-[-1px] transition-all flex items-center justify-between gap-2 border-l-4 border-l-indigo-500">
                                <div className="space-y-0.5 text-[11px]">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-bold text-slate-900 font-mono text-[9px] bg-slate-100 px-1 rounded">{m.date} {m.time}</span>
                                    <span className={`text-[8.5px] font-black uppercase px-1.5 py-0.5 rounded leading-none text-white ${m.type === 'breast_milk' ? 'bg-pink-500' : m.type === 'pumped_milk' ? 'bg-indigo-500' : 'bg-teal-600'}`}>
                                      {m.type === 'breast_milk' ? 'ASI Langsung' : m.type === 'pumped_milk' ? 'ASI Perah' : 'Sufor'}
                                    </span>
                                  </div>
                                  <p className="font-medium text-slate-700 text-xs">
                                    {m.type === 'breast_milk' ? (
                                      <span>Susuan Payudara: <strong className="text-slate-900">{m.duration} menit</strong> (Payudara {m.side === 'left' ? 'Kiri' : m.side === 'right' ? 'Kanan' : 'Keduanya'})</span>
                                    ) : (
                                      <span>Volume Susu: <strong className="text-slate-900">{m.amount} ml</strong></span>
                                    )}
                                  </p>
                                </div>
                                <button
                                  onClick={() => handleDeleteMilkIntake(m.id)}
                                  className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded border border-transparent hover:border-red-200 transition-colors"
                                  title="Hapus asupan"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </div>

                    {/* RIGHT COLUMN: Recipes database */}
                    <div className="lg:col-span-7 space-y-4">
                      <div className="bg-white border-2 border-[#333] p-4 shadow-[3px_3px_0_#333] rounded animate-fadeIn">
                        <header className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 border-b-2 border-slate-200 pb-2 mb-4">
                          <h4 className="font-extrabold uppercase text-[12px] tracking-wide text-slate-900 flex items-center gap-2">
                            <span>🥕 Bank MPASI & Puree (Mulai Usia 6+ Bulan)</span>
                            <span className="text-[9px] bg-emerald-100 text-emerald-800 font-mono px-1.5 py-0.5 rounded font-black">Asupan Padat</span>
                          </h4>

                          <div className="flex items-center gap-1.5 self-start">
                            <span className="text-[10px] font-bold text-slate-500">Filter Umur:</span>
                            <select
                              value={recipeFilterAge}
                              onChange={(e) => setRecipeFilterAge(e.target.value)}
                              className="text-[10px] font-bold border-2 border-[#333] py-0.5 px-1 bg-white rounded"
                            >
                              <option value="all">Semua Usia</option>
                              <option value="6">6+ Bulan (Saring Lembut)</option>
                              <option value="8">8+ Bulan (Lumat Kasar)</option>
                            </select>
                          </div>
                        </header>

                        {/* List of recipes cards */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {recipes
                            .filter(r => recipeFilterAge === 'all' || r.ageMonths.toString() === recipeFilterAge)
                            .map(r => (
                              <div 
                                key={r.id} 
                                className="border-2 border-[#333] p-3 rounded shadow-[2px_2px_0_#333] relative flex flex-col justify-between hover:translate-y-[-2px] transition-all bg-white"
                              >
                                {r.isCustom && (
                                  <button
                                    onClick={() => handleDeleteRecipe(r.id)}
                                    className="absolute top-2 right-2 p-1 bg-rose-50 text-rose-500 hover:bg-rose-100 hover:text-rose-700 rounded border border-rose-200/50 transition-colors"
                                    title="Hapus resep kustom"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                )}

                                <div>
                                  <div className="flex items-center gap-1.5 mb-1.5">
                                    <span className="text-[8px] sm:text-[9px] font-black uppercase tracking-wider bg-orange-100 border border-orange-300 text-orange-900 px-1.5 py-0.5 rounded leading-none">
                                      {r.ageMonths}+ Bulan
                                    </span>
                                    <span className="text-[8px] sm:text-[9px] font-black uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-300 px-1.5 py-0.5 rounded leading-none text-center">
                                      {r.texture.split(" ")[0]}
                                    </span>
                                  </div>

                                  <h5 className="font-extrabold text-[12px] text-slate-900 line-clamp-1 mt-1 pr-6 mb-2 uppercase tracking-tight">
                                    🎃 {r.name}
                                  </h5>

                                  <div className="text-[10px] space-y-2 mb-3 font-sans text-slate-700">
                                    <div>
                                      <span className="block font-black uppercase text-[8px] text-slate-400 tracking-wide">🛒 BAHAN-BAHAN:</span>
                                      <p className="line-clamp-2 italic text-slate-600 leading-relaxed text-[9.5px]">
                                        {r.ingredients.join(', ')}
                                      </p>
                                    </div>
                                  </div>
                                </div>

                                <div className="border-t border-dashed border-slate-200 pt-2 flex flex-col justify-end">
                                  <div className="bg-emerald-50 border border-emerald-200 px-1.5 py-1 rounded text-[9px] text-emerald-800 font-medium leading-normal flex items-start gap-1">
                                    <span className="select-none text-[9px]">🍏</span>
                                    <span><strong>Nutrisi:</strong> {r.nutritionValue}</span>
                                  </div>

                                  {/* Read More Accordion-modal trigger */}
                                  <button
                                    onClick={() => {
                                      // Toggle detail visualization in a chat dialog context or alert format!
                                      setChatMessages(prev => [
                                        ...prev,
                                        {
                                          id: `recipe-detail-${Date.now()}`,
                                          sender: "bot",
                                          text: `📖 **DETAIL RESEP MPASI: ${r.name} (${r.ageMonths}+ Bulan)**\n\n* **Tekstur Target**: ${r.texture}\n* **Fokus Gizi**: ${r.nutritionValue}\n\n🍏 **Bahan-Bahan yang Perlu Disiapkan:**\n${r.ingredients.map((ing, idx) => `  ${idx + 1}. ${ing}`).join('\n')}\n\n👩‍🍳 **Petunjuk Pengolahan Lengkap:**\n${r.instructions.map((ins, idx) => `  ${idx + 1}. ${ins}`).join('\n')}\n\n*Pilihlah selalu bahan segar berpati demi pertumbuhan maksimal sel tubuh buah hati.*`,
                                          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                                        }
                                      ]);
                                      setIsChatOpen(true);
                                      setBabyStatusText(`Membaca resep lengkap untuk "${r.name}". Panduan dimuat di panel obrolan AI!`);
                                    }}
                                    className="w-full mt-2.5 bg-slate-100 hover:bg-[#FFD3B6] border-2 border-[#333] py-1 text-[9px] font-extrabold uppercase rounded shadow-[1px_1px_0_#333] text-slate-800 transition-colors"
                                  >
                                    📖 Lihat Langkah Detil
                                  </button>
                                </div>
                              </div>
                            ))
                          }
                          {recipes.filter(r => recipeFilterAge === 'all' || r.ageMonths.toString() === recipeFilterAge).length === 0 && (
                            <div className="col-span-2 text-center py-10 bg-slate-50 border-2 border-dashed border-slate-200 rounded text-slate-400 italic text-[11px]">
                              Tidak ada resep yang sesuai kategori umur terpilih.
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: SOS MEDICAL HEALTH GUIDE */}
              {activeTab === 'emergency' && (
                <div className="space-y-4">
                  <header className="bg-red-50 border-2 border-[#333] p-3 text-xs leading-relaxed text-red-700 rounded-sm">
                    <div className="flex items-center space-x-2 font-black uppercase text-[10px] text-red-900 mb-1">
                      <ShieldAlert className="w-4 h-4 text-red-700" />
                      <span>IMPORTANT: PED-TRIAGE DISCLAIMER</span>
                    </div>
                    This guide provides standardized common pediatric advice for home remedy comfort. It is not a substitute for seeing a real qualified physical pediatric physician. ALWAYS visit emergency channels for urgent red flags.
                  </header>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {PED_DATA_ISSUES.map((issue) => (
                      <div 
                        key={issue.id}
                        className="bg-white border-2 border-[#333] p-4 shadow-[3px_3px_0_#333] relative hover:translate-y-[-2px] hover:shadow-[5px_5px_0_#333] transition-all"
                      >
                        <header className="flex justify-between items-center border-b-2 border-slate-100 pb-2 mb-2">
                          <h5 className="text-xs font-black font-display text-slate-900 uppercase">
                            🏥 {issue.title}
                          </h5>
                          <span className="text-[8px] uppercase font-black bg-[#FF8B94] text-white px-2 py-0.5 border border-[#333]">
                            {issue.category}
                          </span>
                        </header>

                        <div className="space-y-2 text-[11px] font-mono leading-relaxed">
                          <p className="text-slate-700">
                            <strong className="text-slate-900 block font-display text-[9px] uppercase tracking-wide">
                              COMMON SYMPTOMS:
                            </strong>
                            {issue.symptoms}
                          </p>
                          
                          <p className="text-slate-600 bg-amber-50/50 p-2 border border-[#333] rounded">
                            <strong className="text-slate-900 block font-display text-[9px] uppercase tracking-wide">
                              🏠 HOME REMEDIES:
                            </strong>
                            {issue.remedy}
                          </p>

                          <p className="text-red-700 bg-red-50 p-2 border-2 border-dashed border-[#333] rounded-sm">
                            <strong className="text-red-900 block font-display text-[9px] uppercase tracking-wide flex items-center gap-1">
                              🚨 RED FLAG WARNINGS (ACT IMMEDIATELY):
                            </strong>
                            {issue.redFlags}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>
          </div>

        </section>
      </main>

      {/* --- FLOATING CHAT DRAWERS & AI CO-SPECIALIST PANEL --- */}
      <AnimatePresence>
        {isChatOpen && (
          <motion.div 
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 100 }}
            className="fixed top-0 right-0 h-full w-full sm:w-[480px] bg-white border-l-4 border-[#333] shadow-[0_0_20px_rgba(0,0,0,0.15)] z-40 flex flex-col"
          >
            {/* Advisor header board */}
            <div className="bg-[#FFD3B6] p-4 border-b-4 border-[#333] flex justify-between items-center shrink-0">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-white pixel-border flex items-center justify-center font-bold text-xl">
                  🩺
                </div>
                <div>
                  <h3 className="text-sm font-black uppercase font-display text-[#333] leading-none">
                    KMS AI Advisory Board
                  </h3>
                  <span className="text-[9px] font-bold text-emerald-800 font-mono tracking-wide">
                    Powered by Gemini 3.5 Flash
                  </span>
                </div>
              </div>
              <button 
                onClick={() => setIsChatOpen(false)}
                className="pixel-btn bg-white py-1 px-2 text-[9px] shadow-[1px_1px_0_#333]"
              >
                Close ×
              </button>
            </div>

            {/* Baby metadata reference strip */}
            <div className="bg-[#FDF6EC] px-4 py-2 border-b-2 border-slate-200 text-[10px] font-mono font-bold text-slate-600 flex justify-between items-center shrink-0">
              <span>Checking Details: {baby.name} ({getBabyAgeText()})</span>
              <span>Weight: {lastRec?.weight}kg | Length: {lastRec?.length}cm</span>
            </div>

            {/* Chat message listing */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50">
              {chatMessages.map((msg) => (
                <div 
                  key={msg.id} 
                  className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[85%] p-3 border-2 border-[#333] shadow-[2px_2px_0_#333] rounded-sm ${msg.sender === 'user' ? 'bg-[#FFD3B6] text-[#333]' : 'bg-white text-slate-800'}`}>
                    <div className="flex justify-between items-center gap-4 text-[8px] font-bold text-slate-400 font-mono uppercase border-b border-dashed border-slate-200 pb-1 mb-1.5 select-none">
                      <span>{msg.sender === 'user' ? 'Parent' : 'KMS Pediatric AI Advisor'}</span>
                      <span>{msg.timestamp}</span>
                    </div>
                    <p className="text-xs font-medium leading-relaxed whitespace-pre-line">
                      {msg.text}
                    </p>
                  </div>
                </div>
              ))}

              {isChatTyping && (
                <div className="flex justify-start">
                  <div className="bg-white p-3 border-2 border-[#333] shadow-[2px_2px_0_#333] rounded-sm flex items-center space-x-1">
                    <span className="w-1.5 h-1.5 bg-slate-700 rounded-full animate-bounce" />
                    <span className="w-1.5 h-1.5 bg-slate-700 rounded-full animate-bounce [animation-delay:0.2s]" />
                    <span className="w-1.5 h-1.5 bg-slate-700 rounded-full animate-bounce [animation-delay:0.4s]" />
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Chat input form */}
            <form onSubmit={handleAISendMessage} className="p-3 border-t-4 border-[#333] bg-white flex items-center gap-2 shrink-0">
              <input 
                type="text" 
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder={`Ask advisor: "Apakah berat ${baby.name} ideal untuk usianya?"...`}
                className="flex-1 bg-slate-50 border-2 border-[#333] p-2 text-xs font-medium focus:outline-none focus:bg-white focus:ring-1 focus:ring-amber-400"
              />
              <button 
                type="submit"
                className="pixel-btn bg-[#FFB347] py-2 px-3 flex-shrink-0 shadow-[2px_2px_0_#333]"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FOOTER ROW SUMMARY: LEGAL & CREDITS */}
      <footer className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center mt-8 pt-4 border-t-2 border-slate-200 text-[10px] font-mono font-bold text-slate-400 gap-2">
        <div className="flex space-x-4">
          <div className="flex items-center">
            <div className="w-3 h-3 bg-[#A8E6CF] mr-2 pixel-border-sm" />
            <span>KMS Level Trajectory: Good 💚</span>
          </div>
          <div className="flex items-center">
            <div className="w-3 h-3 bg-[#FFB347] mr-2 pixel-border-sm" />
            <span>Local DB Sync State: Ready 💾</span>
          </div>
        </div>
        <div className="text-[10px] text-right">
          ID: IDN-KIA-STANDARD-2026 • AI Studio Sandbox Ingress Port 3000
        </div>
      </footer>


      {/* --- BABY STIMULATION GUIDANCE & GAME PLAY MODAL --- */}
      {showStimulationModal && (() => {
        const calculatedAge = getBabyAgeInMonths();
        const roundedAge = Math.floor(calculatedAge);
        const naturalAgeGroup = roundedAge > 6 ? 6 : (roundedAge < 0 ? 0 : roundedAge);
        const activeMonth = selectedStimulationViewMonth !== null ? selectedStimulationViewMonth : naturalAgeGroup;
        const currentData = STIMULATIONS_BY_MONTH[activeMonth] || STIMULATIONS_BY_MONTH[4];
        
        // Glimpse of the next month (extra mile!)
        const nextMonth = activeMonth + 1;
        const nextData = STIMULATIONS_BY_MONTH[nextMonth > 6 ? 6 : nextMonth];

        return (
          <div className="dialog-overlay fixed inset-0 z-50 bg-[#333]/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-[#FFFDF9] p-5 sm:p-6 border-4 border-[#333] shadow-[8px_8px_0px_#333] max-w-lg w-full font-sans rounded-none my-8"
            >
              <div className="flex justify-between items-center border-b-4 border-[#333] pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <span className="text-xl">🧸</span>
                  <div>
                    <h3 className="text-xs sm:text-sm font-black uppercase font-display text-slate-900 leading-tight">
                      Panduan Stimulasi Tumbuh Kembang
                    </h3>
                    <p className="text-[10px] font-mono text-slate-600 font-bold leading-none mt-0.5">
                      Target Umur & Interaksi Aktif • {baby.name}
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => {
                    setShowStimulationModal(false);
                    setSelectedStimulationViewMonth(null);
                  }}
                  className="pixel-btn bg-white hover:bg-slate-100 text-[10px] font-black uppercase border-2 border-[#333] py-1 px-2.5 rounded shadow-[1px_1px_0_#333]"
                >
                  Tutup ×
                </button>
              </div>

              {/* Baby Information & Age Bar */}
              <div className="bg-amber-50 border-2 border-[#333] p-3 mb-4 flex justify-between items-center text-xs rounded shadow-[2px_2px_0_#333]">
                <div className="flex items-center gap-2">
                  <span className="text-xl">👶</span>
                  <div>
                    <span className="font-bold text-slate-900 block">{baby.name}</span>
                    <span className="font-mono text-[10.5px] text-slate-600 block">Umur Aktual: <strong className="text-amber-700">{calculatedAge}</strong> Bulan</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="font-display font-black text-[10px] bg-amber-400 text-amber-950 px-2.5 py-1 border border-[#333] rounded-sm uppercase tracking-wider block">
                    Tahap Usia {naturalAgeGroup} Bulan
                  </span>
                </div>
              </div>

              {/* Age Range Segment Selector */}
              <div className="mb-4">
                <label className="block text-[10px] uppercase font-mono font-black text-slate-500 mb-2">
                  Pilih Kelompok Usia Stimulasi:
                </label>
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-1">
                  {[0, 1, 2, 3, 4, 5, 6].map((m) => {
                    const isNatural = m === naturalAgeGroup;
                    const isActive = m === activeMonth;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setSelectedStimulationViewMonth(m)}
                        className={`text-[9.5px] font-bold py-1 px-1 border-2 text-center rounded transition-all leading-tight ${
                          isActive 
                            ? 'bg-[#FFB347] border-[#333] text-slate-950 font-black shadow-[1.5px_1.5px_0_#333]' 
                            : isNatural
                              ? 'bg-amber-50 border-amber-300 text-amber-800'
                              : 'bg-white hover:bg-slate-50 border-slate-300 text-slate-600'
                        }`}
                      >
                        {m === 0 ? "Newborn" : `${m} Bln`}
                        {isNatural && <span className="block text-[7px] text-amber-600 font-extrabold uppercase">(Aktual)</span>}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Main List representing stimulations */}
              <div>
                <h4 className="text-[10px] font-mono font-black uppercase text-[#e15907] tracking-wider mb-2.5 flex items-center gap-1.5">
                  📌 Daftar Latihan Stimulasi - {currentData.title}
                </h4>

                <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                  {currentData.list.map((item, idx) => {
                    return (
                      <div 
                        key={idx}
                        className="bg-white p-3 border-2 border-[#333] shadow-[2px_2px_0_#333] rounded-sm relative hover:bg-amber-50/20 transition-colors"
                      >
                        <div className="flex justify-between items-start gap-2 mb-1.5">
                          <span className="text-[8.5px] font-black uppercase bg-orange-100 text-orange-900 border border-orange-300 px-1.5 py-0.2 rounded-sm font-mono mt-0.5">
                            {item.category}
                          </span>
                          <span className="text-[8px] text-emerald-600 font-black uppercase font-mono bg-emerald-50 px-1 text-center border border-emerald-200">
                            🎁 +25 EXP • {item.completedAward}
                          </span>
                        </div>
                        <p className="text-xs text-slate-800 font-medium leading-relaxed pr-12">
                          {item.text}
                        </p>
                        
                        <button
                          type="button"
                          onClick={() => {
                            playInteraction('play', item.text, item.completedAward);
                            // Set the cycled recommended activity index
                            setActiveStimulationIdx(idx);
                            setShowStimulationModal(false);
                            setSelectedStimulationViewMonth(null);
                            // Scroll back up so they see Budi's response!
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="absolute right-2 bottom-2.5 pixel-btn bg-[#FFFDF9] hover:bg-emerald-100 text-emerald-800 border-2 border-emerald-700 hover:border-emerald-800 rounded py-1 px-2.5 text-[9.5px] font-black uppercase flex items-center justify-center gap-1 shadow-[1.5px_1.5px_0_#166534]"
                        >
                          Latih 🧸
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* GLIMPSE OF NEXT MONTH (EXTRA MILE!) */}
              {nextMonth <= 6 && (
                <div className="mt-5 pt-3.5 border-t-2 border-dashed border-slate-300 bg-emerald-55 border-2 border-dashed border-emerald-400 p-3 rounded">
                  <h4 className="text-[9.5px] font-mono font-black uppercase text-emerald-850 tracking-wider mb-2 flex items-center gap-1">
                    🌟 EXTRA MILE: Mengintip Usia {nextMonth} Bulan ({nextData.title})
                  </h4>
                  <p className="text-[10px] text-slate-600 mb-2 leading-relaxed font-medium">
                    Berikut adalah cuplikan pencapaian & sasaran stimulasi yang perlu disiapkan untuk bulan berikutnya:
                  </p>
                  <ul className="space-y-1.5">
                    {nextData.list.slice(0, 3).map((nextItem, nextIdx) => (
                      <li key={nextIdx} className="text-[10.5px] text-emerald-950 flex items-start gap-1.5">
                        <span className="text-emerald-600 select-none mt-0.5 font-bold">✓</span>
                        <span className="leading-snug text-slate-700">
                          <strong>[{nextItem.category}]</strong> {nextItem.text}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </motion.div>
          </div>
        );
      })()}


      {/* --- ADD NEW METRIC LOGGING DIALOG / MODAL --- */}
      {showLogModal && (
        <div className="dialog-overlay fixed inset-0 z-50 bg-[#333]/30 backdrop-blur-xs flex items-center justify-center p-4">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-[#FDF6EC] p-5 sm:p-6 border-4 border-[#333] shadow-[6px_6px_0px_#333] max-w-sm w-full font-sans"
          >
            <div className="flex justify-between items-center border-b-2 border-slate-300 pb-2 mb-4">
              <h3 className="text-sm font-black uppercase font-display text-slate-900 flex items-center gap-1">
                📐 Add Baby Growth Log
              </h3>
              <button 
                onClick={() => setShowLogModal(false)}
                className="text-xs font-bold text-slate-500 hover:text-slate-800"
              >
                Close ×
              </button>
            </div>

            <form onSubmit={handleAddNewRecord} className="space-y-4">
              
              <div>
                <label className="block text-[10px] font-black uppercase font-display text-slate-500">
                  Baby Age (Months)
                </label>
                <input 
                  type="number" 
                  step="0.1"
                  min="0"
                  max="12"
                  required
                  value={ageMonthsInput}
                  onChange={(e) => setAgeMonthsInput(e.target.value)}
                  className="w-full bg-white border-2 border-[#111] p-2 text-xs font-mono font-bold focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase font-display text-slate-500">
                  Weight (kilograms)
                </label>
                <input 
                  type="number" 
                  step="0.05"
                  min="1"
                  max="20"
                  required
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  className="w-full bg-white border-2 border-[#111] p-2 text-xs font-mono font-bold focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase font-display text-slate-500">
                  Length / Height (centimeters)
                </label>
                <input 
                  type="number" 
                  step="0.1"
                  min="30"
                  max="100"
                  required
                  value={lengthInput}
                  onChange={(e) => setLengthInput(e.target.value)}
                  className="w-full bg-white border-2 border-[#111] p-2 text-xs font-mono font-bold focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase font-display text-slate-500">
                  Head Circumference (centimeters)
                </label>
                <input 
                  type="number" 
                  step="0.1"
                  min="20"
                  max="60"
                  required
                  value={headCircInput}
                  onChange={(e) => setHeadCircInput(e.target.value)}
                  className="w-full bg-white border-2 border-[#111] p-2 text-xs font-mono font-bold focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase font-display text-slate-500">
                  Progress Note (Optional)
                </label>
                <input 
                  type="text" 
                  placeholder="e.g. Can lift head up 45 degrees!"
                  value={logNotesInput}
                  onChange={(e) => setLogNotesInput(e.target.value)}
                  className="w-full bg-white border-2 border-[#111] p-2 text-xs font-medium focus:outline-none"
                />
              </div>

              <div className="pt-2">
                <button 
                  type="submit"
                  className="w-full pixel-btn bg-[#A8E6CF] text-xs font-black"
                >
                  ✓ Complete Log Log (+50 EXP)
                </button>
              </div>

            </form>
          </motion.div>
        </div>
      )}


      {/* --- EDIT BABY METADATA DIALOG / MODAL --- */}
      {showEditBabyModal && (
        <div className="dialog-overlay fixed inset-0 z-50 bg-[#333]/30 backdrop-blur-xs flex items-center justify-center p-4">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-[#FDF6EC] p-5 sm:p-6 border-4 border-[#333] shadow-[6px_6px_0px_#333] max-w-sm w-full font-sans"
          >
            <div className="flex justify-between items-center border-b-2 border-slate-300 pb-2 mb-4">
              <h3 className="text-sm font-black uppercase font-display text-slate-900 flex items-center gap-1">
                ✏️ Customize Baby Profile
              </h3>
              <button 
                onClick={() => setShowEditBabyModal(false)}
                className="text-xs font-bold text-slate-500 hover:text-slate-800"
              >
                Close ×
              </button>
            </div>

            <form onSubmit={handleUpdateBabyValues} className="space-y-4">
              
              <div>
                <label className="block text-[10px] font-black uppercase font-display text-slate-500">
                  Baby Name
                </label>
                <input 
                  type="text" 
                  required
                  value={babyName}
                  onChange={(e) => setBabyName(e.target.value)}
                  className="w-full bg-white border-2 border-[#111] p-2 text-xs font-medium focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase font-display text-slate-500">
                  Baby Birthdate
                </label>
                <input 
                  type="date" 
                  required
                  value={babyBirthdate}
                  onChange={(e) => setBabyBirthdate(e.target.value)}
                  className="w-full bg-white border-2 border-[#111] p-2 text-xs font-mono font-bold focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase font-display text-slate-500">
                  Biological Gender (WHO Baseline Curve)
                </label>
                <div className="grid grid-cols-2 gap-3 mt-1.5 select-none">
                  <button
                    type="button"
                    onClick={() => setBabyGender('boy')}
                    className={`pixel-btn py-2 text-xs ${babyGender === 'boy' ? 'bg-[#DCE7F3] text-indigo-950 font-black' : 'bg-white opacity-80 font-normal'}`}
                  >
                    👦 Boy
                  </button>
                  <button
                    type="button"
                    onClick={() => setBabyGender('girl')}
                    className={`pixel-btn py-2 text-xs ${babyGender === 'girl' ? 'bg-[#FFD3B6] text-amber-950 font-black' : 'bg-white opacity-80 font-normal'}`}
                  >
                    👧 Girl
                  </button>
                </div>
              </div>

              <div className="pt-2">
                <button 
                  type="submit"
                  className="w-full pixel-btn bg-[#FFB347] text-xs font-black"
                >
                  ✓ Save Baby Settings
                </button>
              </div>

            </form>
          </motion.div>
        </div>
      )}

      {/* --- ADD NEW MPASI CUSTOM RECIPE DIALOG / MODAL --- */}
      {showAddRecipeModal && (
        <div className="dialog-overlay fixed inset-0 z-50 bg-[#333]/30 backdrop-blur-xs flex items-center justify-center p-4">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-[#FDF6EC] p-5 sm:p-6 border-4 border-[#333] shadow-[6px_6px_0px_#333] max-w-md w-full font-sans"
          >
            <div className="flex justify-between items-center border-b-2 border-slate-300 pb-2 mb-4">
              <h3 className="text-sm font-black uppercase font-display text-slate-900 flex items-center gap-1.5">
                🍲 Tulis Resep MPASI Kustom
              </h3>
              <button 
                onClick={() => setShowAddRecipeModal(false)}
                className="text-xs font-bold text-slate-500 hover:text-slate-800"
              >
                Tutup ×
              </button>
            </div>

            <form onSubmit={handleCreateRecipe} className="space-y-3.5">
              
              <div>
                <label className="block text-[10px] font-black uppercase font-display text-slate-500">
                  Nama Menu Resep
                </label>
                <input 
                  type="text" 
                  required
                  placeholder="Contoh: Bubur Saring Salmon Gurih"
                  value={recipeName}
                  onChange={(e) => setRecipeName(e.target.value)}
                  className="w-full bg-white border-2 border-[#111] p-2 text-xs font-medium focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-black uppercase font-display text-slate-500">
                    Target Usia (Bulan)
                  </label>
                  <select
                    value={recipeAge}
                    onChange={(e) => setRecipeAge(parseInt(e.target.value) || 6)}
                    className="w-full bg-white border-2 border-[#111] p-2 text-xs font-bold focus:outline-none"
                  >
                    <option value="6">6+ Bulan</option>
                    <option value="8">8+ Bulan</option>
                    <option value="12">12+ Bulan (Kasar)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase font-display text-slate-500">
                    Tekstur Makanan
                  </label>
                  <input 
                    type="text" 
                    required
                    placeholder="Saring Halus / Lumat Kasar"
                    value={recipeTexture}
                    onChange={(e) => setRecipeTexture(e.target.value)}
                    className="w-full bg-white border-2 border-[#111] p-2 text-xs font-bold focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase font-display text-slate-500">
                  Bahan-Bahan (Pisahkan per Baris)
                </label>
                <textarea 
                  rows={2}
                  required
                  placeholder="Beras Putih Organik&#10;Daging Salmon Halus&#10;Margarin / Keju Belcube"
                  value={recipeIngredients}
                  onChange={(e) => setRecipeIngredients(e.target.value)}
                  className="w-full bg-white border-2 border-[#111] p-2 text-xs font-mono font-medium focus:outline-none leading-tight"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase font-display text-slate-500">
                  Langkah Pembuatan (Pisahkan per Baris)
                </label>
                <textarea 
                  rows={3}
                  required
                  placeholder="Langkah 1: Rebus beras bersama ikan salmon hingga lunak.&#10;Langkah 2: Saring di atas kawat bayinya."
                  value={recipeInstructions}
                  onChange={(e) => setRecipeInstructions(e.target.value)}
                  className="w-full bg-white border-2 border-[#111] p-2 text-xs font-mono font-medium focus:outline-none leading-tight"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase font-display text-slate-500">
                  Kandungan & Nilai Gizi
                </label>
                <input 
                  type="text" 
                  placeholder="Kandungan Lemak & Protein Tinggi"
                  value={recipeNutrition}
                  onChange={(e) => setRecipeNutrition(e.target.value)}
                  className="w-full bg-white border-2 border-[#111] p-2 text-xs font-medium focus:outline-none"
                />
              </div>

              <div className="pt-2">
                <button 
                  type="submit"
                  className="w-full pixel-btn bg-[#FFB347] text-xs font-black"
                >
                  ✓ Simpan Resep MPASI (+20 EXP)
                </button>
              </div>

            </form>
          </motion.div>
        </div>
      )}

    </div>
  );
}
