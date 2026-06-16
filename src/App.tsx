import React, { useState, useEffect, useRef } from "react";
import {
  Menu,
  X,
  Compass,
  CreditCard,
  Sliders,
  User as UserIcon,
  Flame,
  Shield,
  Eye,
  LogOut,
  Edit,
  Save,
  Plus,
  RefreshCw,
  FolderMinus,
  Settings,
  Tv,
  Users,
  Smartphone,
  Phone,
  Unlock,
  ChevronRight,
  BookOpen,
  Camera,
  Star,
  Bell,
  Trash2
} from "lucide-react";
import { User, Manga, SiteConfig, Role } from "./types";
import SubscriptionWindow from "./components/SubscriptionWindow";
import MangaReader from "./components/MangaReader";
import MangaCreator from "./components/MangaCreator";
import AdminPanel from "./components/AdminPanel";
import SecretSection from "./components/SecretSection";

export default function App() {
  // Global App States
  const [siteConfig, setSiteConfig] = useState<SiteConfig | null>(null);
  const [mangas, setMangas] = useState<Manga[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<string>("home"); // "home" | "subscription" | "editor" | "admin" | "secret" | "profile"
  const [selectedMangaId, setSelectedMangaId] = useState<string | null>(null);
  const [selectedReaderChapterId, setSelectedReaderChapterId] = useState<string | null>(null);
  const [selectedGenre, setSelectedGenre] = useState<string>("All");
  const [newChapterNotification, setNewChapterNotification] = useState<{ mangaTitle: string; chapterTitle: string } | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Authentication states
  const [loginCode, setLoginCode] = useState("");
  const [loginPin, setLoginPin] = useState("");
  const [deviceName, setDeviceName] = useState("Хувийн Утас (Default)");
  const [authMethod, setAuthMethod] = useState<"code" | "register">("code");

  // Registration States
  const [regName, setRegName] = useState("");
  const [regPin, setRegPin] = useState("");
  const [regMethod, setRegMethod] = useState<"Gmail" | "Google" | "Facebook" | "Phone">("Google");
  const [regIdentifier, setRegIdentifier] = useState("");

  // Secret Unlocking State (Tappings tracker)
  const [logoTapCount, setLogoTapCount] = useState(0);
  const [isSecretUnlocked, setIsSecretUnlocked] = useState(false);

  // Super Admin direct/inline editing mode
  const [isSuperAdminEditMode, setIsSuperAdminEditMode] = useState(false);
  const [siteInlineEditorOpen, setSiteInlineEditorOpen] = useState(false);
  const [editTextKey, setEditTextKey] = useState("");
  const [editTextVal, setEditTextVal] = useState("");

  // Local theme override states (Хэрэглэгч хэвшүүлэх өнгө)
  const [localPrimaryColor, setLocalPrimaryColor] = useState<string>("");
  const [hiddenSections, setHiddenSections] = useState<string[]>([]); // sections removed by Super Admin

  // Fetch initial public platform data
  const fetchPublicData = async () => {
    try {
      const res = await fetch("/api/db/public-data");
      const data = await res.json();
      if (res.ok) {
        setSiteConfig(data.siteConfig);
        setMangas(data.mangas);
      }
    } catch (e) {
      console.error("Public load failure", e);
    }
  };

  useEffect(() => {
    fetchPublicData();
    // Default account registration trigger for quick demo reviews
    const savedUserCode = localStorage.getItem("misora_user_code");
    if (savedUserCode) {
      handleAutoLogin(savedUserCode);
    }
  }, []);

  // Poll for updates every 8 seconds to enable real-time notification bells
  useEffect(() => {
    const interval = setInterval(() => {
      fetchPublicData();
    }, 8000);
    return () => clearInterval(interval);
  }, []);

  // Real-time chapter detector for bell-subscribed mangas
  const prevChaptersCountRef = useRef<Record<string, number>>({});
  useEffect(() => {
    if (mangas.length > 0 && currentUser) {
      const activeBells = currentUser.notificationBell || [];
      mangas.forEach((m) => {
        const currentCount = m.chapters?.length || 0;
        const prevCount = prevChaptersCountRef.current[m.id];
        
        // If chapters count increased and user has bell subscribed
        if (prevCount !== undefined && currentCount > prevCount && activeBells.includes(m.id)) {
          // Newest chapter is usually either first or last, let's find the newly added one
          const latestChapter = m.chapters?.[m.chapters.length - 1];
          if (latestChapter) {
            setNewChapterNotification({
              mangaTitle: m.title,
              chapterTitle: latestChapter.title,
            });
            // Play a gentle notification sound using Web Audio API if browser allows
            try {
              const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
              const osc = audioCtx.createOscillator();
              const gain = audioCtx.createGain();
              osc.connect(gain);
              gain.connect(audioCtx.destination);
              osc.type = "sine";
              osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
              osc.frequency.setValueAtTime(880, audioCtx.currentTime + 0.15); // A5
              gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
              gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);
              osc.start();
              osc.stop(audioCtx.currentTime + 0.4);
            } catch (e) {
              console.log("Audio notify ignored:", e);
            }
          }
        }
        
        // Update ref
        prevChaptersCountRef.current[m.id] = currentCount;
      });
    } else if (mangas.length > 0) {
      // Just record counts for initial load
      mangas.forEach((m) => {
        prevChaptersCountRef.current[m.id] = m.chapters?.length || 0;
      });
    }
  }, [mangas, currentUser]);

  const handleAutoLogin = async (code: string) => {
    try {
      const res = await fetch(`/api/user/${code}`);
      if (res.ok) {
        const u = await res.json();
        setCurrentUser(u);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Perform secure device matching logins
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginCode.trim() || !loginPin.trim()) return;

    try {
      const res = await fetch("/api/auth/login-with-device", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: loginCode,
          pin: loginPin,
          deviceName: deviceName || "Утас",
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setCurrentUser(data.user);
        localStorage.setItem("misora_user_code", data.user.code);
        setLoginCode("");
        setLoginPin("");
        alert(`Амжилттай нэвтэрлээ. Тавтай морил, ${data.user.name}!`);
      } else {
        alert(data.error || "Нэвтрэхэд алдаа гарлаа.");
      }
    } catch (err) {
      console.error(err);
      alert("Сервэр төлөв хангалтгүй байна.");
    }
  };

  // Auth creation
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: regName,
          pin: regPin,
          method: regMethod,
          identifier: regIdentifier,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        alert(`Бүртгэл дууслаа! Таны хувийн солигдохгүй 8 оронтой код: ${data.user.code}. ПИН: ${data.user.pin}. Энэ кодоо хадгалж аваарай.`);
        setCurrentUser(data.user);
        localStorage.setItem("misora_user_code", data.user.code);
        setRegName("");
        setRegPin("");
        setRegIdentifier("");
        setAuthMethod("code");
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Quick reset password without needing old password
  const handleFastPinReset = async () => {
    if (!currentUser) return;
    const newPin = prompt("Шинээр тохируулах ПИН кодоо оруулна уу (4 оронтой тоо):");
    if (!newPin || newPin.length !== 4) {
      alert("Заавал 4 оронтой тоо оруулна уу.");
      return;
    }

    try {
      const res = await fetch("/api/user/reset-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: currentUser.code, newPin }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setCurrentUser(data.user);
        alert(`ПИН код амжилттай солигдлоо: ${data.user.pin}`);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // User details alterations
  const handleUpdateAvatarName = async () => {
    if (!currentUser) return;
    const newName = prompt("Профайл нэрээ өөрчлөх үү?", currentUser.name);
    if (!newName) return;

    const newAvatar = prompt("Шинэ зурагны линк оруулах эсвэл хоосон орхино уу (Gallery-аас):", currentUser.avatar);

    try {
      const res = await fetch("/api/user/update-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: currentUser.code,
          name: newName,
          avatar: newAvatar || undefined,
        }),
      });
      if (res.ok) {
        const d = await res.json();
        setCurrentUser(d.user);
        alert("Таны профайлыг шинэчиллээ.");
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Switch developer mockup shortcuts
  const handleSwitchRoleShortcut = async (roleCode: string) => {
    try {
      const res = await fetch(`/api/user/${roleCode}`);
      if (res.ok) {
        const u = await res.json();
        setCurrentUser(u);
        localStorage.setItem("misora_user_code", u.code);
        alert(`Дүр сольлоо: ${u.name} (${u.role})`);
        fetchPublicData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Count clicks to trigger Secret Section
  const handleHeaderTap = () => {
    const nextCount = logoTapCount + 1;
    setLogoTapCount(nextCount);
    if (nextCount >= 5) {
      setIsSecretUnlocked(true);
      setActiveTab("secret");
      setLogoTapCount(0);
      alert("🚀 БАЯР ХҮРГЭЕ! 5 удаа дарсанаар НУУЦ КИНО болон анимэ үзэх цонх нээгдлээ!");
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem("misora_user_code");
    setSelectedMangaId(null);
    setActiveTab("home");
  };

  const handleDeleteDevice = async (deviceName: string) => {
    if (!currentUser) return;
    if (!window.confirm(`"${deviceName}" төхөөрөмжийг устгах уу? Устгасны дараа та энэ төхөөрөмжөөс дахин нэвтрэхэд заавал Ерөнхий админы (Super Admin) зөвшۆөрөл шаардлагатай болохыг анхаарна уу.`)) {
      return;
    }
    try {
      const res = await fetch("/api/user/delete-device", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: currentUser.code, deviceName }),
      });
      const data = await res.json();
      if (res.ok) {
        setCurrentUser({ ...currentUser, devices: data.devices, deletedDevices: data.deletedDevices });
        alert("Төхөөрөмжийг амжилттай устгалаа.");
      } else {
        alert(data.error || "Алдаа гарлаа.");
      }
    } catch (e) {
      console.error(e);
      alert("Сервертэй холбогдоход алдаа гарлаа.");
    }
  };

  // Super Admin direct text and wording modifications
  const handleSaveInlineTextModification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!siteConfig) return;

    try {
      const res = await fetch("/api/admin/update-site-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminCode: currentUser?.code,
          name: editTextKey === "name" ? editTextVal : undefined,
          description: editTextKey === "description" ? editTextVal : undefined,
        }),
      });

      if (res.ok) {
        setSiteInlineEditorOpen(false);
        fetchPublicData();
        alert("Сайтын бичвэрийг амжилттай шинэчилж хадгаллаа!");
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Determine site active colors matching MISORA: Dark Cherry Gold
  const resolvedPrimary = localPrimaryColor || siteConfig?.primaryColor || "#581c1c";
  const resolvedAccent = siteConfig?.accentColor || "#d4af37";

  return (
    <div
      className="min-h-screen text-neutral-100 font-sans flex flex-col justify-between selection:bg-amber-500 selection:text-neutral-900"
      style={{ backgroundColor: siteConfig?.secondaryColor || "#0a0a0a" }}
    >
      {/* Real-time floating notify toast for bookmarked / bell-enabled channels */}
      {newChapterNotification && (
        <div className="fixed top-20 right-4 z-[9999] bg-rose-950/95 border-2 border-rose-500 rounded-xl p-4 shadow-2xl max-w-sm animate-bounce flex items-start gap-3 backdrop-blur-md">
          <div className="bg-rose-900/60 p-2 rounded-full text-amber-500 shrink-0">
            <Bell className="w-5 h-5 animate-swing" />
          </div>
          <div className="flex-grow space-y-1">
            <h5 className="text-xs font-black text-rose-300 uppercase tracking-widest">🔔 ШИНЭ БҮЛЭГ ОРЛОО!</h5>
            <div className="text-[12px] font-bold text-white">{newChapterNotification.mangaTitle}</div>
            <div className="text-[11px] text-neutral-300 font-medium">{newChapterNotification.chapterTitle} одоо унших боломжтой.</div>
          </div>
          <button
            onClick={() => setNewChapterNotification(null)}
            className="text-neutral-400 hover:text-white text-xs font-black p-1 hover:bg-neutral-900 rounded cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}
      {/* Top Header Section */}
      <header className="sticky top-0 z-50 bg-black/90 border-b border-neutral-900 backdrop-blur-md px-4 py-3 shadow-md">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          {/* Logo & Counter for secret movies */}
          <div className="flex items-center gap-3">
            <button
              onClick={handleHeaderTap}
              className="text-left select-none relative group cursor-pointer focus:outline-none"
            >
              <h1
                className="text-2xl font-extrabold tracking-wider font-sans flex items-center gap-2 transition active:scale-95"
                style={{ color: resolvedAccent }}
              >
                {siteConfig?.logoUrl ? (
                  <img src={siteConfig.logoUrl} alt="Logo" referrerPolicy="no-referrer" className="w-8 h-8 rounded-full border object-cover shadow-inner" style={{ borderColor: resolvedAccent }} />
                ) : (
                  <Flame className="w-6 h-6 animate-pulse" style={{ color: resolvedAccent }} />
                )}
                {siteConfig?.name || "MISORA"}
              </h1>
              <span className="hidden group-hover:inline text-[9px] text-neutral-500 block font-mono absolute -bottom-3 left-0">
                (Click trigger: {logoTapCount}/5)
              </span>
            </button>

            {/* Admin inline changes triggers */}
            {currentUser?.role === "superadmin" && (
              <button
                onClick={() => setIsSuperAdminEditMode(!isSuperAdminEditMode)}
                className={`ml-4 text-[10px] font-bold uppercase py-1 px-2.5 rounded border transition flex items-center gap-1 cursor-pointer ${
                  isSuperAdminEditMode
                    ? "bg-rose-950 text-rose-400 border-rose-500/30 animate-pulse"
                    : "bg-neutral-900 text-neutral-400 border-neutral-800 hover:border-neutral-700"
                }`}
              >
                <Edit className="w-3 h-3" />
                {isSuperAdminEditMode ? "Засах горим идэвхтэй" : "Засах горим"}
              </button>
            )}
          </div>

          <div className="hidden md:flex items-center gap-6 text-xs font-semibold text-neutral-300">
            <button
              onClick={() => {
                setSelectedMangaId(null);
                setActiveTab("home");
              }}
              className={`hover:text-white transition cursor-pointer ${activeTab === "home" ? "text-white" : ""}`}
            >
              Эхлэл хуудас
            </button>
            <button
              onClick={() => setActiveTab("subscription")}
              className={`hover:text-white transition cursor-pointer ${activeTab === "subscription" ? "text-white" : ""}`}
            >
              Эрх авах
            </button>
            {isSecretUnlocked && (
              <button
                onClick={() => setActiveTab("secret")}
                className="text-rose-400 font-extrabold hover:text-rose-300 flex items-center gap-1 transition cursor-pointer animate-pulse"
              >
                <Tv className="w-3.5 h-3.5" /> Нууц кино сан
              </button>
            )}
            {currentUser && ["superadmin", "admin", "editor"].includes(currentUser.role) && (
              <button
                onClick={() => setActiveTab("editor")}
                className={`hover:text-white transition cursor-pointer ${activeTab === "editor" ? "text-white" : ""}`}
              >
                Манга Оруулах
              </button>
            )}
            {currentUser && ["superadmin", "admin"].includes(currentUser.role) && (
              <button
                onClick={() => setActiveTab("admin")}
                className={`hover:text-white transition text-amber-500 cursor-pointer ${activeTab === "admin" ? "text-amber-400" : ""}`}
              >
                Админ удирдлага
              </button>
            )}
          </div>

          {/* User profile capsule or auth triggers */}
          <div className="flex items-center gap-3">
            {currentUser ? (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveTab("profile")}
                  className="flex items-center gap-2 bg-neutral-900 border border-neutral-800 p-1.5 pr-3 rounded-lg text-left hover:border-neutral-700 transition cursor-pointer"
                >
                  <img src={currentUser.avatar} alt="" className="w-6 h-6 rounded-full object-cover shrink-0 bg-neutral-800" />
                  <span className="text-xs font-bold text-neutral-200 hidden sm:inline-block max-w-28 truncate">{currentUser.name}</span>
                </button>
                <button
                  onClick={handleLogout}
                  title="Системээс гарах"
                  className="p-1.5 bg-neutral-900 border border-neutral-800 text-neutral-400 hover:text-rose-400 rounded-lg shrink-0 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setActiveTab("profile")}
                className="bg-amber-500 hover:bg-amber-600 text-neutral-950 font-bold px-4 py-1.5 rounded-lg text-xs tracking-wide cursor-pointer transition flex items-center gap-1"
              >
                <Unlock className="w-3.5 h-3.5" /> Нэвтрэх
              </button>
            )}

            {/* Hamburger hamburger trigger (баруун дээд булан дахь 3н зураас) */}
            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-2 bg-neutral-950 hover:bg-neutral-900 rounded-lg border border-neutral-850 shrink-0 cursor-pointer"
            >
              {isSidebarOpen ? <X className="w-5 h-5 text-neutral-100" /> : <Menu className="w-5 h-5 text-neutral-100" />}
            </button>
          </div>
        </div>
      </header>

      {/* Hamburger Menu Sidebar Drawer */}
      {isSidebarOpen && (
        <div className="fixed inset-0 z-40 bg-black/80 flex justify-end animate-fade-in" onClick={() => setIsSidebarOpen(false)}>
          <div
            className="w-72 h-full bg-neutral-950 border-l border-neutral-900 p-6 flex flex-col justify-between space-y-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-neutral-900 pb-3">
                <span className="text-sm font-bold tracking-widest text-neutral-400">ЦЭСНҮҮД</span>
                <button onClick={() => setIsSidebarOpen(false)} className="p-1 rounded bg-neutral-900">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-col gap-2.5 text-sm font-semibold">
                <button
                  onClick={() => {
                    setSelectedMangaId(null);
                    setActiveTab("home");
                    setIsSidebarOpen(false);
                  }}
                  className="w-full text-left p-2.5 rounded-lg hover:bg-neutral-900 transition text-neutral-300"
                >
                  🏠 Эхлэл хуудас
                </button>

                <button
                  onClick={() => {
                    setActiveTab("subscription");
                    setIsSidebarOpen(false);
                  }}
                  className="w-full text-left p-2.5 rounded-lg hover:bg-neutral-900 transition text-neutral-300"
                >
                  💳 Унших Эрх Авах
                </button>

                {isSecretUnlocked && (
                  <button
                    onClick={() => {
                      setActiveTab("secret");
                      setIsSidebarOpen(false);
                    }}
                    className="w-full text-left p-2.5 text-rose-400 hover:text-rose-300 rounded-lg hover:bg-neutral-900/60 transition font-bold"
                  >
                    🎬 НУУЦ КИНО САН
                  </button>
                )}

                {currentUser && ["superadmin", "admin", "editor"].includes(currentUser.role) && (
                  <button
                    onClick={() => {
                      setActiveTab("editor");
                      setIsSidebarOpen(false);
                    }}
                    className="w-full text-left p-2.5 rounded-lg hover:bg-neutral-900 transition text-neutral-300"
                  >
                    ✨ Манга & Шинэ Бүлэг Оруулах
                  </button>
                )}

                {currentUser && ["superadmin", "admin"].includes(currentUser.role) && (
                  <button
                    onClick={() => {
                      setActiveTab("admin");
                      setIsSidebarOpen(false);
                    }}
                    className="w-full text-left p-2.5 text-amber-500 rounded-lg hover:bg-neutral-900/60 transition"
                  >
                    ⚙️ Админ Удирдлагын Хэсэг
                  </button>
                )}

                <button
                  onClick={() => {
                    setActiveTab("profile");
                    setIsSidebarOpen(false);
                  }}
                  className="w-full text-left p-2.5 rounded-lg hover:bg-neutral-900 transition text-neutral-300"
                >
                  👤 Хэрэглэгчийн Профайл
                </button>
              </div>
            </div>

            <div className="bg-neutral-900/40 p-4 rounded-xl border border-neutral-900 space-y-3">
              <div className="text-[10px] text-neutral-500 text-center font-mono uppercase tracking-wider">
                Шуурхай Нэвтрэх (Demo)
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                <button
                  onClick={() => {
                    handleSwitchRoleShortcut("88888888");
                    setIsSidebarOpen(false);
                  }}
                  className="py-1 px-1.5 bg-amber-500 hover:bg-amber-600 text-neutral-950 font-extrabold rounded"
                >
                  Super Admin
                </button>
                <button
                  onClick={() => {
                    handleSwitchRoleShortcut("11111111");
                    setIsSidebarOpen(false);
                  }}
                  className="py-1 px-1.5 bg-neutral-950 hover:bg-neutral-900 border border-neutral-800 rounded font-semibold text-neutral-300"
                >
                  Publisher
                </button>
                <button
                  onClick={() => {
                    handleSwitchRoleShortcut("12345678");
                    setIsSidebarOpen(false);
                  }}
                  className="py-1 px-1.5 bg-neutral-950 hover:bg-neutral-900 border border-neutral-800 rounded font-semibold text-neutral-300 col-span-2 text-center"
                >
                  Шилжүүлсэн уншигч багц
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Container Workspace Elements */}
      <main className="max-w-7xl mx-auto px-4 py-8 w-full flex-grow">
        {selectedMangaId ? (
          /* Manga Reader Details Module */
          <MangaReader
            mangaId={selectedMangaId}
            currentUser={currentUser}
            accentColor={resolvedAccent}
            onRefreshMangaList={fetchPublicData}
            onGoBack={() => {
              setSelectedMangaId(null);
              setSelectedReaderChapterId(null);
            }}
            initialChapterId={selectedReaderChapterId}
            onSelectChapter={(chId) => setSelectedReaderChapterId(chId)}
          />
        ) : (
          <>
            {activeTab === "home" && (
              <div className="space-y-12">
                {/* Hero Platform Billboard */}
                {!hiddenSections.includes("hero") && (
                  <div
                    className="relative rounded-2xl p-6 md:p-12 overflow-hidden border border-neutral-850 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-8"
                    style={{
                      backgroundImage: siteConfig?.coverUrl
                        ? `linear-gradient(135deg, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.6) 100%), url(${siteConfig.coverUrl})`
                        : `linear-gradient(135deg, ${resolvedPrimary} 0%, #000000 100%)`,
                      backgroundSize: "cover",
                      backgroundPosition: "center",
                    }}
                  >
                    <div className="max-w-xl space-y-4">
                      {currentUser?.role === "superadmin" && isSuperAdminEditMode && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              setEditTextKey("description");
                              setEditTextVal(siteConfig?.description || "");
                              setSiteInlineEditorOpen(true);
                            }}
                            className="bg-amber-500 text-neutral-950 px-2 py-0.5 rounded text-[10px] font-bold"
                          >
                            Засах (Үг, өгүүлбэр)
                          </button>
                          <button
                            onClick={() => setHiddenSections([...hiddenSections, "hero"])}
                            className="bg-rose-600 text-white px-2 py-0.5 rounded text-[10px] font-bold"
                          >
                            нүүрнээс хасах
                          </button>
                        </div>
                      )}

                      <h2 className="text-3xl md:text-5xl font-black font-sans leading-tight text-white tracking-tight">
                        {siteConfig?.name || "MISORA"}{" "}
                        <span className="text-amber-500 flex items-center gap-1 text-sm md:text-base font-medium tracking-normal mt-2">
                          <Star className="w-4 h-4 fill-current text-amber-500 inline" /> Шинэ Ирээдүйн Вэбтүүн Монголд
                        </span>
                      </h2>
                      <p className="text-neutral-300 text-sm md:text-base leading-relaxed">
                        {siteConfig?.description || "Ухаалаг диалог цэвэрлэгч, монгол фонт татагч, хос апп холбогчтой платформ."}
                      </p>
                    </div>

                    <div className="relative shrink-0 w-full md:w-80 aspect-video rounded-xl bg-neutral-950/60 border border-neutral-900 p-4 flex flex-col justify-between">
                      <div className="flex items-center justify-between text-[11px] text-neutral-400">
                        <span className="flex items-center gap-1">
                          <Shield className="w-3.5 h-3.5 text-lime-500" /> screenshot-proof
                        </span>
                        <span className="text-[10px] bg-amber-500 text-neutral-950 px-1.5 py-0.5 rounded font-mono font-bold animate-pulse">
                          8-digit SECURE
                        </span>
                      </div>
                      <div className="space-y-2">
                        <div className="text-xs text-neutral-500">Миний Хувийн Код:</div>
                        <div className="font-mono text-2xl font-black text-amber-500 tracking-widest select-all">
                          {currentUser?.code || "нэвтрээгүй"}
                        </div>
                      </div>
                      <div className="text-[10px] text-neutral-500 leading-tight">
                        * Төхөөрөмжийн тоо: {currentUser?.devices.length || 0} / {currentUser ? (currentUser.devicesLimit + currentUser.additionalDevicesApproved) : 5}
                      </div>
                    </div>
                  </div>
                )}

                {/* Main Manga Gallery Section */}
                <div className="space-y-6">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-xl font-bold font-sans text-neutral-100 flex items-center gap-2">
                        <Compass className="w-5 h-5 text-amber-500" /> МОНГОЛ ВЭБТҮҮН, МАНГА
                      </h3>
                      <p className="text-xs text-neutral-500">Системд орсон шинэ, хамгийн их уншигдаж байгаа мангануудыг эхэлж уншаарай</p>
                    </div>

                    {currentUser && ["superadmin", "admin", "editor"].includes(currentUser.role) && (
                      <button
                        onClick={() => setActiveTab("editor")}
                        className="bg-neutral-900 border border-neutral-800 hover:border-amber-500 hover:text-white px-3 py-1.5 rounded-lg text-xs font-bold font-sans transition flex items-center gap-1 cursor-pointer shrink-0 self-start md:self-auto"
                      >
                        <Plus className="w-4 h-4" /> Шинэ бүлэг нэмэх
                      </button>
                    )}
                  </div>

                  {/* Genre English Filter Tabs */}
                  <div className="space-y-2">
                    <div className="text-[10px] font-black text-neutral-500 uppercase tracking-wider font-mono">Шүүлтүүр (Genres):</div>
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none">
                      {["All", "Action", "Romance", "Fantasy", "Adventure", "Drama", "Comedy", "Sci-Fi", "Historical"].map((g) => (
                        <button
                          key={g}
                          onClick={() => setSelectedGenre(g)}
                          className={`py-1 px-3 rounded-full text-[11px] font-bold whitespace-nowrap cursor-pointer transition-all duration-200 border ${
                            selectedGenre === g
                              ? "bg-amber-500 text-neutral-950 border-amber-400 font-extrabold shadow-md shadow-amber-500/20"
                              : "bg-neutral-950 text-neutral-400 border-neutral-850 hover:border-neutral-700 hover:text-neutral-200"
                          }`}
                        >
                          {g}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {mangas.filter(m => selectedGenre === "All" || (m.genres && m.genres.includes(selectedGenre))).map((m) => (
                      <div
                        key={m.id}
                        className="bg-neutral-900 rounded-xl overflow-hidden border border-neutral-800 hover:border-neutral-700 transition flex flex-col justify-between shadow-lg"
                      >
                        <div className="relative group">
                          {currentUser && (
                            <button
                              onClick={async (e) => {
                                e.stopPropagation();
                                try {
                                  const res = await fetch("/api/user/notification", {
                                    method: "POST",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ code: currentUser.code, mangaId: m.id }),
                                  });
                                  if (res.ok) {
                                    const data = await res.json();
                                    setCurrentUser({ ...currentUser, notificationBell: data.notificationBell });
                                  }
                                } catch (err) {
                                  console.error(err);
                                }
                              }}
                              className={`absolute top-2 left-2 z-20 p-2 rounded-full backdrop-blur-sm shadow border transition-all duration-300 ${
                                currentUser.notificationBell?.includes(m.id)
                                  ? "bg-rose-600 border-rose-500 text-white animate-pulse"
                                  : "bg-black/60 border-neutral-750 hover:border-rose-500 text-neutral-300 hover:text-white"
                              }`}
                              title="Мэдэгдэл авах / Цуцлах"
                            >
                              <Bell className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {currentUser?.role === "superadmin" && isSuperAdminEditMode && (
                            <button
                              onClick={async () => {
                                if (confirm("Энэ manga болон бүх ангиудыг сайтаас бүрмөсөн хасах уу?")) {
                                  await fetch("/api/manga/delete", {
                                    method: "POST",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ userCode: currentUser?.code, mangaId: m.id }),
                                  });
                                  fetchPublicData();
                                }
                              }}
                              className="absolute top-2 right-2 z-10 bg-rose-600 text-white font-bold p-1 rounded hover:bg-rose-700 text-[10px]"
                            >
                              Устгах
                            </button>
                          )}

                          <img
                            src={m.coverUrl}
                            alt={m.title}
                            className="w-full h-52 object-cover bg-neutral-950 border-b border-neutral-850"
                          />
                        </div>

                        <div className="p-4 space-y-3 flex-grow flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between text-[11px] text-neutral-500">
                              <span>Зохиолч: {m.author}</span>
                              <span className="flex items-center gap-1 font-mono font-bold text-amber-500">
                                <BookOpen className="w-3 h-3" /> {m.chaptersCount || 0} бүлэг
                              </span>
                            </div>
                            <h4 className="text-base font-bold text-neutral-200 mt-1 hover:text-amber-500 cursor-pointer" onClick={() => setSelectedMangaId(m.id)}>
                              {m.title}
                            </h4>
                            <p className="text-xs text-neutral-400 mt-1.5 leading-relaxed line-clamp-2">
                              {m.description}
                            </p>
                          </div>

                          <div className="pt-3 border-t border-neutral-950 flex items-center justify-between gap-2">
                            <button
                              onClick={() => setSelectedMangaId(m.id)}
                              className="py-1.5 px-4 bg-amber-500 hover:bg-amber-600 text-neutral-950 font-bold text-xs rounded transition flex items-center gap-1 cursor-pointer w-full justify-center"
                            >
                              Уншиж эхлэх
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === "subscription" && siteConfig && (
              <SubscriptionWindow
                currentUser={currentUser}
                siteConfig={siteConfig}
                onRefreshUser={fetchPublicData}
                primaryColor={resolvedPrimary}
                accentColor={resolvedAccent}
              />
            )}

            {activeTab === "editor" && (
              <MangaCreator
                currentUser={currentUser}
                mangas={mangas}
                accentColor={resolvedAccent}
                onRefreshManga={fetchPublicData}
              />
            )}

            {activeTab === "admin" && siteConfig && (
              <AdminPanel
                currentUser={currentUser}
                siteConfig={siteConfig}
                accentColor={resolvedAccent}
                onRefreshData={fetchPublicData}
              />
            )}

            {activeTab === "secret" && (
              <SecretSection currentUser={currentUser} accentColor={resolvedAccent} />
            )}

            {activeTab === "profile" && (
              <div className="max-w-4xl mx-auto bg-neutral-900 border border-neutral-800 rounded-xl p-6 shadow-xl space-y-8">
                {currentUser ? (
                  /* Profile details displaying page */
                  <div className="space-y-6">
                    <div className="flex flex-col sm:flex-row items-center gap-6 pb-6 border-b border-neutral-800">
                      <div className="relative group cursor-pointer" onClick={handleUpdateAvatarName}>
                        <img src={currentUser.avatar} alt={currentUser.name} className="w-24 h-24 rounded-full object-cover border-2 border-amber-500" />
                        <div className="absolute inset-0 bg-black/60 rounded-full opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-[10px] font-bold transition">
                          Зураг солих
                        </div>
                      </div>

                      <div className="text-center sm:text-left space-y-2">
                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                          <h3 className="text-2xl font-bold font-sans text-neutral-100">{currentUser.name}</h3>
                          <span className="text-[10px] bg-amber-500 text-neutral-950 font-mono font-bold px-2 py-0.5 rounded uppercase">
                            {currentUser.role}
                          </span>
                        </div>

                        <div className="space-y-1 text-xs text-neutral-400 font-mono">
                          <div>Үл өөрчлөгдөх код: <span className="text-amber-500 font-bold select-all">{currentUser.code}</span></div>
                          <div className="text-[11px] text-neutral-500 italic">* Энэхүү 8 оронтой кодоор админ эрх өгдөг.</div>
                        </div>
                      </div>
                    </div>

                    {/* Subscription Privileges Display */}
                    <div className="bg-neutral-950 p-4 rounded-xl border border-neutral-850 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-neutral-400 uppercase tracking-wider">Унших эрх төлөвт байдал:</span>
                        {(currentUser.subscribedUntil === "infinite" || (currentUser.subscribedUntil && new Date(currentUser.subscribedUntil) > new Date())) && !currentUser.isRevokedDueToDevices ? (
                          <span className="text-[11px] font-extrabold bg-emerald-950 text-emerald-400 border border-emerald-800 px-2.5 py-1 rounded-full flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" /> ИДЭВХТЭЙ ЭРХТЭЙ
                          </span>
                        ) : (
                          <span className="text-[11px] font-extrabold bg-rose-950 text-rose-400 border border-rose-800 px-2.5 py-1 rounded-full">
                            🚫 ЭРХ БАЙХГҮЙ / ДУУССАН
                          </span>
                        )}
                      </div>
                      
                      <div className="text-xs space-y-1.5 font-mono text-neutral-300 pt-1">
                        <div className="flex justify-between">
                          <span className="text-neutral-500">Эрхийн төрөл:</span>
                          <span className="font-bold text-neutral-200">
                            {currentUser.role === "superadmin" || currentUser.role === "admin" || currentUser.role === "editor" 
                              ? `Ажилтан (${currentUser.role})` 
                              : currentUser.subscribedUntil === "infinite" 
                              ? "Хязгааргүй Уншигч" 
                              : "Энгийн Уншигч"}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-neutral-500">Дуусах хугацаа:</span>
                          <span className="font-bold text-amber-500">
                            {currentUser.subscribedUntil === "infinite" 
                              ? "Хязгааргүй (∞)" 
                              : currentUser.subscribedUntil 
                              ? new Date(currentUser.subscribedUntil).toLocaleString() 
                              : "Хугацаа дууссан байна"}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-neutral-500">Төхөөрөмжийн хязгаар:</span>
                          <span className="font-bold text-neutral-200">
                            {currentUser.devices?.length || 0} / {currentUser.reinstatedDevicesLimit || 5}
                          </span>
                        </div>
                        {currentUser.isRevokedDueToDevices && (
                          <div className="text-[11px] text-rose-400 font-bold bg-rose-950/40 border border-rose-900 p-2.5 rounded mt-2 text-center leading-relaxed">
                            ⚠️ Төхөөрөмжийн хязгаар (5-аас дээш) хэтэрсэн тул унших эрх тань түнсгэгдэж автоматаар хасагдсан байна! Админд хандаж эрхээ нээж сэргээлгэнэ үү.
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Bookmarked / Read History / Subscribed channels grid panel columns */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 border-t border-neutral-800">
                      
                      {/* Column 1: Favorites */}
                      <div className="bg-neutral-950 p-4 rounded-xl border border-neutral-850 space-y-3">
                        <h4 className="text-xs font-black uppercase tracking-wider text-amber-500 flex items-center gap-1.5 pb-2 border-b border-neutral-900">
                          <Star className="w-4 h-4 fill-current text-amber-500" /> Миний Дуртай ({currentUser.bookmarks?.length || 0})
                        </h4>
                        {currentUser.bookmarks && currentUser.bookmarks.length > 0 ? (
                          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                            {currentUser.bookmarks.map((mId) => {
                              const mObj = mangas.find((m) => m.id === mId);
                              if (!mObj) return null;
                              return (
                                <div
                                  key={mId}
                                  onClick={() => { setSelectedMangaId(mId); setSelectedReaderChapterId(null); setActiveTab("home"); }}
                                  className="flex items-center gap-2 p-1.5 rounded bg-neutral-900 hover:bg-neutral-850 cursor-pointer transition border border-neutral-800 hover:border-neutral-700"
                                >
                                  <img src={mObj.coverUrl} alt="" className="w-8 h-11 object-cover rounded" />
                                  <div className="min-w-0">
                                    <div className="text-[11px] font-bold text-neutral-200 truncate">{mObj.title}</div>
                                    <div className="text-[9px] text-neutral-500 truncate">{mObj.author}</div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="text-[10px] text-neutral-500 italic text-center py-6">Хадгалсан манга байхгүй байна.</div>
                        )}
                      </div>

                      {/* Column 2: Last Read Chapters */}
                      <div className="bg-neutral-950 p-4 rounded-xl border border-neutral-850 space-y-3">
                        <h4 className="text-xs font-black uppercase tracking-wider text-emerald-500 flex items-center gap-1.5 pb-2 border-b border-neutral-900">
                          <BookOpen className="w-4 h-4 text-emerald-500" /> Сүүлд уншсан
                        </h4>
                        {currentUser.lastReadChapters && currentUser.lastReadChapters.length > 0 ? (
                          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                            {currentUser.lastReadChapters.map((item, index) => (
                              <div
                                key={index}
                                onClick={() => {
                                  setSelectedMangaId(item.mangaId);
                                  setSelectedReaderChapterId(item.chapterId);
                                  setActiveTab("home");
                                }}
                                className="p-2 rounded bg-neutral-900 hover:bg-neutral-850 cursor-pointer transition border border-neutral-800 hover:border-neutral-700 space-y-1"
                              >
                                <div className="text-[11px] font-bold text-neutral-200 truncate">{item.mangaTitle}</div>
                                <div className="flex items-center justify-between text-[9px] text-amber-500">
                                  <span className="font-semibold">{item.chapterTitle}</span>
                                  <span className="text-neutral-500 font-mono text-[8px]">{new Date(item.readAt).toLocaleDateString()}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-[10px] text-neutral-500 italic text-center py-6">Уншсан түүх байхгүй байна.</div>
                        )}
                      </div>

                      {/* Column 3: Notification Subscribed List */}
                      <div className="bg-neutral-950 p-4 rounded-xl border border-neutral-850 space-y-3">
                        <h4 className="text-xs font-black uppercase tracking-wider text-rose-500 flex items-center gap-1.5 pb-2 border-b border-neutral-900">
                          <Bell className="w-4 h-4 text-rose-500" /> Мэдэгдэл авах ({currentUser.notificationBell?.length || 0})
                        </h4>
                        {currentUser.notificationBell && currentUser.notificationBell.length > 0 ? (
                          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                            {currentUser.notificationBell.map((mId) => {
                              const mObj = mangas.find((m) => m.id === mId);
                              if (!mObj) return null;
                              return (
                                <div
                                  key={mId}
                                  onClick={() => { setSelectedMangaId(mId); setSelectedReaderChapterId(null); setActiveTab("home"); }}
                                  className="flex items-center gap-2 p-1.5 rounded bg-neutral-900 hover:bg-neutral-850 cursor-pointer transition border border-neutral-800 hover:border-neutral-700"
                                >
                                  <img src={mObj.coverUrl} alt="" className="w-8 h-11 object-cover rounded" />
                                  <div className="min-w-0">
                                    <div className="text-[11px] font-bold text-neutral-200 truncate">{mObj.title}</div>
                                    <div className="text-[9px] text-rose-400 font-bold flex items-center gap-1">
                                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping shrink-0" /> Захиалсан
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="text-[10px] text-neutral-500 italic text-center py-6">Хонх захиалаагүй байна.</div>
                        )}
                      </div>

                    </div>

                    {/* Devices list control layout */}
                    <div className="space-y-4 pt-4 border-t border-neutral-800">
                      <h4 className="text-sm font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
                        <Smartphone className="w-4 h-4 text-neutral-500" /> Бүртгэлтэй Төхөөрөмжүүд ({currentUser.devices?.length || 0})
                      </h4>
                      <div className="divide-y divide-neutral-950 bg-neutral-950 rounded-lg border border-neutral-800">
                        {currentUser.devices?.map((dev, i) => (
                          <div key={i} className="p-3 text-xs flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <Smartphone className="w-4 h-4 text-neutral-500 shrink-0" />
                              <span className="font-semibold text-neutral-200">{dev}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-[9px] bg-neutral-900 border border-neutral-800 text-neutral-500 px-1.5 py-0.5 rounded">Бүртгэлтэй</span>
                              <button
                                onClick={() => handleDeleteDevice(dev)}
                                className="text-neutral-500 hover:text-rose-500 p-1.5 rounded hover:bg-neutral-900 transition-colors cursor-pointer flex items-center justify-center"
                                title="Устгах"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Profile preferences styling selection */}
                    <div className="space-y-4 pt-4 border-t border-neutral-800 text-xs">
                      <h4 className="font-bold text-neutral-300 uppercase tracking-wider">Миний Хувийн Загварын Өнгө:</h4>
                      <p className="text-neutral-500 text-[11px]">Өнгө өөрчилсөнөөр зөвхөн танай профайл орчинд шинэ загварууд харагдах болно.</p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        {[
                          { name: "Default (Гүн Бор Улаан)", hex: "#581c1c" },
                          { name: "Cosmic Indigo", hex: "#1e1b4b" },
                          { name: "Forest Emerald", hex: "#064e3b" },
                          { name: "Sapphire Royal", hex: "#172554" },
                          { name: "Slate Charcoal", hex: "#1e293b" },
                          { name: "Velvet Purple", hex: "#3b0764" },
                        ].map((th) => (
                          <button
                            key={th.hex}
                            onClick={() => {
                              setLocalPrimaryColor(th.hex);
                              alert(`Хувийн өнгөө сольж "${th.name}" болголоо.`);
                            }}
                            className="bg-neutral-950 border border-neutral-800 hover:border-neutral-500 py-1.5 px-3 rounded flex items-center gap-1.5 cursor-pointer text-neutral-300 font-medium"
                          >
                            <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: th.hex }} />
                            {th.name}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Password quick resets */}
                    <div className="flex flex-wrap items-center gap-2.5 pt-4 border-t border-neutral-800 text-xs">
                      <button
                        onClick={handleUpdateAvatarName}
                        className="px-4 py-2 bg-neutral-950 border border-neutral-800 hover:border-neutral-700 text-neutral-200 font-semibold rounded cursor-pointer"
                      >
                        Нэр, Зураг засах
                      </button>
                      <button
                        onClick={handleFastPinReset}
                        className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-neutral-950 font-bold rounded cursor-pointer"
                      >
                        Дээд Пин Нууц Код солих
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Authentication Login & Signup panel blocks */
                  <div className="space-y-6">
                    <div className="text-center">
                      <h3 className="text-2xl font-bold text-neutral-100">MISORA Платформд Нэвтрэх</h3>
                      <p className="text-xs text-neutral-500 mt-1">Олон ухаалаг вэбтүүн, мангануудыг унших, боловсруулах хаалга</p>
                    </div>

                    <div className="flex items-center justify-center gap-2 bg-neutral-950 p-1.5 rounded-lg border border-neutral-850">
                      <button
                        onClick={() => setAuthMethod("code")}
                        className={`w-1/2 py-2 text-center rounded text-xs font-bold transition cursor-pointer ${
                          authMethod === "code" ? "bg-amber-500 text-neutral-950" : "text-neutral-400 hover:text-white"
                        }`}
                      >
                        Кодоор Нэвтрэх
                      </button>
                      <button
                        onClick={() => setAuthMethod("register")}
                        className={`w-1/2 py-2 text-center rounded text-xs font-bold transition cursor-pointer ${
                          authMethod === "register" ? "bg-amber-500 text-neutral-950" : "text-neutral-400 hover:text-white"
                        }`}
                      >
                        Шинээр Бүртгүүлэх
                      </button>
                    </div>

                    {authMethod === "code" ? (
                      <form onSubmit={handleLoginSubmit} className="space-y-4">
                        <div className="bg-neutral-950 p-4 rounded-lg border border-neutral-800 text-xs text-neutral-400 space-y-1.5 leading-relaxed">
                          <span className="font-bold text-amber-500">ШУУРХАЙ ШАЛГАЛТ (Review Demo Account Shortcuts):</span>
                          <div>- Ерөнхий Админ (Super Admin) код: <b className="text-neutral-200">88888888</b> (PIN: 8888)</div>
                          <div>- Нийтлэгч (Editor) код: <b className="text-neutral-200">11111111</b> (PIN: 1111)</div>
                          <div>- Хэрэглэгч (User) код: <b className="text-neutral-200">12345678</b> (PIN: 1234)</div>
                        </div>

                        <div>
                          <label className="block text-xs text-neutral-400 mb-1">Таны унших өвөрмөц 8 оронтой код:</label>
                          <input
                            type="text"
                            required
                            maxLength={8}
                            placeholder="Жишээ: 12345678"
                            value={loginCode}
                            onChange={(e) => setLoginCode(e.target.value.replace(/\D/g, ""))}
                            className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-200 focus:outline-none focus:border-amber-500 tracking-widest font-mono font-bold"
                          />
                        </div>

                        <div>
                          <label className="block text-xs text-neutral-400 mb-1">Нууц ПИН код (4 оронтой тоо):</label>
                          <input
                            type="password"
                            required
                            maxLength={4}
                            placeholder="Жишээ: ****"
                            value={loginPin}
                            onChange={(e) => setLoginPin(e.target.value.replace(/\D/g, ""))}
                            className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-200 focus:outline-none focus:border-amber-505"
                          />
                        </div>

                        <div>
                          <label className="block text-xs text-neutral-400 mb-1">Төхөөрөмжийн Тэмдэглэгээ (Тоологдоно):</label>
                          <input
                            type="text"
                            placeholder="Жишээ: iMac 27 инч, Миний iPhone"
                            value={deviceName}
                            onChange={(e) => setDeviceName(e.target.value)}
                            className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-200 focus:outline-none focus:border-amber-500 text-xs"
                          />
                        </div>

                        <button
                          type="submit"
                          className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-neutral-950 font-bold rounded-lg text-xs cursor-pointer transition-all uppercase tracking-wider"
                        >
                          Хаалгыг Нээх
                        </button>
                      </form>
                    ) : (
                      <form onSubmit={handleRegisterSubmit} className="space-y-4">
                        <div className="grid grid-cols-2 gap-3 text-xs">
                          <div>
                            <label className="block text-neutral-400 mb-1">Сонгох Суваг:</label>
                            <select
                              value={regMethod}
                              onChange={(e) => setRegMethod(e.target.value as any)}
                              className="w-full bg-neutral-950 border border-neutral-800 rounded px-2.5 py-1.5 text-neutral-200"
                            >
                              <option value="Google">Google бүртгэл</option>
                              <option value="Facebook">Facebook хаяг</option>
                              <option value="Gmail">Gmail Имэйл</option>
                              <option value="Phone">Утасны дугаар</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-neutral-400 mb-1">Утас / Имэйл хаяг:</label>
                            <input
                              type="text"
                              required
                              placeholder="Имэйл эсвэл утасны дугаар"
                              value={regIdentifier}
                              onChange={(e) => setRegIdentifier(e.target.value)}
                              className="w-full bg-neutral-950 border border-neutral-800 rounded px-2.5 py-1.5 text-neutral-200 text-xs"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs text-neutral-400 mb-1">Таны бүтэн нэр:</label>
                          <input
                            type="text"
                            required
                            placeholder="Жишээ: Т.Батдорж"
                            value={regName}
                            onChange={(e) => setRegName(e.target.value)}
                            className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-200 focus:outline-none focus:border-amber-500"
                          />
                        </div>

                        <div>
                          <label className="block text-xs text-neutral-400 mb-1">Шинэ ПИН код (4 оронтой тоо):</label>
                          <input
                            type="password"
                            required
                            maxLength={4}
                            placeholder="Жишээ: 1234"
                            value={regPin}
                            onChange={(e) => setRegPin(e.target.value.replace(/\D/g, ""))}
                            className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-200 focus:outline-none"
                          />
                        </div>

                        <button
                          type="submit"
                          className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-neutral-950 font-bold rounded-lg text-xs cursor-pointer transition uppercase"
                        >
                          Хаяг Нээж 8-оронтой код авах
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>

      {/* Super Admin Inline word modifier overlay */}
      {siteInlineEditorOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveInlineTextModification}
            className="bg-neutral-950 border border-neutral-800 p-6 rounded-xl max-w-sm w-full space-y-4"
          >
            <h3 className="text-sm font-bold text-neutral-100 uppercase tracking-wider">Гарчиг, Бичвэрийг өөрчлөх</h3>
            <div>
              <label className="block text-[10px] text-neutral-500 mb-1">Шинэ текст өгүүлбэр:</label>
              <textarea
                rows={3}
                required
                className="w-full bg-neutral-900 border border-neutral-800 rounded p-2 text-xs text-neutral-200 focus:outline-none focus:border-amber-500"
                value={editTextVal}
                onChange={(e) => setEditTextVal(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs pt-2">
              <button
                type="button"
                onClick={() => setSiteInlineEditorOpen(false)}
                className="py-1.5 bg-neutral-900 text-neutral-400 rounded hover:bg-neutral-850"
              >
                Буцах
              </button>
              <button type="submit" className="py-1.5 bg-amber-500 hover:bg-amber-600 text-neutral-950 font-bold rounded">
                Шинэчлэх
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Universal Footer */}
      <footer className="bg-black/90 border-t border-neutral-900 py-6 px-4 text-center text-neutral-500 text-xs">
        <div className="max-w-7xl mx-auto space-y-2">
          <div>© 2026 {siteConfig?.name || "MISORA"} Webtoon Co., Ltd. Бүх эрх хамгаалагдсан.</div>
          <div className="text-[10px] text-neutral-600">
            Зөвхөн админ болон эрхтэй хэрэглэгчид хууль ёсоор орж ашиглах баталгаатай хамгаалалтын системтэй.
          </div>
        </div>
      </footer>
    </div>
  );
}
