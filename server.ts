import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

// Initialize Gemini API
const geminiApiKey = process.env.GEMINI_API_KEY || "";
let aiClient: GoogleGenAI | null = null;
if (geminiApiKey) {
  aiClient = new GoogleGenAI({
    apiKey: geminiApiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
  console.log("Gemini client initialized successfully.");
} else {
  console.log("No GEMINI_API_KEY found. AI features will fallback to offline mock calculations.");
}

const DB_FILE = path.join(process.cwd(), "database.json");

// Define Initial Seed Database Configuration
const DEFAULT_DATABASE = {
  siteConfig: {
    name: "MISORA",
    description: "Монголын хамгийн анхны ухаалаг вэбтүүн, манга унших, боловсруулах платформ.",
    primaryColor: "#581c1c", // Deep brownish red
    secondaryColor: "#0a0a0a", // Slate black
    accentColor: "#d4af37", // Gold
    accountNumber: "5012345678",
    accountName: "MISORA ХХК",
    requireSubscription: true,
    logoUrl: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&w=150&h=150&q=80",
    coverUrl: "https://images.unsplash.com/photo-1614850523459-c2f4c699c52e?w=1600&auto=format&fit=crop&q=80",
    prices: {
      "7_days": 1500,
      "14_days": 3000,
      "1_month": 5000,
      "2_months": 8500,
      "3_months": 13000,
      "6_months": 25000,
      "1_year": 45000,
    },
    bankingApps: [
      { id: "khan", name: "Khan Bank", icon: "https://www.khanbank.com/favicon.ico", link: "khanbank://" },
      { id: "state", name: "State Bank", icon: "https://www.statebank.mn/favicon.ico", link: "statebank://" },
      { id: "qpay", name: "QPay QuickPay", icon: "https://qpay.mn/favicon.ico", link: "qpay://" },
    ],
  },
  users: [
    {
      code: "88888888",
      name: "Ерөнхий Админ (Super Admin)",
      avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&h=150&q=80",
      role: "superadmin",
      devices: ["Төхөөрөмж #1 (Хувийн PC)", "Төхөөрөмж #2 (iPhone 15 Pro)"],
      devicesLimit: 100, // Unlimited for staff
      additionalDevicesApproved: 0,
      pin: "8888",
      subscribedUntil: "infinite",
      bookmarks: [],
      notificationBell: [],
      isBlocked: false,
    },
    {
      code: "11111111",
      name: "Нийтлэгч (Editor)",
      avatar: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=150&h=150&q=80",
      role: "editor",
      devices: ["Төхөөрөмж #1 (Macbook Air)"],
      devicesLimit: 100,
      additionalDevicesApproved: 0,
      pin: "1111",
      subscribedUntil: "infinite",
      bookmarks: [],
      notificationBell: [],
      isBlocked: false,
    },
    {
      code: "12345678",
      name: "Идэвхтэй Хэрэглэгч (User)",
      avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&h=150&q=80",
      role: "user",
      devices: ["Гэр бүлийн Смарт ТВ", "Миний Утас"],
      devicesLimit: 5,
      additionalDevicesApproved: 0,
      pin: "1234",
      subscribedUntil: null,
      bookmarks: [],
      notificationBell: [],
      isBlocked: false,
    },
  ],
  mangas: [
    {
      id: "solo-leveling",
      title: "Solo Leveling (Сүүдэр Захирагч)",
      author: "Chugong",
      description: "Дэлхий дахинд гэнэт нээгдсэн аюултай гүүрнүүдээс ирэх мангасуудыг ангуучлах Түвшин Ангуучдын гайхалтай түүх. Хамгийн сул ангууч Сон Жин Дү дэлхийн хамгийн хүчирхэг нэгэн болох аян замдаа гарна.",
      coverUrl: "https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=600&auto=format&fit=crop&q=80",
      genres: ["Action", "Fantasy", "Adventure"],
      chapters: [
        {
          id: "chapter-1",
          title: "Бүлэг 1: Гэнэтийн Дайралт",
          uploadDate: "2026-06-01",
          pages: [
            "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1541701494587-cb58502866ab?w=800&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1560942485-b2a11cc13456?w=800&auto=format&fit=crop&q=80",
          ],
        },
        {
          id: "chapter-2",
          title: "Бүлэг 2: Сэрэлт",
          uploadDate: "2026-06-08",
          pages: [
            "https://images.unsplash.com/photo-1502134249126-9f3755a50d78?w=800&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1620641788421-7a1c342ea42e?w=800&auto=format&fit=crop&q=80",
          ],
        },
      ],
    },
    {
      id: "demon-slayer",
      title: "Demon Slayer (Чөтгөрийн Ангууч)",
      author: "Koyoharu Gotouge",
      description: "Чөтгөрүүдийн дайралтад гэр бүлээ алдсан Танжиро хүү өөрийн эмгэнэлтэй хувь заяатай тэмцэж, өөрийн өршөөлт дүү охин Нэзүкогоо аврахын төлөө Чөтгөрийн ангуучдын эгнээнд нэгдэнэ.",
      coverUrl: "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=600&auto=format&fit=crop&q=80",
      genres: ["Action", "Historical", "Drama"],
      chapters: [
        {
          id: "chapter-1",
          title: "Бүлэг 1: Цасан дундах үхэл",
          uploadDate: "2026-05-15",
          pages: [
            "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=800&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800&auto=format&fit=crop&q=80",
          ],
        },
      ],
    },
  ],
  secretVideos: [
    {
      id: "video-1",
      title: "Solo Leveling: Гэрэлт анимэ - Улирал 1 (1-12 анги)",
      duration: "4 цаг 15 минут",
      type: "series",
      videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
      description: "Солонгосын алдарт вэбтүүний бүрэн хэмжээний анимэ олон ангит цуврал. Чан чанартай дуу оруулалт болон зураглалтай.",
    },
    {
      id: "video-2",
      title: "Demon Slayer: Галт Тэрэгний Архирах Дуу (Бүрэн хэмжээний кино)",
      duration: "1 цаг 57 минут",
      type: "long",
      videoUrl: "https://www.w3schools.com/html/movie.mp4",
      description: "Чөтгөрийн хязгааргүй галт тэргэнд өрнөх ширүүн тулаанууд. Танжиро болон Галт баганы тусламжтай хүмүүсийг аврах аялал.",
    },
    {
      id: "video-3",
      title: "Манга боловсруулах арын ажил: Богино баримтат кино",
      duration: "12 минут",
      type: "short",
      videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
      description: "MISORA платформын дижитал орчуулагч болон эдиторууд хэрхэн ажилладагийг харуулах богино хэмжээний хөгжилтэй цуврал.",
    },
  ],
  verificationQueue: [
    {
      id: "tx-1",
      userCode: "12345678",
      planId: "1_month",
      amount: 5000,
      senderName: "Т.Бат-Эрдэнэ",
      bankAccount: "Хаан Банк - 5012345678",
      submittedAt: "2026-06-16T02:50:00.000Z",
      status: "pending",
    },
  ],
  trashBin: {
    mangas: [],
    chapters: []
  },
};

// Database CRUD utilities
function loadDB() {
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(DEFAULT_DATABASE, null, 2), "utf-8");
    return DEFAULT_DATABASE;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, "utf-8");
    const db = JSON.parse(raw);
    
    // Ensure siteConfig has requireSubscription property (defaults to true)
    if (db.siteConfig && db.siteConfig.requireSubscription === undefined) {
      db.siteConfig.requireSubscription = true;
    }
    
    if (db.siteConfig) {
      if (!db.siteConfig.logoUrl) {
        db.siteConfig.logoUrl = "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&w=150&h=150&q=80";
      }
      if (!db.siteConfig.coverUrl) {
        db.siteConfig.coverUrl = "https://images.unsplash.com/photo-1614850523459-c2f4c699c52e?w=1600&auto=format&fit=crop&q=80";
      }
      if (!db.siteConfig.salaryRates) {
        db.siteConfig.salaryRates = {
          translation: 5000,
          edit: 3000,
          typeset: 2000,
          all: 9000
        };
      }
    }

    if (!db.groups) {
      db.groups = [];
    }

    if (!db.trashBin) {
      db.trashBin = { mangas: [], chapters: [] };
    }
    if (!db.trashBin.mangas) db.trashBin.mangas = [];
    if (!db.trashBin.chapters) db.trashBin.chapters = [];
    
    // Ensure all mangas have freeChaptersLimit property (defaults to 3)
    if (db.mangas) {
      db.mangas.forEach((m: any) => {
        if (m.freeChaptersLimit === undefined) {
          m.freeChaptersLimit = 3;
        }
      });
    }
    
    return db;
  } catch (e) {
    console.error("Error reading database file, resetting to default seed", e);
    return DEFAULT_DATABASE;
  }
}

function saveDB(data: typeof DEFAULT_DATABASE) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
}

function getUserGroupInfo(db: any, userCode: string) {
  if (!db.groups) return null;
  for (const group of db.groups) {
    const member = group.members?.find((m: any) => m.userCode === userCode);
    if (member) {
      return {
        group,
        role: member.role, // "superadmin" | "admin" | "editor"
      };
    }
  }
  return null;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Configure JSON and Raw body limits for 100+ high-res base64 manga images
  app.use(express.json({ limit: "150mb" }));
  app.use(express.urlencoded({ limit: "150mb", extended: true }));

  // API ROUNTING
  app.get("/api/db/public-data", (req, res) => {
    const db = loadDB();
    res.json({
      siteConfig: db.siteConfig,
      mangas: db.mangas.map((m: any) => ({
        id: m.id,
        title: m.title,
        author: m.author,
        description: m.description,
        coverUrl: m.coverUrl,
        chaptersCount: m.chapters.length,
        chapters: m.chapters.map((c: any) => ({
          id: c.id,
          title: c.title,
          uploadDate: c.uploadDate,
          pagesCount: c.pages.length,
        })),
      })),
    });
  });

  // Get single manga (including chapters) with authorization checks
  app.get("/api/manga/:mangaId", (req, res) => {
    const { mangaId } = req.params;
    const userCode = req.query.userCode as string;
    const db = loadDB();

    const manga = db.mangas.find((m: any) => m.id === mangaId);
    if (!manga) {
      return res.status(404).json({ error: "Манга олдсонгүй" });
    }

    const requireSub = db.siteConfig.requireSubscription !== false;

    // Check user subscription status if not a free chapter or public review
    const user = db.users.find((u: any) => u.code === userCode);
    const hasAccess = (() => {
      if (!user) return false;
      if (["superadmin", "admin", "editor"].includes(user.role)) return true;
      if (user.subscribedUntil === "infinite") return true;
      if (user.subscribedUntil) {
        return new Date(user.subscribedUntil) > new Date();
      }
      return false;
    })();

    res.json({
      manga,
      authorized: hasAccess,
      requireSubscription: requireSub,
      userHasSub: hasAccess,
    });
  });

  // Get user profile
  app.get("/api/user/:code", (req, res) => {
    const { code } = req.params;
    const db = loadDB();
    const user = db.users.find((u: any) => u.code === code);
    if (!user) {
      return res.status(404).json({ error: "Хэрэглэгч бүртгэлгүй байна." });
    }
    res.json(user);
  });

  // Reset secure PIN
  app.post("/api/user/reset-pin", (req, res) => {
    const { code, newPin } = req.body;
    const db = loadDB();
    const userIdx = db.users.findIndex((u: any) => u.code === code);
    if (userIdx === -1) {
      return res.status(404).json({ error: "Хэрэглэгч олдсонгүй." });
    }
    db.users[userIdx].pin = newPin;
    saveDB(db);
    res.json({ success: true, user: db.users[userIdx] });
  });

  // Update profile name or avatar
  app.post("/api/user/update-profile", (req, res) => {
    const { code, name, avatar } = req.body;
    const db = loadDB();
    const userIdx = db.users.findIndex((u: any) => u.code === code);
    if (userIdx === -1) {
      return res.status(404).json({ error: "Хэрэглэгч олдсонгүй." });
    }
    if (name) db.users[userIdx].name = name;
    if (avatar) db.users[userIdx].avatar = avatar;
    saveDB(db);
    res.json({ success: true, user: db.users[userIdx] });
  });

  // Support Google, Facebook, Email, Phone Account Sign Up / Custom Auth with 8-digit unique code allocation
  app.post("/api/auth/register", (req, res) => {
    const { name, pin, method, identifier } = req.body;
    const db = loadDB();

    // Generate unique 8-digit numeric code
    let generatedCode = "";
    do {
      generatedCode = Math.floor(10000000 + Math.random() * 90000000).toString();
    } while (db.users.some((u: any) => u.code === generatedCode));

    const newUser = {
      code: generatedCode,
      name: name || `Хэрэглэгч - ${generatedCode.substring(4)}`,
      avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80",
      role: "user",
      devices: [`Анхны Төхөөрөмж (${method || "Gmail"})`],
      devicesLimit: 5,
      additionalDevicesApproved: 0,
      pin: pin || "0000",
      subscribedUntil: null,
      bookmarks: [],
      notificationBell: [],
      isBlocked: false,
    };

    db.users.push(newUser);
    saveDB(db);
    res.json({ success: true, user: newUser });
  });

  // Check login with strict device controls
  app.post("/api/auth/login-with-device", (req, res) => {
    const { code, pin, deviceName } = req.body;
    const db = loadDB();

    const userIdx = db.users.findIndex((u: any) => u.code === code);
    if (userIdx === -1) {
      return res.status(404).json({ error: "Энэ 8 оронтой код системд бүртгэлгүй байна." });
    }

    const user = db.users[userIdx];
    if (user.isBlocked) {
      return res.status(403).json({ error: "Энэ хаяг хаагдсан байна. Төхөөрөмжийн хязгаар хэтэрсэн эсвэл зөрчил гаргасан." });
    }

    if (user.pin !== pin) {
      return res.status(401).json({ error: "Нууц пин код буруу байна." });
    }

    // Process devices tracker
    const isStaff = ["superadmin", "admin", "editor"].includes(user.role);
    if (!isStaff) {
      // Check if current device is in the deleted/blacklisted devices list
      if (user.deletedDevices && user.deletedDevices.some((d: string) => d.toLowerCase() === deviceName.toLowerCase())) {
        return res.status(403).json({
          error: "Энэ төхөөрөмжийг та өмнө нь устгасан тул дахин нэвтрэхэд заавал Ерөнхий админы (Super Admin) зөвшөөрөл шаардлагатай.",
          isDeviceApprovedRequired: true,
        });
      }

      // Check if current device already logged in
      const exists = user.devices.some((d: string) => d.toLowerCase() === deviceName.toLowerCase());
      if (!exists) {
        const currentCount = user.devices.length;

        // If they already have a reinstated limits setting
        if (user.reinstatedDevicesLimit) {
          if (currentCount >= user.reinstatedDevicesLimit) {
            // Revoke again!
            db.users[userIdx].isRevokedDueToDevices = true;
            db.users[userIdx].subscribedUntil = null; // Revoke reading role!
            db.users[userIdx].devices.push(deviceName);
            saveDB(db);
            return res.status(403).json({
              error: `Сэргээгдсэнээс хойш дахин 3-аас дээш өөр төхөөрөмжөөс нэвтэрсэн тул унших эрхийг тань ХАСЛАА! Нийт төхөөрөмж: ${db.users[userIdx].devices.length}`,
            });
          }
        } else {
          // No reinstatement before, check standard initial limit of 5
          if (currentCount >= 5) {
            db.users[userIdx].isRevokedDueToDevices = true;
            db.users[userIdx].subscribedUntil = null; // Revoke reading role!
            db.users[userIdx].devices.push(deviceName);
            saveDB(db);
            return res.status(403).json({
              error: "Та 5-аас дээш өөр төхөөрөмжнөөс (утас, компьютер, ТВ) хандсан тул унших эрхийг тань ХАСЛАА! Ерөнхий админд хандаж шинээр эрх аван сэргээлгэнэ үү.",
            });
          }
        }

        // Within limits, proceed to register device
        db.users[userIdx].devices.push(deviceName);
        saveDB(db);
      } else {
        // Device exists but let's make sure if they were previously blocked on device count, we enforce
        if (user.isRevokedDueToDevices) {
          return res.status(403).json({
            error: "Таны төхөөрөмжийн хязгаар хэтэрч эрх хасагдсан байна. Эрхээ сэргээлгэнэ үү.",
          });
        }
      }
    } else {
      // Staff have unlimited registrations, log device if not listed
      const exists = user.devices.some((d: string) => d.toLowerCase() === deviceName.toLowerCase());
      if (!exists) {
        db.users[userIdx].devices.push(deviceName);
        saveDB(db);
      }
    }

    res.json({ success: true, user: db.users[userIdx] });
  });

  // Bookmark toggler
  app.post("/api/user/bookmark", (req, res) => {
    const { code, mangaId } = req.body;
    const db = loadDB();
    const userIdx = db.users.findIndex((u: any) => u.code === code);
    if (userIdx === -1) return res.status(404).json({ error: "Хэрэглэгч олдсонгүй" });

    const user = db.users[userIdx];
    const isBookmarked = user.bookmarks.includes(mangaId);
    if (isBookmarked) {
      db.users[userIdx].bookmarks = user.bookmarks.filter((b: string) => b !== mangaId);
    } else {
      db.users[userIdx].bookmarks.push(mangaId);
    }
    saveDB(db);
    res.json({ success: true, bookmarks: db.users[userIdx].bookmarks });
  });

  // Notification bell toggler
  app.post("/api/user/notification", (req, res) => {
    const { code, mangaId } = req.body;
    const db = loadDB();
    const userIdx = db.users.findIndex((u: any) => u.code === code);
    if (userIdx === -1) return res.status(404).json({ error: "Хэрэглэгч олдсонгүй" });

    const user = db.users[userIdx];
    const isSubbed = user.notificationBell.includes(mangaId);
    if (isSubbed) {
      db.users[userIdx].notificationBell = user.notificationBell.filter((b: string) => b !== mangaId);
    } else {
      db.users[userIdx].notificationBell.push(mangaId);
    }
    saveDB(db);
    res.json({ success: true, notificationBell: db.users[userIdx].notificationBell });
  });

  // Track last read chapters
  app.post("/api/user/last-read", (req, res) => {
    const { code, mangaId, mangaTitle, chapterId, chapterTitle } = req.body;
    const db = loadDB();
    const userIdx = db.users.findIndex((u: any) => u.code === code);
    if (userIdx === -1) {
      return res.status(404).json({ error: "Хэрэглэгч олдсонгүй." });
    }

    const user = db.users[userIdx];
    if (!user.lastReadChapters) {
      user.lastReadChapters = [];
    }

    // Keep unique manga records
    user.lastReadChapters = user.lastReadChapters.filter((item: any) => item.mangaId !== mangaId);

    user.lastReadChapters.unshift({
      mangaId,
      mangaTitle,
      chapterId,
      chapterTitle,
      readAt: new Date().toISOString(),
    });

    if (user.lastReadChapters.length > 8) {
      user.lastReadChapters = user.lastReadChapters.slice(0, 8);
    }

    db.users[userIdx].lastReadChapters = user.lastReadChapters;
    saveDB(db);
    res.json({ success: true, lastReadChapters: db.users[userIdx].lastReadChapters });
  });

  // Create manga (Admins & Editors)
  app.post("/api/manga/create", (req, res) => {
    const { userCode, title, author, description, coverUrl, genres, freeChaptersLimit } = req.body;
    const db = loadDB();
    const user = db.users.find((u: any) => u.code === userCode);

    if (!user || !["superadmin", "admin", "editor"].includes(user.role)) {
      return res.status(403).json({ error: "Нийтлэх эрх хүрэлцэхгүй байна." });
    }

    const groupInfo = getUserGroupInfo(db, userCode);

    const newManga = {
      id: title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      title,
      author: author || "Үл мэдэгдэх",
      description: description || "",
      coverUrl: coverUrl || "https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=600&auto=format&fit=crop&q=80",
      genres: genres || [],
      chapters: [],
      freeChaptersLimit: freeChaptersLimit !== undefined ? Number(freeChaptersLimit) : 3,
      uploadedBy: userCode,
      uploadedByGroup: groupInfo ? groupInfo.group.id : undefined,
    };

    // Also register in group's uploaded list if applicable
    if (groupInfo) {
      const g = db.groups.find((grp: any) => grp.id === groupInfo.group.id);
      if (g) {
        if (!g.uploadedMangas) g.uploadedMangas = [];
        g.uploadedMangas.push(newManga.id);
      }
    }

    db.mangas.push(newManga);
    saveDB(db);
    res.json({ success: true, manga: newManga });
  });

  // Update existing manga details (Admins & Editors)
  app.post("/api/manga/update", (req, res) => {
    const { userCode, mangaId, title, author, description, coverUrl, genres, freeChaptersLimit } = req.body;
    const db = loadDB();
    const user = db.users.find((u: any) => u.code === userCode);

    if (!user || !["superadmin", "admin", "editor"].includes(user.role)) {
      return res.status(403).json({ error: "Засах эрх хүрэлцэхгүй байна." });
    }

    const mangaIdx = db.mangas.findIndex((m: any) => m.id === mangaId);
    if (mangaIdx === -1) {
      return res.status(404).json({ error: "Манга олдсонгүй." });
    }

    if (title) db.mangas[mangaIdx].title = title;
    if (author) db.mangas[mangaIdx].author = author || "Үл мэдэгдэх";
    if (description !== undefined) db.mangas[mangaIdx].description = description;
    if (coverUrl) db.mangas[mangaIdx].coverUrl = coverUrl;
    if (genres) db.mangas[mangaIdx].genres = genres;
    if (freeChaptersLimit !== undefined) db.mangas[mangaIdx].freeChaptersLimit = Number(freeChaptersLimit);

    saveDB(db);
    res.json({ success: true, manga: db.mangas[mangaIdx] });
  });

  // Delete manga (Moves to Trash Bin. ONLY Admins & SuperAdmins, NOT Editors)
  app.post("/api/manga/delete", (req, res) => {
    const { userCode, mangaId } = req.body;
    const db = loadDB();
    const user = db.users.find((u: any) => u.code === userCode);

    if (!user) {
      return res.status(403).json({ error: "Хэрэглэгч олдсонгүй." });
    }

    const mangaIdx = db.mangas.findIndex((m: any) => m.id === mangaId);
    if (mangaIdx === -1) {
      return res.status(404).json({ error: "Дуудагдсан манга олдсонгүй." });
    }

    const manga = db.mangas[mangaIdx];

    // Check authority: site super admin is allowed. Group super admin is allowed if manga belongs to them.
    const isSiteSuperAdmin = user.role === "superadmin";
    const groupInfo = getUserGroupInfo(db, userCode);
    const isGroupSuperAdmin = groupInfo && groupInfo.group.id === manga.uploadedByGroup && groupInfo.role === "superadmin";

    if (!isSiteSuperAdmin && !isGroupSuperAdmin) {
      return res.status(403).json({ error: "Эрх хүрэлцэхгүй байна. Зөвхөн уг мангыг оруулсан Группийн Ерөнхий админ болон Сайтын Ерөнхий Админ л устгах эрхтэй!" });
    }

    // Save to trash bin
    if (!db.trashBin) db.trashBin = { mangas: [], chapters: [] };
    if (!db.trashBin.mangas) db.trashBin.mangas = [];
    db.trashBin.mangas.push({
      deletedAt: new Date().toISOString(),
      deletedBy: user.name,
      manga
    });

    db.mangas.splice(mangaIdx, 1);
    saveDB(db);
    res.json({ success: true, message: "Мангаг хогийн сав руу амжилттай шилжүүллээ." });
  });

  // Add chapter to manga (Admins & Editors)
  app.post("/api/manga/:mangaId/chapter/create", (req, res) => {
    const { mangaId } = req.params;
    const { userCode, title, pages, contributions } = req.body; // pages contains array of base64 images or urls, contributions is [{ userCode, name, role }]
    const db = loadDB();

    const user = db.users.find((u: any) => u.code === userCode);
    if (!user || !["superadmin", "admin", "editor"].includes(user.role)) {
      return res.status(403).json({ error: "Бүлэг нэмэх эрх хүрэлцэхгүй байна." });
    }

    const mangaIdx = db.mangas.findIndex((m: any) => m.id === mangaId);
    if (mangaIdx === -1) {
      return res.status(404).json({ error: "Манга олдсонгүй" });
    }

    const groupInfo = getUserGroupInfo(db, userCode);

    const newChapter = {
      id: `chapter-${Date.now()}`,
      title,
      uploadDate: new Date().toISOString(), // Use full ISO string to support week/month filters precisely
      pages: pages || [],
      uploadedBy: userCode,
      uploadedByGroup: groupInfo ? groupInfo.group.id : undefined,
      contributions: contributions || []
    };

    // Also register in group's uploaded list if applicable
    if (groupInfo) {
      const g = db.groups.find((grp: any) => grp.id === groupInfo.group.id);
      if (g) {
        if (!g.uploadedChapters) g.uploadedChapters = [];
        g.uploadedChapters.push({ mangaId, chapterId: newChapter.id });
      }
    }

    db.mangas[mangaIdx].chapters.push(newChapter);
    saveDB(db);

    res.json({ success: true, chapter: newChapter });
  });

  // Update chapter of manga (Super Admins, Admins & Editors)
  app.post("/api/manga/:mangaId/chapter/:chapterId/update", (req, res) => {
    const { mangaId, chapterId } = req.params;
    const { userCode, title, pages, contributions } = req.body;
    const db = loadDB();

    const user = db.users.find((u: any) => u.code === userCode);
    if (!user || !["superadmin", "admin", "editor"].includes(user.role)) {
      return res.status(403).json({ error: "Бүлэг засах эрх хүрэлцэхгүй байна." });
    }

    const manga = db.mangas.find((m: any) => m.id === mangaId);
    if (!manga) {
      return res.status(404).json({ error: "Манга олдсонгүй" });
    }

    const chapterIdx = manga.chapters.findIndex((c: any) => c.id === chapterId);
    if (chapterIdx === -1) {
      return res.status(404).json({ error: "Бүлэг олдсонгүй" });
    }

    if (title !== undefined) {
      manga.chapters[chapterIdx].title = title;
    }
    if (pages !== undefined) {
      manga.chapters[chapterIdx].pages = pages;
    }
    if (contributions !== undefined) {
      manga.chapters[chapterIdx].contributions = contributions;
    }

    saveDB(db);
    res.json({ success: true, chapter: manga.chapters[chapterIdx] });
  });

  // Delete chapter (Moves to Trash Bin. ONLY Admins & SuperAdmins, NOT Editors)
  app.post("/api/manga/:mangaId/chapter/:chapterId/delete", (req, res) => {
    const { mangaId, chapterId } = req.params;
    const { userCode } = req.body;
    const db = loadDB();

    const user = db.users.find((u: any) => u.code === userCode);
    if (!user) {
      return res.status(403).json({ error: "Хэрэглэгч олдсонгүй." });
    }

    const mangaIdx = db.mangas.findIndex((m: any) => m.id === mangaId);
    if (mangaIdx !== -1) {
      const manga = db.mangas[mangaIdx];
      const chIdx = manga.chapters.findIndex((c: any) => c.id === chapterId);
      if (chIdx !== -1) {
        const chapter = manga.chapters[chIdx];

        // Check authority: site super admin is allowed. Group super admin is allowed if chapter belongs to them.
        const isSiteSuperAdmin = user.role === "superadmin";
        const groupInfo = getUserGroupInfo(db, userCode);
        const isGroupSuperAdmin = groupInfo && groupInfo.group.id === chapter.uploadedByGroup && groupInfo.role === "superadmin";

        if (!isSiteSuperAdmin && !isGroupSuperAdmin) {
          return res.status(403).json({ error: "Эрх хүрэлцэхгүй байна. Зөвхөн уг бүлгийг оруулсан Группийн Ерөнхий админ болон Сайтын Ерөнхий Админ л устгах эрхтэй!" });
        }

        // Save to trash bin chapters
        if (!db.trashBin) db.trashBin = { mangas: [], chapters: [] };
        if (!db.trashBin.chapters) db.trashBin.chapters = [];
        db.trashBin.chapters.push({
          deletedAt: new Date().toISOString(),
          deletedBy: user.name,
          mangaId: manga.id,
          mangaTitle: manga.title,
          chapter
        });

        manga.chapters.splice(chIdx, 1);
        saveDB(db);
        return res.json({ success: true, message: "Бүлгийг хогийн сав руу амжилттай шилжүүллээ." });
      }
      return res.status(404).json({ error: "Бүлэг олдсонгүй." });
    }
    res.status(404).json({ error: "Манга олдсонгүй" });
  });

  // GET Trash bin contents
  app.get("/api/admin/trash", (req, res) => {
    const userCode = req.query.userCode as string;
    const db = loadDB();
    const user = db.users.find((u: any) => u.code === userCode);

    if (!user || !["superadmin", "admin"].includes(user.role)) {
      return res.status(403).json({ error: "Харахаас өмнө нэвтрэх эсвэл админ эрхтэй байх шаардлагатай." });
    }

    res.json({ success: true, trashBin: db.trashBin });
  });

  // Restore details from Trash Bin
  app.post("/api/admin/trash/restore", (req, res) => {
    const { userCode, type, id } = req.body;
    const db = loadDB();
    const user = db.users.find((u: any) => u.code === userCode);

    if (!user || !["superadmin", "admin"].includes(user.role)) {
      return res.status(403).json({ error: "Зөвхөн админууд хогийн савнаас мэдээлэл сэргээх эрхтэй!" });
    }

    if (!db.trashBin) db.trashBin = { mangas: [], chapters: [] };

    if (type === "manga") {
      const trashIdx = db.trashBin.mangas.findIndex((m: any) => m.manga.id === id);
      if (trashIdx === -1) {
        return res.status(404).json({ error: "Сэргээх манга хогийн савнаас олдсонгүй." });
      }

      const trashItem = db.trashBin.mangas[trashIdx];
      // Ensure it doesn't already exist in the active collection
      const exists = db.mangas.some((m: any) => m.id === trashItem.manga.id);
      if (!exists) {
        db.mangas.push(trashItem.manga);
      }

      db.trashBin.mangas.splice(trashIdx, 1);
      saveDB(db);
      return res.json({ success: true, trashBin: db.trashBin, message: "Мангыг амжилттай сэргээлээ." });
    } else if (type === "chapter") {
      const trashIdx = db.trashBin.chapters.findIndex((c: any) => c.chapter.id === id);
      if (trashIdx === -1) {
        return res.status(404).json({ error: "Сэргээх бүлэг хогийн савнаас олдсонгүй." });
      }

      const trashItem = db.trashBin.chapters[trashIdx];
      const mangaIdx = db.mangas.findIndex((m: any) => m.id === trashItem.mangaId);
      if (mangaIdx === -1) {
        return res.status(400).json({ error: "Сэргээх бүлгийн хамаарах эх манга системд устсан тул эхлээд мангаг сэргээнэ үү." });
      }

      // Add back to chapter list
      const chExists = db.mangas[mangaIdx].chapters.some((c: any) => c.id === trashItem.chapter.id);
      if (!chExists) {
        db.mangas[mangaIdx].chapters.push(trashItem.chapter);
        // Sort chapters chronologically or by ID to maintain correct flow
        db.mangas[mangaIdx].chapters.sort((a: any, b: any) => a.id.localeCompare(b.id));
      }

      db.trashBin.chapters.splice(trashIdx, 1);
      saveDB(db);
      return res.json({ success: true, trashBin: db.trashBin, message: "Бүлгийг амжилттай сэргээлээ." });
    }

    res.status(400).json({ error: "Буруу төрөл сонгогдсон байна." });
  });

  // Permanently delete details from Trash Bin
  app.post("/api/admin/trash/permanent-delete", (req, res) => {
    const { userCode, type, id } = req.body;
    const db = loadDB();
    const user = db.users.find((u: any) => u.code === userCode);

    if (!user || user.role !== "superadmin") {
      return res.status(403).json({ error: "Зөвхөн Ерөнхий Админ (Super Admin) мэдээллийг системээс бүрмөсөн устгах эрхтэй!" });
    }

    if (!db.trashBin) db.trashBin = { mangas: [], chapters: [] };

    if (type === "manga") {
      const idx = db.trashBin.mangas.findIndex((m: any) => m.manga.id === id);
      if (idx !== -1) {
        db.trashBin.mangas.splice(idx, 1);
        saveDB(db);
        return res.json({ success: true, trashBin: db.trashBin, message: "Мангаг системээс бүрмөсөн устгалаа." });
      }
    } else if (type === "chapter") {
      const idx = db.trashBin.chapters.findIndex((c: any) => c.chapter.id === id);
      if (idx !== -1) {
        db.trashBin.chapters.splice(idx, 1);
        saveDB(db);
        return res.json({ success: true, trashBin: db.trashBin, message: "Бүлгийг системээс бүрмөсөн устгалаа." });
      }
    }

    res.status(404).json({ error: "Устгах зүйл хогийн савнаас олдсонгүй." });
  });

  // Clear all items in Trash Bin
  app.post("/api/admin/trash/clear", (req, res) => {
    const { userCode } = req.body;
    const db = loadDB();
    const user = db.users.find((u: any) => u.code === userCode);

    if (!user || user.role !== "superadmin") {
      return res.status(403).json({ error: "Зөвхөн Ерөнхий Админ (Super Admin) хогийн савыг хоослох эрхтэй!" });
    }

    db.trashBin = { mangas: [], chapters: [] };
    saveDB(db);
    res.json({ success: true, trashBin: db.trashBin, message: "Хогийн савыг бүрэн хоослолоо." });
  });

  // Secret videos listing (Requires subscription validation!)
  app.get("/api/secret/videos", (req, res) => {
    const userCode = req.query.userCode as string;
    const db = loadDB();

    const user = db.users.find((u: any) => u.code === userCode);
    if (!user) {
      return res.status(401).json({ error: "Хандахын тулд нэвтэрнэ үү." });
    }

    const hasAccess = ["superadmin", "admin", "editor"].includes(user.role) ||
      user.subscribedUntil === "infinite" ||
      (user.subscribedUntil && new Date(user.subscribedUntil) > new Date());

    if (!hasAccess) {
      return res.status(403).json({ error: "Эхлээд Манга Эрхтэй хэрэглэгч болох шаардлагатай." });
    }

    res.json(db.secretVideos);
  });

  // Add secret movie/video
  app.post("/api/secret/videos/create", (req, res) => {
    const { userCode, title, duration, type, videoUrl, description } = req.body;
    const db = loadDB();

    const user = db.users.find((u: any) => u.code === userCode);
    if (!user || !["superadmin", "admin", "editor"].includes(user.role)) {
      return res.status(403).json({ error: "Татах эрх мэдэлгүй байна." });
    }

    const newVideo = {
      id: `video-${Date.now()}`,
      title,
      duration: duration || "10 минут",
      type: type || "short",
      videoUrl: videoUrl || "https://www.w3schools.com/html/mov_bbb.mp4",
      description: description || "",
    };

    db.secretVideos.push(newVideo);
    saveDB(db);
    res.json({ success: true, video: newVideo });
  });

  // Submit bank transfer payment for manual approval
  app.post("/api/payment/submit", (req, res) => {
    const { userCode, planId, amount, senderName, bankAccount } = req.body;
    const db = loadDB();

    const newTx = {
      id: `tx-${Date.now()}`,
      userCode,
      planId,
      amount,
      senderName,
      bankAccount,
      submittedAt: new Date().toISOString(),
      status: "pending",
    };

    db.verificationQueue.push(newTx);
    saveDB(db);
    res.json({ success: true, transaction: newTx });
  });

  // Fetch administrator data panel
  app.get("/api/admin/panel-data", (req, res) => {
    const userCode = req.query.userCode as string;
    const db = loadDB();

    const user = db.users.find((u: any) => u.code === userCode);
    if (!user || !["superadmin", "admin"].includes(user.role)) {
      return res.status(403).json({ error: "Энэ хуудсыг зөвхөн админууд удирдах боломжтой." });
    }

    res.json({
      users: db.users,
      verificationQueue: db.verificationQueue,
      mangas: db.mangas,
      groups: db.groups || [],
    });
  });

  // Grant Subscription manually by typing/selecting days
  app.post("/api/admin/grant-subscription", (req, res) => {
    const { adminCode, targetUserCode, days, isUnlimited } = req.body;
    const db = loadDB();

    const admin = db.users.find((u: any) => u.code === adminCode);
    if (!admin || !["superadmin", "admin"].includes(admin.role)) {
      return res.status(403).json({ error: "Эрх хүрэлцэхгүй байна." });
    }

    const targetIdx = db.users.findIndex((u: any) => u.code === targetUserCode);
    if (targetIdx === -1) {
      return res.status(404).json({ error: "Хэрэглэгч системд байхгүй байна." });
    }

    // Reinstate the user's device restrictions on new subscription grant!
    db.users[targetIdx].isRevokedDueToDevices = false;
    db.users[targetIdx].reinstatedDevicesLimit = db.users[targetIdx].devices.length + 3;

    if (isUnlimited) {
      db.users[targetIdx].subscribedUntil = "infinite";
    } else {
      const addedMs = Number(days) * 24 * 60 * 60 * 1000;
      let startFrom = new Date();
      // If already subscribed, carry over extension
      if (db.users[targetIdx].subscribedUntil && db.users[targetIdx].subscribedUntil !== "infinite") {
        const currentExp = new Date(db.users[targetIdx].subscribedUntil);
        if (currentExp > startFrom) {
          startFrom = currentExp;
        }
      }
      db.users[targetIdx].subscribedUntil = new Date(startFrom.getTime() + addedMs).toISOString();
    }

    saveDB(db);
    res.json({ success: true, user: db.users[targetIdx] });
  });

  // Set/Alter User Roles (Super Admin allows other Super Admins; Admin can change Editors, regular Admin, can fully ban or modify limits)
  app.post("/api/admin/set-user-role", (req, res) => {
    const { adminCode, targetUserCode, newRole, enableBanning, devicesLimit, additionalDevicesApproved, revokeSubscription } = req.body;
    const db = loadDB();

    const admin = db.users.find((u: any) => u.code === adminCode);
    if (!admin || !["superadmin", "admin"].includes(admin.role)) {
      return res.status(403).json({ error: "Зөвхөн админууд эрх удирдах боломжтой." });
    }

    const targetIdx = db.users.findIndex((u: any) => u.code === targetUserCode);
    if (targetIdx === -1) {
      return res.status(404).json({ error: "Хэрэглэгч олдсонгүй." });
    }

    const targetUser = db.users[targetIdx];

    // Regular admin restricts: can change 'user' or 'editor' roles, but cannot touch admin/superadmin roles.
    if (newRole && newRole !== targetUser.role) {
      if (admin.role !== "superadmin") {
        const allowedRolesForAdmin = ["user", "editor"];
        if (!allowedRolesForAdmin.includes(newRole) || !allowedRolesForAdmin.includes(targetUser.role)) {
          return res.status(403).json({ error: "Энгийн Админ нь зөвхөн Эдитор нэмэх, хасах (Уншигч болгох) эрхтэй. Өөр админ удирдах эрхгүй." });
        }
      }
    }

    if (newRole) targetUser.role = newRole;
    if (devicesLimit !== undefined) targetUser.devicesLimit = Number(devicesLimit);
    if (additionalDevicesApproved !== undefined) targetUser.additionalDevicesApproved = Number(additionalDevicesApproved);
    if (enableBanning !== undefined) targetUser.isBlocked = !!enableBanning;
    if (revokeSubscription) {
      targetUser.subscribedUntil = null;
    }

    db.users[targetIdx] = targetUser;
    saveDB(db);

    res.json({ success: true, user: targetUser });
  });

  // Delete user account from system (Admins & SuperAdmins. But regular Admin can only delete users or editors, not other admins/superadmins)
  app.post("/api/admin/delete-user", (req, res) => {
    const { adminCode, targetUserCode } = req.body;
    const db = loadDB();

    const admin = db.users.find((u: any) => u.code === adminCode);
    if (!admin || !["superadmin", "admin"].includes(admin.role)) {
      return res.status(403).json({ error: "Зөвхөн админууд хэрэглэгч устгах эрхтэй." });
    }

    const targetIdx = db.users.findIndex((u: any) => u.code === targetUserCode);
    if (targetIdx === -1) {
      return res.status(404).json({ error: "Хэрэглэгч олдсонгүй." });
    }

    const targetUser = db.users[targetIdx];

    // Regular admin restricts: cannot delete another admin or superadmin
    if (admin.role !== "superadmin") {
      if (["admin", "superadmin"].includes(targetUser.role)) {
        return res.status(403).json({ error: "Энгийн Админ нь бусад админ, ерөнхий админуудыг устгах эрхгүй." });
      }
    }

    // Prevent deleting self
    if (adminCode === targetUserCode) {
      return res.status(400).json({ error: "Өөрийн акаунтыг устгах боломжгүй." });
    }

    db.users.splice(targetIdx, 1);
    saveDB(db);

    res.json({ success: true, message: "Хэрэглэгчийг системээс бүрмөсөн устгалаа." });
  });

  // Approve manual transaction
  app.post("/api/admin/approve-transaction", (req, res) => {
    const { adminCode, transactionId } = req.body;
    const db = loadDB();

    const admin = db.users.find((u: any) => u.code === adminCode);
    if (!admin || !["superadmin", "admin"].includes(admin.role)) {
      return res.status(403).json({ error: "Эрх хүрэлцэхгүй байна." });
    }

    const txIdx = db.verificationQueue.findIndex((t: any) => t.id === transactionId);
    if (txIdx === -1) {
      return res.status(404).json({ error: "Гүйлгээ олдсонгүй." });
    }

    const tx = db.verificationQueue[txIdx];
    if (tx.status !== "pending") {
      return res.json({ success: true, info: "Өмнө нь боловсруулагдсан гүйлгээ" });
    }

    // Automatically calculate and expand target user's duration
    const targetIdx = db.users.findIndex((u: any) => u.code === tx.userCode);
    if (targetIdx !== -1) {
      let daysToAdd = 30;
      if (tx.planId === "7_days") daysToAdd = 7;
      else if (tx.planId === "14_days") daysToAdd = 14;
      else if (tx.planId === "1_month") daysToAdd = 30;
      else if (tx.planId === "2_months") daysToAdd = 60;
      else if (tx.planId === "3_months") daysToAdd = 90;
      else if (tx.planId === "6_months") daysToAdd = 180;
      else if (tx.planId === "1_year") daysToAdd = 365;

      const addedMs = daysToAdd * 24 * 60 * 60 * 1000;
      let startFrom = new Date();

      if (db.users[targetIdx].subscribedUntil && db.users[targetIdx].subscribedUntil !== "infinite") {
        const currentExp = new Date(db.users[targetIdx].subscribedUntil);
        if (currentExp > startFrom) {
          startFrom = currentExp;
        }
      }

      db.users[targetIdx].subscribedUntil = new Date(startFrom.getTime() + addedMs).toISOString();
      
      // Reinstate device restrictions on transaction approval!
      db.users[targetIdx].isRevokedDueToDevices = false;
      db.users[targetIdx].reinstatedDevicesLimit = db.users[targetIdx].devices.length + 3;

      db.verificationQueue[txIdx].status = "approved";

      saveDB(db);
      return res.json({ success: true, msg: "Гүйлгээ баталгаажлаа. Хэрэглэгчийн эрх автоматаар сунгагдлаа!" });
    }

    res.status(404).json({ error: "Гүйлгээний хэрэглэгч системд байхгүй байна." });
  });

  // Decline transaction
  app.post("/api/admin/decline-transaction", (req, res) => {
    const { adminCode, transactionId } = req.body;
    const db = loadDB();

    const admin = db.users.find((u: any) => u.code === adminCode);
    if (!admin || !["superadmin", "admin"].includes(admin.role)) {
      return res.status(403).json({ error: "Эрх хүрэлцэхгүй байна." });
    }

    const txIdx = db.verificationQueue.findIndex((t: any) => t.id === transactionId);
    if (txIdx !== -1) {
      db.verificationQueue[txIdx].status = "declined";
      saveDB(db);
      return res.json({ success: true });
    }
    res.status(404).json({ error: "Олдсонгүй" });
  });

  // Update site pricing (Accessible by regular admins + super admins)
  app.post("/api/admin/update-prices", (req, res) => {
    const { adminCode, prices } = req.body;
    const db = loadDB();

    const admin = db.users.find((u: any) => u.code === adminCode);
    if (!admin || !["superadmin", "admin"].includes(admin.role)) {
      return res.status(403).json({ error: "Зөвхөн админууд үнийг удирдах боломжтой." });
    }

    db.siteConfig.prices = {
      ...db.siteConfig.prices,
      ...prices,
    };

    saveDB(db);
    res.json({ success: true, prices: db.siteConfig.prices });
  });

  // Update payment information and apps (Super Admin only check)
  app.post("/api/admin/update-bank-details", (req, res) => {
    const { adminCode, accountNumber, accountName, bankingApps } = req.body;
    const db = loadDB();

    const admin = db.users.find((u: any) => u.code === adminCode);
    // User requested "Ерөнхий админ нь хамгийн дээд тушаалтан нь буюу ситэ ийн бүх зүйлийг удирдах эрхтэй"
    // "тэрийг нь ерөнхий admin бичиж солих эрхтэй... дансыг... хүлээн авагчийн нэр"
    if (!admin || admin.role !== "superadmin") {
      return res.status(403).json({ error: "Зөвхөн Ерөнхий Админ (Super Admin) дансны мэдээллийг өөрчлөх боломжтой." });
    }

    if (accountNumber) db.siteConfig.accountNumber = accountNumber;
    if (accountName) db.siteConfig.accountName = accountName;
    if (bankingApps) db.siteConfig.bankingApps = bankingApps;

    saveDB(db);
    res.json({ success: true, siteConfig: db.siteConfig });
  });

  // Super Admin site rebranding, custom global word changes, template shifts
  app.post("/api/admin/update-site-config", (req, res) => {
    const { adminCode, name, description, primaryColor, accentColor, requireSubscription, logoUrl, coverUrl } = req.body;
    const db = loadDB();

    const admin = db.users.find((u: any) => u.code === adminCode);
    if (!admin || admin.role !== "superadmin") {
      return res.status(403).json({ error: "Зөвхөн Ерөнхий Админ (Super Admin) системийн загвар, нэрийг солих боломжтой." });
    }

    if (name) db.siteConfig.name = name;
    if (description) db.siteConfig.description = description;
    if (primaryColor) db.siteConfig.primaryColor = primaryColor;
    if (accentColor) db.siteConfig.accentColor = accentColor;
    if (requireSubscription !== undefined) db.siteConfig.requireSubscription = !!requireSubscription;
    if (logoUrl !== undefined) db.siteConfig.logoUrl = logoUrl;
    if (coverUrl !== undefined) db.siteConfig.coverUrl = coverUrl;

    saveDB(db);
    res.json({ success: true, siteConfig: db.siteConfig });
  });

  // --- COLLABORATION TEAMS / GROUPS & STAFF SALARY API ENDPOINTS ---

  // 1. GET ALL GROUPS
  app.get("/api/groups", (req, res) => {
    const db = loadDB();
    res.json({ success: true, groups: db.groups || [] });
  });

  // 2. CREATE A NEW GROUP: Only Site Super Admin ("superadmin")
  app.post("/api/groups/create", (req, res) => {
    const { userCode, name, superAdminCode } = req.body;
    const db = loadDB();

    const siteAdmin = db.users.find((u: any) => u.code === userCode);
    if (!siteAdmin || siteAdmin.role !== "superadmin") {
      return res.status(403).json({ error: "Зөвхөн Сайтын Ерөнхий Админ (Site Super Admin) шинэ групп үүсгэх эрхтэй." });
    }

    if (!name || !superAdminCode) {
      return res.status(400).json({ error: "Группийн нэр болон Группийн ерөнхий админы код шаардлагатай." });
    }

    const groupAdmin = db.users.find((u: any) => u.code === superAdminCode);
    if (!groupAdmin) {
      return res.status(404).json({ error: "Группийн админаар томилох хэрэглэгч олдсонгүй." });
    }

    // Assign admin role if not already higher
    if (groupAdmin.role === "user") {
      groupAdmin.role = "admin";
    }

    const newGroup = {
      id: `group-${Date.now()}`,
      name,
      superAdminCode,
      members: [
        { userCode: groupAdmin.code, name: groupAdmin.name, role: "superadmin" }
      ],
      uploadedMangas: [],
      uploadedChapters: []
    };

    if (!db.groups) db.groups = [];
    db.groups.push(newGroup);
    saveDB(db);

    res.json({ success: true, message: "Шинэ групп амжилттай үүсгэгдлээ.", group: newGroup, groups: db.groups });
  });

  // 3. UPDATE GROUP NAME: Site Super Admin or Group Super Admin of that group
  app.post("/api/groups/:id/update-name", (req, res) => {
    const { id } = req.params;
    const { userCode, name } = req.body;
    const db = loadDB();

    const user = db.users.find((u: any) => u.code === userCode);
    const group = (db.groups || []).find((g: any) => g.id === id);

    if (!group) {
      return res.status(404).json({ error: "Групп олдсонгүй." });
    }

    const isSiteSuperAdmin = user && user.role === "superadmin";
    const isGroupSuperAdmin = group.superAdminCode === userCode;

    if (!isSiteSuperAdmin && !isGroupSuperAdmin) {
      return res.status(403).json({ error: "Зөвхөн уг группийн Үүсгэн байгуулагч эсвэл Сайтын Ерөнхий Админ нэрийг засах эрхтэй." });
    }

    if (!name || name.trim() === "") {
      return res.status(400).json({ error: "Группийн нэр хоосон байж болохгүй." });
    }

    group.name = name.trim();
    saveDB(db);

    res.json({ success: true, message: "Группийн нэр амжилттай солигдлоо.", group, groups: db.groups });
  });

  // 4. ADD GROUP SUPER ADMIN: Only Site Super Admin
  app.post("/api/groups/:id/add-super-admin", (req, res) => {
    const { id } = req.params;
    const { userCode, targetUserCode } = req.body;
    const db = loadDB();

    const siteAdmin = db.users.find((u: any) => u.code === userCode);
    if (!siteAdmin || siteAdmin.role !== "superadmin") {
      return res.status(403).json({ error: "Зөвхөн Сайтын Ерөнхий Админ группэд өөр нэг ерөнхий админ нэмэх эрхтэй." });
    }

    const group = (db.groups || []).find((g: any) => g.id === id);
    if (!group) {
      return res.status(404).json({ error: "Групп олдсонгүй." });
    }

    const targetUser = db.users.find((u: any) => u.code === targetUserCode);
    if (!targetUser) {
      return res.status(404).json({ error: "Нэмэх хэрэглэгч олдсонгүй." });
    }

    // Set targetUser staff role
    if (targetUser.role === "user") {
      targetUser.role = "admin";
    }

    // Add to group members as superadmin if not already in group
    const existingMemberIdx = group.members.findIndex((m: any) => m.userCode === targetUserCode);
    if (existingMemberIdx !== -1) {
      group.members[existingMemberIdx].role = "superadmin";
    } else {
      group.members.push({
        userCode: targetUser.code,
        name: targetUser.name,
        role: "superadmin"
      });
    }

    // Update group main superAdminCode
    group.superAdminCode = targetUserCode;

    saveDB(db);
    res.json({ success: true, message: "Группийн Ерөнхий админ амжилттай томилогдлоо.", group, groups: db.groups });
  });

  // 5. ADD GROUP MEMBER (admin/editor inside group): Group Super Admin of that group or Site Super Admin
  app.post("/api/groups/:id/add-member", (req, res) => {
    const { id } = req.params;
    const { userCode, targetUserCode, role } = req.body; // role inside group: "admin" | "editor"
    const db = loadDB();

    const group = (db.groups || []).find((g: any) => g.id === id);
    if (!group) {
      return res.status(404).json({ error: "Групп олдсонгүй." });
    }

    // Check if user is Group's Super Admin (superAdminCode) or Site Super Admin
    const isSiteSuperAdmin = db.users.find((u: any) => u.code === userCode)?.role === "superadmin";
    const isGroupSuperAdmin = group.superAdminCode === userCode;

    if (!isSiteSuperAdmin && !isGroupSuperAdmin) {
      return res.status(403).json({ error: "Зөвхөн уг группийн Ерөнхий админ өөрийн группийн гишүүн, админ, эдиторыг нэмэх эрхтэй." });
    }

    const targetUser = db.users.find((u: any) => u.code === targetUserCode);
    if (!targetUser) {
      return res.status(404).json({ error: "Нэмэх гишүүн олдсонгүй (Уг кодтой хэрэглэгч бүртгэлгүй байна)." });
    }

    // Update system-wide role optionally to match if they are user (at least editor)
    if (targetUser.role === "user") {
      targetUser.role = "editor";
    }

    // Check if already in group
    const existingMember = group.members.find((m: any) => m.userCode === targetUserCode);
    if (existingMember) {
      existingMember.role = role || "editor";
    } else {
      group.members.push({
        userCode: targetUser.code,
        name: targetUser.name,
        role: role || "editor"
      });
    }

    saveDB(db);
    res.json({ success: true, message: "Группийн гишүүн амжилттай нэмэгдлээ.", group, groups: db.groups });
  });

  // 6. REMOVE GROUP MEMBER: Group Super Admin or Site Super Admin
  app.post("/api/groups/:id/remove-member", (req, res) => {
    const { id } = req.params;
    const { userCode, targetUserCode } = req.body;
    const db = loadDB();

    const group = (db.groups || []).find((g: any) => g.id === id);
    if (!group) {
      return res.status(404).json({ error: "Групп олдсонгүй." });
    }

    const isSiteSuperAdmin = db.users.find((u: any) => u.code === userCode)?.role === "superadmin";
    const isGroupSuperAdmin = group.superAdminCode === userCode;

    if (!isSiteSuperAdmin && !isGroupSuperAdmin) {
      return res.status(403).json({ error: "Гишүүнийг устгах эрх хүрэлцэхгүй байна." });
    }

    group.members = group.members.filter((m: any) => m.userCode !== targetUserCode);
    
    // If we removed the main super admin, update it
    if (group.superAdminCode === targetUserCode) {
      const remainingSuper = group.members.find((m: any) => m.role === "superadmin");
      group.superAdminCode = remainingSuper ? remainingSuper.userCode : "";
    }

    saveDB(db);
    res.json({ success: true, message: "Гишүүн группийн бүрэлдэхүүнээс хасагдлаа.", group, groups: db.groups });
  });

  // 7. GET CONFIGS FOR SALARY
  app.get("/api/admin/salary-rates", (req, res) => {
    const db = loadDB();
    res.json({ success: true, salaryRates: db.siteConfig.salaryRates || { translation: 5000, edit: 3000, typeset: 2000, all: 9000 } });
  });

  // 8. UPDATE SALARY CONFIGS: Only Site Super Admin
  app.post("/api/admin/salary-rates", (req, res) => {
    const { userCode, rates } = req.body;
    const db = loadDB();

    const admin = db.users.find((u: any) => u.code === userCode);
    if (!admin || admin.role !== "superadmin") {
      return res.status(403).json({ error: "Зөвхөн Сайтын Ерөнхий Админ (Site Super Admin) цалингийн үнэлгээний тарифыг солих боломжтой." });
    }

    if (rates) {
      db.siteConfig.salaryRates = {
        translation: Number(rates.translation || 0),
        edit: Number(rates.edit || 0),
        typeset: Number(rates.typeset || 0),
        all: Number(rates.all || 0)
      };
    }

    saveDB(db);
    res.json({ success: true, message: "Цалингийн тариф амжилттай шинэчлэгдлээ.", salaryRates: db.siteConfig.salaryRates });
  });

  // AI Dialog Eraser / Smart Text Translation placement algorithm (Gemini-Powered)
  app.post("/api/ai/clean-text", async (req, res) => {
    const { imageBase64, translationLines } = req.body;

    if (!aiClient || !imageBase64) {
      // Return beautiful offline heuristic response if no API Key provided or active
      return res.json({
        success: true,
        cleanedImage: null, // Client handles Canvas simulated erasure inside bubbles
        speechBubbles: [
          { x: 25, y: 30, w: 50, h: 20, originalText: "DIALOGUE TEXT HERE", recommendedText: translationLines && translationLines[0] ? translationLines[0] : "Монгол орчуулга энд" },
          { x: 120, y: 150, w: 60, h: 25, originalText: "ANOTHER TALK", recommendedText: translationLines && translationLines[1] ? translationLines[1] : "Залуу бүлгийн яриа энд" },
        ],
        offlineMode: true,
      });
    }

    try {
      // Query server-side Gemini 3.5 Flash to list visual coordinates of manga speech bubbles for cleaning!
      const contentPrompt = `You are a Manga typesetting expert. Your task is to detect all text speech bubbles in this manga page. 
For each detected speech bubble, provide estimated coordinate boxes (using relative percentages 0-200 for easier alignment on standard grids) where dialog text resides, so we can clean and auto-replace them.
If translation files are given: [${(translationLines || []).join(", ")}], try the match algorithm to map translation lines sequentially to bubbles.
Return strictly a JSON object matching this schema:
{
  "speechBubbles": [
    { "x": number, "y": number, "w": number, "h": number, "originalText": "string", "recommendedText": "string" }
  ]
}
Do not write markdown block quotes around JSON code blocks, just raw JSON text parsed directly.`;

      const response = await aiClient.models.generateContent({
        model: "gemini-3.5-flash",
        contents: [
          {
            inlineData: {
              mimeType: "image/png",
              data: imageBase64.replace(/^data:image\/\w+;base64,/, ""),
            },
          },
          contentPrompt,
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              speechBubbles: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    x: { type: Type.NUMBER, description: "X percentage from left (0 to 180)" },
                    y: { type: Type.NUMBER, description: "Y percentage from top (0 to 180)" },
                    w: { type: Type.NUMBER, description: "Width percentage" },
                    h: { type: Type.NUMBER, description: "Height percentage" },
                    originalText: { type: Type.STRING, description: "English/Foreign dialogue" },
                    recommendedText: { type: Type.STRING, description: "Mongolian translation matched" },
                  },
                },
              },
            },
            required: ["speechBubbles"],
          },
        },
      });

      const parsed = JSON.parse(response.text || "{}");
      res.json({
        success: true,
        speechBubbles: parsed.speechBubbles || [],
        offlineMode: false,
      });
    } catch (e: any) {
      console.error("Gemini Bubble Detector failure:", e);
      res.json({
        success: true,
        speechBubbles: [
          { x: 30, y: 40, w: 60, h: 25, originalText: "ERROR OCCURRED IN AI ENGINE", recommendedText: translationLines && translationLines[0] ? translationLines[0] : "Монгол орчуулга энд" },
        ],
        offlineMode: true,
      });
    }
  });

  // User deletes their registered device from their profile
  app.post("/api/user/delete-device", (req, res) => {
    const { code, deviceName } = req.body;
    const db = loadDB();
    const userIdx = db.users.findIndex((u: any) => u.code === code);
    if (userIdx === -1) {
      return res.status(404).json({ error: "Хэрэглэгч олдсонгүй." });
    }

    const user = db.users[userIdx];
    const updatedDevices = (user.devices || []).filter((d: string) => d.toLowerCase() !== deviceName.toLowerCase());
    
    // Store in deletedDevices list to require Super Admin approval for re-login on this device
    const deletedDevices = user.deletedDevices || [];
    if (!deletedDevices.some((d: string) => d.toLowerCase() === deviceName.toLowerCase())) {
      deletedDevices.push(deviceName);
    }

    db.users[userIdx].devices = updatedDevices;
    db.users[userIdx].deletedDevices = deletedDevices;
    saveDB(db);

    res.json({ success: true, devices: updatedDevices, deletedDevices });
  });

  // Approve deleted device (only superadmin, as requested: "заавал ерөнхий админы зөвшөөрөл хэрэгтэй")
  app.post("/api/admin/approve-deleted-device", (req, res) => {
    const { adminCode, targetUserCode, deviceName } = req.body;
    const db = loadDB();
    const admin = db.users.find((u: any) => u.code === adminCode);

    if (!admin || admin.role !== "superadmin") {
      return res.status(403).json({ error: "Зөвхөн Ерөнхий Админ (Super Admin) устгасан төхөөрөмжийг зөвшөөрөх эрхтэй." });
    }

    const targetIdx = db.users.findIndex((u: any) => u.code === targetUserCode);
    if (targetIdx === -1) {
      return res.status(404).json({ error: "Хэрэглэгч олдсонгүй." });
    }

    const targetUser = db.users[targetIdx];
    targetUser.deletedDevices = (targetUser.deletedDevices || []).filter((d: string) => d.toLowerCase() !== deviceName.toLowerCase());

    db.users[targetIdx] = targetUser;
    saveDB(db);

    res.json({ success: true, deletedDevices: targetUser.deletedDevices });
  });

  // VITE DEV SERVER AND PRODUCTION INDEX fallbacks
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server started. Open development server locally in Port ${PORT}.`);
  });
}

startServer();
