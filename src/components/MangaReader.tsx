import React, { useState, useEffect } from "react";
import { BookOpen, Calendar, ChevronLeft, ChevronRight, ShieldAlert, Bookmark, Bell, Eye, Compass, Star } from "lucide-react";
import { User, Manga, Chapter } from "../types";

interface Props {
  mangaId: string;
  currentUser: User | null;
  accentColor: string;
  onRefreshMangaList: () => void;
  onGoBack: () => void;
  initialChapterId?: string | null;
  onSelectChapter?: (chId: string | null) => void;
}

export default function MangaReader({
  mangaId,
  currentUser,
  accentColor,
  onRefreshMangaList,
  onGoBack,
  initialChapterId = null,
  onSelectChapter,
}: Props) {
  const [manga, setManga] = useState<Manga | null>(null);
  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(initialChapterId);
  const [authorized, setAuthorized] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(true);
  const [requireSubscription, setRequireSubscription] = useState<boolean>(true);
  const [userHasSub, setUserHasSub] = useState<boolean>(false);

  useEffect(() => {
    setSelectedChapterId(initialChapterId);
  }, [initialChapterId]);

  const handleSetSelectedChapterId = (chId: string | null) => {
    setSelectedChapterId(chId);
    if (onSelectChapter) {
      onSelectChapter(chId);
    }
  };

  const fetchManga = async () => {
    setLoading(true);
    try {
      const ucode = currentUser?.code || "";
      const res = await fetch(`/api/manga/${mangaId}?userCode=${ucode}`);
      const data = await res.json();
      if (res.ok) {
        setManga(data.manga);
        setAuthorized(data.authorized);
        setRequireSubscription(data.requireSubscription ?? true);
        setUserHasSub(data.userHasSub ?? false);
      } else {
        alert(data.error || "Алдаа гарлаа.");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchManga();
  }, [mangaId, currentUser]);

  const handleBookmarkToggle = async () => {
    if (!currentUser) {
      alert("Эхлээд нэвтэрнэ үү.");
      return;
    }
    try {
      const res = await fetch("/api/user/bookmark", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: currentUser.code, mangaId }),
      });
      if (res.ok) {
        onRefreshMangaList();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleBellToggle = async () => {
    if (!currentUser) {
      alert("Эхлээд нэвтэрнэ үү.");
      return;
    }
    try {
      const res = await fetch("/api/user/notification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: currentUser.code, mangaId }),
      });
      if (res.ok) {
        onRefreshMangaList();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Trapping screenshot / context menu events for non-admins
  useEffect(() => {
    const isStaff = currentUser && ["superadmin", "admin"].includes(currentUser.role);
    if (!isStaff) {
      const handleContextMenu = (e: MouseEvent) => {
        e.preventDefault();
      };
      const handleKeyDown = (e: KeyboardEvent) => {
        // Prevent PrintScreen, F11, Ctrl+S, Ctrl+P, Windows key combinations
        if (
          e.key === "PrintScreen" ||
          (e.ctrlKey && (e.key === "s" || e.key === "p" || e.key === "u" || e.key === "i" || e.key === "j"))
        ) {
          e.preventDefault();
          alert("MISORA ХАМГААЛАЛТ: Screenshot / хуулбар хийхийг хориглоно!");
        }
      };

      window.addEventListener("contextmenu", handleContextMenu);
      window.addEventListener("keydown", handleKeyDown);

      return () => {
        window.removeEventListener("contextmenu", handleContextMenu);
        window.removeEventListener("keydown", handleKeyDown);
      };
    }
  }, [currentUser]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3 text-neutral-400">
        <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
        <span>Уншиж байна...</span>
      </div>
    );
  }

  if (!manga) {
    return (
      <div className="text-center py-20 text-neutral-400 space-y-4">
        <Compass className="w-12 h-12 mx-auto text-neutral-600 animate-bounce" />
        <div>Манга олдсонгүй эсвэл устгагдсан байна.</div>
        <button onClick={onGoBack} className="px-4 py-2 bg-neutral-800 rounded hover:bg-neutral-700 text-white cursor-pointer transition">
          Буцах
        </button>
      </div>
    );
  }

  const activeChapter = manga.chapters?.find((c) => c.id === selectedChapterId);
  const isBookmarked = currentUser?.bookmarks.includes(manga.id);
  const isNotified = currentUser?.notificationBell.includes(manga.id);
  const isStaff = currentUser && ["superadmin", "admin"].includes(currentUser.role);

  const activeChapterIdx = manga.chapters && selectedChapterId
    ? manga.chapters.findIndex((c) => c.id === selectedChapterId)
    : -1;
  const freeChaptersLimit = manga.freeChaptersLimit ?? 3;
  const isActiveChapterFree = activeChapterIdx !== -1 && activeChapterIdx < freeChaptersLimit;
  const isReallyAuthorized = !requireSubscription || userHasSub || isActiveChapterFree;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Upper Navigation Action Bar */}
      <div className="flex items-center justify-between bg-neutral-900/60 p-3 rounded-lg border border-neutral-800">
        <button
          onClick={() => {
            if (selectedChapterId) {
              handleSetSelectedChapterId(null);
            } else {
              onGoBack();
            }
          }}
          className="flex items-center gap-1.5 text-xs text-neutral-300 hover:text-white transition cursor-pointer font-semibold py-1 px-3 bg-neutral-800 rounded"
        >
          <ChevronLeft className="w-4 h-4" /> Буцах
        </button>

        <div className="flex items-center gap-2">
          {currentUser && (
            <>
              {/* Bookmark Button */}
              <button
                onClick={handleBookmarkToggle}
                className={`flex items-center gap-1.5 text-xs py-1.5 px-3 rounded cursor-pointer font-semibold transition-all ${
                  isBookmarked
                    ? "bg-amber-500 text-neutral-950 font-bold"
                    : "bg-neutral-800 hover:bg-neutral-700 text-neutral-300"
                }`}
              >
                <Bookmark className="w-3.5 h-3.5 fill-current" />
                {isBookmarked ? "Хадгалсан" : "Хадгалах"}
              </button>

              {/* Notification Toggle Bell */}
              <button
                onClick={handleBellToggle}
                className={`flex items-center gap-1.5 text-xs py-1.5 px-3 rounded cursor-pointer font-semibold transition-all ${
                  isNotified
                    ? "bg-rose-900 text-neutral-100 font-bold border border-rose-600 animate-pulse"
                    : "bg-neutral-800 hover:bg-neutral-700 text-neutral-300"
                }`}
              >
                <Bell className="w-3.5 h-3.5" />
                {isNotified ? "Мэдэгдэл идэвхтэй" : "Мэдэгдэл авах"}
              </button>
            </>
          )}
        </div>
      </div>

      {!selectedChapterId ? (
        /* Manga Cover & Chapters Guide View */
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-neutral-900 rounded-xl p-6 border border-neutral-800 shadow-xl">
          <div className="md:col-span-1 space-y-4">
            <img
              src={manga.coverUrl}
              alt={manga.title}
              className="w-full aspect-[2/3] object-cover rounded-lg border border-neutral-800 shadow-md"
            />
          </div>

          <div className="md:col-span-2 space-y-4 flex flex-col justify-between">
            <div>
              <h2 className="text-2xl font-bold font-sans text-neutral-100 mb-1">{manga.title}</h2>
              <div className="text-xs text-neutral-400 mb-4 font-mono font-semibold" style={{ color: accentColor }}>
                Зохиолч: {manga.author}
              </div>
              <p className="text-neutral-300 text-sm leading-relaxed mb-6 bg-neutral-950 p-4 rounded-lg border border-neutral-900">
                {manga.description}
              </p>
            </div>

            <div>
              <h3 className="text-sm uppercase font-extrabold text-neutral-400 tracking-wider mb-3">Бүлгүүд</h3>
              {manga.chapters && manga.chapters.length > 0 ? (
                <div className="divide-y divide-neutral-900 bg-neutral-950 border border-neutral-800 rounded-lg max-h-60 overflow-y-auto">
                  {manga.chapters.map((ch, idx) => {
                    const isFreeCh = idx < freeChaptersLimit;
                    return (
                      <button
                        key={ch.id}
                        onClick={() => handleSetSelectedChapterId(ch.id)}
                        className="w-full p-3 hover:bg-neutral-900 text-left text-xs text-neutral-300 hover:text-white transition flex items-center justify-between cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <BookOpen className="w-4 h-4 text-amber-500" />
                          <span className="font-semibold">{ch.title}</span>
                          {!requireSubscription || isFreeCh ? (
                            <span className="text-[8px] bg-emerald-950/80 text-emerald-400 px-1 py-0.5 rounded font-extrabold uppercase tracking-wide border border-emerald-950">ҮНЭГҮЙ</span>
                          ) : (
                            <span className="text-[8px] bg-amber-950/80 text-amber-400 px-1 py-0.5 rounded font-extrabold uppercase tracking-wide border border-amber-950">ПРИМИУМ</span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-[10px] text-neutral-500 font-mono">
                          <Calendar className="w-3 h-3" />
                          {ch.uploadDate}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="text-xs text-neutral-500 italic py-4">Бүлэг оруулаагүй байна.</div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Webtoon Vertical Scroll Reader */
        <div className="space-y-6">
          <div className="text-center bg-neutral-900/40 py-4 px-6 border border-neutral-800 rounded-xl">
            <h1 className="text-xl font-bold font-sans text-neutral-100">{manga.title}</h1>
            <p className="text-xs text-amber-500 font-mono mt-1 font-semibold">{activeChapter?.title}</p>
          </div>

          {!isReallyAuthorized ? (
            /* Restricted Content Block */
            <div className="bg-neutral-950 border border-neutral-800 p-8 rounded-xl text-center space-y-4 max-w-md mx-auto my-12 shadow-2xl">
              <ShieldAlert className="w-14 h-14 text-rose-500 mx-auto animate-pulse" />
              <h3 className="text-lg font-bold text-neutral-100">Унших эрх хязгаарлагдсан (Premium)</h3>
              <p className="text-sm text-neutral-400">
                Энэ бүлэг нь {freeChaptersLimit}-р бүлгээс хойших Premium бүлэг тул зөвхөн идэвхтэй унших эрхтэй захиалагчид унших боломжтой байна.
              </p>
              <div className="bg-neutral-900 p-4 rounded text-xs text-neutral-500 italic max-w-sm mx-auto">
                * Хэрэв та төлбөрөө хийсэн бол админ удахгүй баталгаажуулна. Сэрээгээд шалгана уу.
              </div>
            </div>
          ) : (
            /* Actual Pages Rendering + Non-Staff Anti-Screenshot Layer overlays */
            <div className="relative select-none outline-none">
              {/* Floating watermark dynamic box */}
              {!isStaff && (
                <div className="pointer-events-none fixed inset-0 z-40 bg-transparent flex items-center justify-center flex-wrap overflow-hidden opacity-[0.03]">
                  {Array.from({ length: 16 }).map((_, i) => (
                    <div
                      key={i}
                      className="text-neutral-100 text-sm font-semibold p-8 rotate-[25deg] uppercase font-mono tracking-widest whitespace-nowrap"
                    >
                      MISORA ХАРГҮЙ {currentUser?.code || "Reader"}
                    </div>
                  ))}
                </div>
              )}

              {/* Secure Shimmering Grid Guard Overlay for normal users */}
              {!isStaff && (
                <div className="pointer-events-none absolute inset-0 z-30 bg-[radial-gradient(#111_1px,transparent_1px)] [background-size:16px_16px] opacity-10" />
              )}

              <div id="manga-vertical-strip" className="flex flex-col items-center bg-neutral-950 p-0 md:p-0 rounded-xl border border-neutral-900 shadow-2xl relative overflow-hidden">
                {activeChapter?.pages && activeChapter.pages.length > 0 ? (
                  <div className="w-full max-w-2xl flex flex-col gap-0 p-0 m-0">
                    {activeChapter.pages.map((p, idx) => (
                      <div key={idx} className="relative w-full group flex flex-col gap-0 p-0 m-0 border-0">
                        <img
                          src={p}
                          alt={`Хуудас ${idx + 1}`}
                          className="w-full h-auto block pointer-events-none select-none p-0 m-0 border-0 rounded-none shadow-none"
                        />
                        {!isStaff && (
                          <div className="absolute top-2 right-2 bg-neutral-950/80 border border-neutral-800 text-[9px] text-rose-500 font-bold px-2 py-0.5 rounded backdrop-blur-sm pointer-events-none uppercase tracking-wider flex items-center gap-1">
                            <ShieldAlert className="w-3 h-3" /> Screen Protect
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-neutral-500 italic py-10 text-xs">Энэ бүлэгт зураг оруулаагүй байна.</div>
                )}
              </div>

              {/* Shifty Safety Floating warning banner */}
              {!isStaff && (
                <div className="fixed bottom-4 left-4 right-4 z-40 bg-rose-950/90 border border-rose-600 rounded-lg p-3 text-center shadow-lg backdrop-blur-md max-w-lg mx-auto">
                  <div className="text-[11px] font-bold text-rose-300 tracking-wide uppercase flex items-center justify-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-rose-400" />
                    MISORA Security Guard Идэвхтэй байна. Төхөөрөмжөөс зураг, бичлэг дарахыг хатуу хориглоно!
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Chapters Quick Navigation Footer */}
          <div className="flex items-center justify-between bg-neutral-900 p-4 rounded-xl border border-neutral-800">
            <button
              disabled={!manga.chapters || manga.chapters.findIndex((c) => c.id === selectedChapterId) === 0}
              onClick={() => {
                const idx = manga.chapters!.findIndex((c) => c.id === selectedChapterId);
                handleSetSelectedChapterId(manga.chapters![idx - 1].id);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="flex items-center gap-1 bg-neutral-950 border border-neutral-800 hover:border-amber-500 hover:text-white font-semibold rounded text-xs py-1.5 px-3 cursor-pointer text-neutral-400 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" /> Өмнөх Бүлэг
            </button>

            <span className="text-xs font-mono font-semibold text-neutral-500">
              Бүлэг {manga.chapters ? manga.chapters.findIndex((c) => c.id === selectedChapterId) + 1 : 0} / {manga.chapters?.length}
            </span>

            <button
              disabled={!manga.chapters || manga.chapters.findIndex((c) => c.id === selectedChapterId) === manga.chapters.length - 1}
              onClick={() => {
                const idx = manga.chapters!.findIndex((c) => c.id === selectedChapterId);
                handleSetSelectedChapterId(manga.chapters![idx + 1].id);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="flex items-center gap-1 bg-neutral-950 border border-neutral-800 hover:border-amber-500 hover:text-white font-semibold rounded text-xs py-1.5 px-3 cursor-pointer text-neutral-400 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Дараах Бүлэг <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
