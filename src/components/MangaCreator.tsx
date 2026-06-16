import React, { useState, useRef } from "react";
import { Upload, Plus, CheckCircle, Trash2, BookOpen, Sparkles, Image as ImageIcon, Tag, List, Edit, RefreshCw } from "lucide-react";
import { User, Manga } from "../types";

interface Props {
  currentUser: User | null;
  mangas: Manga[];
  accentColor: string;
  onRefreshManga: () => void;
}

export default function MangaCreator({ currentUser, mangas, accentColor, onRefreshManga }: Props) {
  // Manga Creation States
  const [newTitle, setNewTitle] = useState("");
  const [newAuthor, setNewAuthor] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newCover, setNewCover] = useState("");
  const [newGenres, setNewGenres] = useState<string[]>([]);
  const [isCreatingManga, setIsCreatingManga] = useState(false);
  const [editingMangaId, setEditingMangaId] = useState("");
  const [freeChaptersLimit, setFreeChaptersLimit] = useState<number>(3);

  // Chapter Mode and Selector States
  const [chapterMode, setChapterMode] = useState<"create" | "edit">("create");
  const [selectedMangaId, setSelectedMangaId] = useState("");
  const [editingChapterId, setEditingChapterId] = useState("");

  // Chapter Creation/Edit States
  const [chapterTitle, setChapterTitle] = useState("");
  const [chapterPages, setChapterPages] = useState<string[]>([]);
  const [isPublishingChapter, setIsPublishingChapter] = useState(false);

  // Drag and Drop & Double Click Image Replace States
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [replacingIndex, setReplacingIndex] = useState<number | null>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);

  // Group / Staff Contributions States
  const [contributions, setContributions] = useState<Array<{ userCode: string; name: string; role: "translation" | "edit" | "typeset" | "all" }>>([]);
  const [contribCode, setContribCode] = useState("");
  const [contribRole, setContribRole] = useState<"translation" | "edit" | "typeset" | "all">("translation");
  const [isSearchingContrib, setIsSearchingContrib] = useState(false);

  // Available English Genres list
  const AVAILABLE_GENRES = [
    "Action",
    "Romance",
    "Fantasy",
    "Adventure",
    "Drama",
    "Comedy",
    "Sci-Fi",
    "Thriller",
    "Historical",
    "Slice of Life"
  ];

  const handleGenreToggle = (genre: string) => {
    if (newGenres.includes(genre)) {
      setNewGenres(newGenres.filter((g) => g !== genre));
    } else {
      setNewGenres([...newGenres, genre]);
    }
  };

  // Convert uploaded poster image to base64
  const handleCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setNewCover(event.target.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  // Handle chapter pages uploading sequentially to preserve exact numerical/alphabetical sorting
  const [isUploadingPages, setIsUploadingPages] = useState(false);

  const handlePagesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const array = Array.from(files) as File[];

    // Natural sort the files by name so that page_1.png, page_2.png, page_10.png remain correctly ordered
    array.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));

    setIsUploadingPages(true);

    const readAsDataURL = (file: File): Promise<string> => {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (event) => {
          resolve((event.target?.result as string) || "");
        };
        reader.onerror = (err) => reject(err);
        reader.readAsDataURL(file);
      });
    };

    const loadedPages: string[] = [];
    for (const file of array) {
      try {
        const base64 = await readAsDataURL(file);
        if (base64) {
          loadedPages.push(base64);
        }
      } catch (err) {
        console.error("Файл уншихад алдаа гарлаа:", file.name, err);
      }
    }

    setChapterPages((prev) => [...prev, ...loadedPages]);
    setIsUploadingPages(false);
  };

  // Create or Update site manga group
  const handleCreateMangaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      alert("Манганы гарчиг оруулна уу.");
      return;
    }

    setIsCreatingManga(true);
    try {
      const endpoint = editingMangaId ? "/api/manga/update" : "/api/manga/create";
      const payload: any = {
        userCode: currentUser?.code,
        title: newTitle,
        author: newAuthor || "Үл мэдэгдэх",
        description: newDesc,
        coverUrl: newCover,
        genres: newGenres,
        freeChaptersLimit: freeChaptersLimit,
      };

      if (editingMangaId) {
        payload.mangaId = editingMangaId;
      }

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data = await res.json();
        if (editingMangaId) {
          alert(`"${newTitle}" манганы мэдээлэл болон постер зураг амжилттай шинэчлэгдлээ!`);
        } else {
          alert(`"${newTitle}" манга амжилттай нэмэгдлээ! Одоо доошоо гүйлгэж тус манга дээрээ шинэ бүлэг нэмнэ үү.`);
          setSelectedMangaId(data.manga.id);
        }
        setNewTitle("");
        setNewAuthor("");
        setNewDesc("");
        setNewCover("");
        setNewGenres([]);
        setEditingMangaId("");
        setFreeChaptersLimit(3);
        onRefreshManga();
      } else {
        const data = await res.json();
        alert(data.error || "Алдаа гарлаа.");
      }
    } catch (e) {
      console.error(e);
      alert("Хүсэлтийг холбоход алдаа гарлаа.");
    } finally {
      setIsCreatingManga(false);
    }
  };

  // Helper to resolve contributor code and add them to chapter's team
  const handleAddContribution = async () => {
    const code = contribCode.trim();
    if (code.length !== 8) {
      alert("Гишүүний 8 оронтой кодыг оруулна уу.");
      return;
    }
    if (contributions.some(c => c.userCode === code)) {
      alert("Уг гишүүн жагсаалтад аль хэдийн нэмэгдсэн байна.");
      return;
    }
    setIsSearchingContrib(true);
    try {
      const res = await fetch(`/api/user/${code}`);
      if (res.ok) {
        const u = await res.json();
        setContributions([
          ...contributions,
          {
            userCode: u.code,
            name: u.name,
            role: contribRole
          }
        ]);
        setContribCode("");
      } else {
        alert("Оруулсан 8 оронтой код системд бүртгэлгүй байна. Дахин шалгаж оруулна уу.");
      }
    } catch (e) {
      console.error(e);
      alert("Хайлт хийхэд алдаа гарлаа.");
    } finally {
      setIsSearchingContrib(false);
    }
  };

  // Drag and Drop & Double click actions
  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex === null) return;

    // Normal scrolling logic under drag-induced scrolling
    const threshold = 120;
    const speed = 7;
    const clientY = e.clientY;
    const viewHeight = window.innerHeight;

    if (clientY < threshold) {
      window.scrollBy({ top: -speed, behavior: "auto" });
    } else if (clientY > viewHeight - threshold) {
      window.scrollBy({ top: speed, behavior: "auto" });
    }
  };

  const handleDrop = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === targetIndex) return;

    const updatedPages = [...chapterPages];
    const [removed] = updatedPages.splice(draggedIndex, 1);
    updatedPages.splice(targetIndex, 0, removed);
    setChapterPages(updatedPages);
    setDraggedIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  const handleImageDoubleClick = (index: number) => {
    setReplacingIndex(index);
    if (replaceInputRef.current) {
      replaceInputRef.current.click();
    }
  };

  const handleReplaceImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || replacingIndex === null) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        const updatedPages = [...chapterPages];
        updatedPages[replacingIndex] = event.target.result as string;
        setChapterPages(updatedPages);
        setReplacingIndex(null);
        e.target.value = "";
      }
    };
    reader.readAsDataURL(file);
  };

  // When chapter editing mode matches, load properly
  const handleSelectChapterToEdit = (chapterId: string) => {
    setEditingChapterId(chapterId);
    if (!chapterId) {
      setChapterTitle("");
      setChapterPages([]);
      setContributions([]);
      return;
    }
    const manga = mangas.find((m) => m.id === selectedMangaId);
    if (manga) {
      const chapter = manga.chapters?.find((c: any) => c.id === chapterId);
      if (chapter) {
        setChapterTitle(chapter.title);
        setChapterPages(chapter.pages || []);
        setContributions(chapter.contributions || []);
      }
    }
  };

  // Chapter packing submission
  const handlePublishChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMangaId) {
      alert("Шинэ бүлэг нэмэх мангаа дээд унадаг жагсаалтаас сонгоно уу.");
      return;
    }
    if (chapterMode === "edit" && !editingChapterId) {
      alert("Засварлах бүлгээ сонгоно уу.");
      return;
    }
    if (!chapterTitle.trim()) {
      alert("Бүлгийн дугаар эсвэл нэрийг оруулна уу.");
      return;
    }
    if (chapterPages.length === 0) {
      alert("Энэ бүлэгт оруулах зургуудыг өөрийн Gallery-аас сонгож ачаална уу.");
      return;
    }

    setIsPublishingChapter(true);
    try {
      const url = chapterMode === "edit"
        ? `/api/manga/${selectedMangaId}/chapter/${editingChapterId}/update`
        : `/api/manga/${selectedMangaId}/chapter/create`;

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userCode: currentUser?.code,
          title: chapterTitle,
          pages: chapterPages,
          contributions: contributions, // Submit complete contributor checklist
        }),
      });

      if (res.ok) {
        if (chapterMode === "edit") {
          alert("Бүлэг амжилттай шинэчлэгдлээ!");
        } else {
          alert("Бүлэг амжилттай нийтлэгдэж, уншигчдад бэлэн боллоо!");
        }
        setChapterTitle("");
        setChapterPages([]);
        setContributions([]); // Reset list
        setEditingChapterId("");
        onRefreshManga();
      } else {
        const data = await res.json();
        alert(data.error || "Алдаа гарлаа.");
      }
    } catch (e) {
      console.error(e);
      alert("Хадгалахад сүлжээний алдаа гарлаа.");
    } finally {
      setIsPublishingChapter(false);
    }
  };

  return (
    <div className="space-y-12 max-w-4xl mx-auto animate-fade-in">
      {/* 1. Add Manga Header Block */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 md:p-8 shadow-2xl space-y-6">
        <div>
          <h2 className="text-2xl font-black text-white flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-amber-500 animate-pulse" /> {editingMangaId ? "МАНГАНЫ МЭДЭЭЛЭЛ, ПОСТЕР ЗАСАХ" : "ШИНЭ ВЭБТҮҮН, МАНГА ОРУУЛАХ"}
          </h2>
          <p className="text-xs text-neutral-400">
            Платформд шинэ бүтээл нэмэх эсвэл байгаа бүтээлийн мэдээлэл, хавтасыг засах хэсэг. Доорх сонголтоос сонгож ажиллана уу.
          </p>
        </div>

        {/* Create vs Edit selector tab/dropdown */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 bg-neutral-950 p-3 rounded-lg border border-neutral-800 text-xs">
          <div className="flex items-center gap-2 font-bold text-neutral-400 uppercase tracking-wide">
            <span>Горим сонгох:</span>
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            <button
              type="button"
              onClick={() => {
                setEditingMangaId("");
                setNewTitle("");
                setNewAuthor("");
                setNewDesc("");
                setNewCover("");
                setNewGenres([]);
                setFreeChaptersLimit(3);
              }}
              className={`py-1.5 px-3 rounded font-bold transition-all cursor-pointer ${
                !editingMangaId
                  ? "bg-amber-500 text-neutral-950"
                  : "bg-neutral-900 text-neutral-400 border border-neutral-850 hover:bg-neutral-850"
              }`}
            >
              + Шинээр манга үүсгэх (Шинэ бүтээл)
            </button>

            <span className="text-neutral-600 hidden sm:inline">|</span>

            <div className="flex items-center gap-2">
              <span className="text-neutral-400 font-medium">Байгаа манга засах:</span>
              <select
                value={editingMangaId}
                onChange={(e) => {
                  const id = e.target.value;
                  setEditingMangaId(id);
                  if (id) {
                    const selectedManga = mangas.find((m) => m.id === id);
                    if (selectedManga) {
                      setNewTitle(selectedManga.title);
                      setNewAuthor(selectedManga.author || "");
                      setNewDesc(selectedManga.description || "");
                      setNewCover(selectedManga.coverUrl || "");
                      setNewGenres(selectedManga.genres || []);
                      setFreeChaptersLimit(selectedManga.freeChaptersLimit ?? 3);
                    }
                  } else {
                    setNewTitle("");
                    setNewAuthor("");
                    setNewDesc("");
                    setNewCover("");
                    setNewGenres([]);
                    setFreeChaptersLimit(3);
                  }
                }}
                className="bg-neutral-900 border border-neutral-800 text-neutral-200 rounded px-2.5 py-1 focus:outline-none focus:border-amber-500 font-semibold"
              >
                <option value="">-- Засах мангаа сонгоно уу --</option>
                {mangas.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <form onSubmit={handleCreateMangaSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Cover display upload wrapper */}
          <div className="md:col-span-1 flex flex-col items-center justify-center bg-neutral-950 p-4 rounded-xl border border-neutral-800 space-y-4">
            <div className="text-xs font-bold uppercase text-neutral-400 tracking-wider flex items-center gap-1.5 w-full">
              <ImageIcon className="w-4 h-4 text-amber-500" /> Постер Зургийн Хэсэг
            </div>
            
            {newCover ? (
              <div className="relative w-full aspect-[2/3] rounded-lg overflow-hidden border border-neutral-800 group">
                <img src={newCover} alt="Cover Preview" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => setNewCover("")}
                  className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-rose-500 text-xs font-bold"
                >
                  Зургийг солих
                </button>
              </div>
            ) : (
              <div className="w-full aspect-[2/3] border border-dashed border-neutral-800 hover:border-amber-500/40 rounded-lg flex flex-col items-center justify-center text-center p-6 bg-neutral-900/50 cursor-pointer relative transition-all">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleCoverUpload}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
                <Upload className="w-8 h-8 text-neutral-600 mb-2 animate-bounce" />
                <span className="text-[10px] font-bold text-neutral-300">Poster Image</span>
                <span className="text-[8px] text-neutral-500 mt-1">Зургийн сангаас сонгох (Gallery)</span>
              </div>
            )}
          </div>

          {/* Details input section */}
          <div className="md:col-span-2 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-neutral-400 mb-1 uppercase tracking-wider">Манганы гарчиг (Монголоор):</label>
                <input
                  type="text"
                  required
                  placeholder="Жишээ: Solo Leveling"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-200 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-400 mb-1 uppercase tracking-wider">Зохиолч:</label>
                <input
                  type="text"
                  placeholder="Жишээ: Chugong, Тоёоши..."
                  value={newAuthor}
                  onChange={(e) => setNewAuthor(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-200 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="sm:col-span-2 bg-neutral-950 p-3 rounded-lg border border-neutral-850">
                <label className="block text-xs font-bold text-rose-400 mb-1.5 uppercase tracking-wider">
                  ⚠️ ҮНЭГҮЙ УНШИХ БҮЛГИЙН ТОХИРГОО (эхний 3-10 бүлэг...):
                </label>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    required
                    value={freeChaptersLimit}
                    onChange={(e) => setFreeChaptersLimit(Math.max(0, parseInt(e.target.value) || 0))}
                    className="bg-neutral-900 border border-neutral-800 rounded px-3 py-1.5 text-sm text-amber-500 font-mono font-bold focus:outline-none focus:border-amber-500 w-28 text-center"
                  />
                  <span className="text-[11px] text-neutral-400 leading-relaxed">
                    Сайтын ерөнхий админы тохируулсан үнэгүй бүлгийн хязгаарлалт. Сонгосон манганы эхний <b className="text-neutral-200 font-bold">{freeChaptersLimit} бүлэг</b> идэвхтэй эрхгүй хэн бүхэнд чөлөөтэй нээлттэй харагдах болно.
                  </span>
                </div>
              </div>
            </div>

            {/* Genre Select Pills checklist */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-neutral-400 uppercase tracking-wider flex items-center gap-1">
                <Tag className="w-3.5 h-3.5 text-amber-500" /> Төрөл, Жанрууд (Манга эхлэл хэсэгт байрших англиар):
              </label>
              <div className="flex flex-wrap gap-1.5 bg-neutral-950 p-3 rounded-lg border border-neutral-800">
                {AVAILABLE_GENRES.map((g) => {
                  const isChecked = newGenres.includes(g);
                  return (
                    <button
                      type="button"
                      key={g}
                      onClick={() => handleGenreToggle(g)}
                      className={`py-1 px-2.5 rounded text-[10px] font-bold transition-all cursor-pointer border ${
                        isChecked
                          ? "bg-amber-500 text-neutral-950 border-amber-500 font-extrabold"
                          : "bg-neutral-900 text-neutral-400 border-neutral-800 hover:border-neutral-700"
                      }`}
                    >
                      {g}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-400 mb-1 uppercase tracking-wider">Манга танилцуулга (Introduction):</label>
              <textarea
                rows={3}
                required
                placeholder="Манганы гол дүр, үйл явдал, танилцуулга мэдээллүүдийг бичнэ үү..."
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 rounded p-3 text-xs text-neutral-200 focus:outline-none focus:border-amber-500 leading-relaxed"
              />
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={isCreatingManga}
                className="py-2.5 px-6 font-bold text-neutral-950 rounded-xl text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5"
                style={{ backgroundColor: accentColor }}
              >
                <Plus className="w-4 h-4" /> {isCreatingManga ? (editingMangaId ? "Хадгалж байна..." : "Үүсгэж байна...") : (editingMangaId ? "Мэдээлэл шинэчлэх" : "Шинэ манга үүсгэх")}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* 2. Unified Chapter Addition / Edit Section (below) */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 md:p-8 shadow-2xl space-y-6">
        <div>
          <h2 className="text-2xl font-black text-white flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-emerald-500 animate-pulse" /> {chapterMode === "edit" ? "ОРУУЛСАН БҮЛЭГ ЗАСВАРЛАХ" : "ШИНЭ БҮЛЭГ НЭМЭХ ХЭСЭГ"}
          </h2>
          <p className="text-xs text-neutral-400">
            {chapterMode === "edit"
              ? "Нэгэнт оруулсан бүлгийн зургуудын дараалал солих (чирэх), зураг дээр 2 удаа товшиж солих, болон шинэ зураг дутууг нэмэх хэсэг."
              : "Дээр үүсгэгдсэн эсвэл сайтад байгаа дурын манга дээр шинэ бүлэг (chapter) нэмэх."}
          </p>
        </div>

        {/* Chapter Mode selector tab */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 bg-neutral-950 p-3 rounded-lg border border-neutral-800 text-xs">
          <div className="flex items-center gap-2 font-bold text-neutral-400 uppercase tracking-wide">
            <span>Ажиллах Горим:</span>
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            <button
              type="button"
              onClick={() => {
                setChapterMode("create");
                setSelectedMangaId("");
                setEditingChapterId("");
                setChapterTitle("");
                setChapterPages([]);
                setContributions([]);
              }}
              className={`py-1.5 px-3 rounded font-bold transition-all cursor-pointer ${
                chapterMode === "create"
                  ? "bg-emerald-500 text-neutral-950 font-extrabold"
                  : "bg-neutral-900 text-neutral-400 border border-neutral-850 hover:bg-neutral-850"
              }`}
            >
              + Шинэ бүлэг нэмэх
            </button>

            <button
              type="button"
              onClick={() => {
                setChapterMode("edit");
                setSelectedMangaId("");
                setEditingChapterId("");
                setChapterTitle("");
                setChapterPages([]);
                setContributions([]);
              }}
              className={`py-1.5 px-3 rounded font-bold transition-all cursor-pointer border ${
                chapterMode === "edit"
                  ? "bg-emerald-500 text-neutral-950 font-extrabold"
                  : "bg-neutral-900 text-neutral-400 border-neutral-850 hover:bg-neutral-850"
              }`}
            >
              <Edit className="w-3.5 h-3.5 inline mr-1" /> Оруулсан бүлэг засварлах
            </button>
          </div>
        </div>

        <form onSubmit={handlePublishChapter} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-neutral-400 mb-1 uppercase tracking-wider">Манга сонгох:</label>
              <select
                required
                value={selectedMangaId}
                onChange={(e) => {
                  const mId = e.target.value;
                  setSelectedMangaId(mId);
                  setEditingChapterId("");
                  setChapterTitle("");
                  setChapterPages([]);
                  setContributions([]);
                }}
                className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-xs text-neutral-200 focus:outline-none focus:border-amber-500"
              >
                <option value="">-- Манга Сонгох --</option>
                {mangas.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
            </div>

            {chapterMode === "edit" && (
              <div>
                <label className="block text-xs font-bold text-neutral-400 mb-1 uppercase tracking-wider">Засварлах бүлэг сонгох:</label>
                <select
                  required
                  value={editingChapterId}
                  onChange={(e) => handleSelectChapterToEdit(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-xs text-neutral-200 focus:outline-none focus:border-amber-500 font-semibold"
                >
                  <option value="">-- Бүлэг сонгох --</option>
                  {(mangas.find(m => m.id === selectedMangaId)?.chapters || []).map((ch: any) => (
                    <option key={ch.id} value={ch.id}>
                      {ch.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className={chapterMode === "edit" ? "col-span-1" : "col-span-1 md:col-span-2"}>
              <label className="block text-xs font-bold text-neutral-400 mb-1 uppercase tracking-wider">Бүлгийн тоо / дугаар бичих:</label>
              <input
                type="text"
                required
                placeholder="Жишээ: Бүлэг 3: Сүүдрийн эзэн"
                value={chapterTitle}
                onChange={(e) => setChapterTitle(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-xs text-neutral-200 focus:outline-none focus:border-emerald-500 font-semibold"
              />
            </div>
          </div>

          {/* Hidden input for single image replacement */}
          <input
            type="file"
            ref={replaceInputRef}
            onChange={handleReplaceImageUpload}
            accept="image/*"
            className="hidden"
          />

          {/* Multiple pages file selection */}
          <div className="space-y-2">
            <span className="block text-xs font-bold text-neutral-400 uppercase tracking-wider">
              {chapterMode === "edit" ? "Шинэ зураг (Дутууг) нэмэх / Сонгох сонголт:" : "Бүлгийн бүх зураг ачаалах (Таны Галерейгаас):"}
            </span>
            
            <div className="border border-dashed border-neutral-800 hover:border-emerald-500/40 rounded-lg p-7 text-center bg-neutral-950 cursor-pointer relative transition">
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={handlePagesUpload}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              />
              <Upload className="w-7 h-7 text-emerald-500 mx-auto mb-2" />
              <div className="text-[11px] font-bold text-neutral-300">
                {chapterMode === "edit" ? "Галлерейгаас дутуу байгаа зургуудыг нэмж сонгох" : "Өөрийн Галерейгаас олон зураг зэрэг сонгох"}
              </div>
              <div className="text-[9px] text-neutral-500 mt-1">
                Хэвээр ачаалагдсан зургуудын хамгийн төгсгөлд авчирч шинээр нэгмөсөн залгаж нэмнэ
              </div>
            </div>
          </div>

          {/* Previews panel if uploaded */}
          {chapterPages.length > 0 && (
            <div className="space-y-3 bg-neutral-950 p-4 rounded-xl border border-neutral-800">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-neutral-900 pb-2 gap-2">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1">
                    <List className="w-3.5 h-3.5 text-emerald-500" /> Ачаалагдсан зургийн дараалал ({chapterPages.length} зураг)
                  </span>
                  <span className="text-[9px] text-neutral-500">
                    💡 Чирж дараалал солино (Хэвийн хурдаар гүйнэ). Зураг солихдоо <b>2 удаа товшино уу</b>.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setChapterPages([])}
                  className="text-[9px] text-rose-500 hover:underline font-bold shrink-0 self-end sm:self-auto"
                >
                  Бүх зураг хасах
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2.5 max-h-96 overflow-y-auto pr-1 select-none">
                {chapterPages.map((page, index) => (
                  <div
                    key={index}
                    draggable
                    onDragStart={(e) => handleDragStart(e, index)}
                    onDragOver={(e) => handleDragOver(e, index)}
                    onDragEnd={handleDragEnd}
                    onDrop={(e) => handleDrop(e, index)}
                    onDoubleClick={() => handleImageDoubleClick(index)}
                    className={`relative aspect-[3/4] rounded border overflow-hidden bg-neutral-900 group cursor-move transition-all duration-200 ${
                      draggedIndex === index ? "opacity-30 border-dashed border-amber-500" : "border-neutral-850"
                    }`}
                  >
                    <img src={page} alt="" className="w-full h-full object-cover pointer-events-none" />
                    
                    {/* Hover controls info */}
                    <div className="absolute inset-0 bg-neutral-950/80 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center p-2 text-center transition-all duration-150 gap-1.5">
                      <span className="text-[8px] text-amber-400 font-bold uppercase tracking-wider">Чирж зөөх</span>
                      <span className="text-[8px] text-neutral-300">Double click: Солих</span>
                      <button
                        type="button"
                        onClick={() => setChapterPages(chapterPages.filter((_, i) => i !== index))}
                        className="mt-1 px-1.5 py-0.5 bg-rose-500 text-white text-[8px] font-bold rounded hover:bg-rose-600 transition"
                      >
                        Хасах
                      </button>
                    </div>

                    <span className="absolute bottom-1 right-1 bg-black/70 text-[8px] font-mono font-bold text-white px-1 rounded">
                      #{index + 1}
                    </span>
                  </div>
                ))}

                {/* Convenient quick append card at the end */}
                <div className="relative aspect-[3/4] rounded border border-dashed border-emerald-500/30 hover:border-emerald-500 hover:bg-neutral-900/60 transition flex flex-col items-center justify-center text-center p-4 cursor-pointer">
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handlePagesUpload}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                  <Plus className="w-6 h-6 text-emerald-500 mb-1" />
                  <span className="text-[9px] font-bold text-emerald-400">Зураг нэмэх</span>
                  <span className="text-[7px] text-neutral-500 mt-0.5 mt-auto">Хамгийн доор</span>
                </div>
              </div>
            </div>
          )}

          {/* Chapter Contributions Team Tracker */}
          <div className="bg-neutral-950 p-4 rounded-xl border border-neutral-850 space-y-4">
            <div>
              <h4 className="text-[11px] font-bold text-amber-500 uppercase tracking-widest flex items-center gap-1.5">
                👥 БҮЛЭГ ОРЛУУЛСАН БАГИЙН ГИШҮҮД ТЭМДЭГЛЭХ
              </h4>
              <p className="text-[10px] text-neutral-500 mt-0.5">
                Энэ бүлгийг бэлтгэхэд оролцсон гишүүдийг сонгоно уу. Энэ мэдээлэл нь зөвхөн Сайтын Ерөнхий Админд цалин бодоход л харагдана.
              </p>
            </div>

            <div className="flex flex-wrap items-end gap-3 bg-neutral-900/60 p-3 rounded-lg border border-neutral-850">
              <div className="space-y-1">
                <span className="block text-[10px] uppercase font-bold text-neutral-450">Гишүүний 8 оронтой Код:</span>
                <input
                  type="text"
                  maxLength={8}
                  placeholder="Жишээ: 12345678"
                  value={contribCode}
                  onChange={(e) => setContribCode(e.target.value)}
                  className="bg-neutral-950 border border-neutral-800 rounded px-2.5 py-1.5 text-xs text-neutral-200 focus:outline-none focus:border-amber-500 font-mono font-bold w-36"
                />
              </div>

              <div className="space-y-1">
                <span className="block text-[10px] uppercase font-bold text-neutral-455">Хариуцсан Үүрэг:</span>
                <select
                  value={contribRole}
                  onChange={(e) => setContribRole(e.target.value as any)}
                  className="bg-neutral-950 border border-neutral-800 rounded px-2.5 py-1.5 text-xs text-neutral-200 focus:outline-none focus:border-amber-500 font-semibold"
                >
                  <option value="translation">Орчуулга (Translation)</option>
                  <option value="edit">Эдит / Хяналт (Edit)</option>
                  <option value="typeset">Өрөлт / Хэвлэлт (Typesetting)</option>
                  <option value="all">Бүгд (All - Бэлэн болгосон)</option>
                </select>
              </div>

              <button
                type="button"
                onClick={handleAddContribution}
                disabled={isSearchingContrib}
                className="bg-amber-500 hover:bg-amber-600 text-neutral-950 text-xs font-bold px-3 py-1.5 rounded cursor-pointer transition disabled:opacity-50"
              >
                {isSearchingContrib ? "Хайж байна..." : "Гишүүн Нэмэх"}
              </button>
            </div>

            {contributions.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {contributions.map((cn) => (
                  <div
                    key={cn.userCode}
                    className="flex items-center gap-1.5 bg-neutral-900 border border-neutral-800 rounded-full px-3 py-1 text-xs text-neutral-200"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                    <span className="font-bold text-white text-[11px]">{cn.name}</span>
                    <span className="text-[10px] text-neutral-401 font-mono">({cn.userCode})</span>
                    <span className="text-[10px] px-1.5 py-0.2 rounded-full font-bold bg-neutral-950 text-amber-500 border border-neutral-800 uppercase tracking-tight">
                      {cn.role === "translation" ? "Орчуулга" : cn.role === "edit" ? "Эдит" : cn.role === "typeset" ? "Өрөлт" : "Бүгд"}
                    </span>
                    <button
                      type="button"
                      onClick={() => setContributions(contributions.filter((cc) => cc.userCode !== cn.userCode))}
                      className="text-[10px] text-rose-500 hover:text-rose-400 font-bold ml-1 font-mono"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[10px] text-neutral-600 italic">Сонгосон хамтрагч байхгүй байна. Бүлгийг ганцаараа бэлгэсэн бол хоосон орхиж болно.</p>
            )}
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={isPublishingChapter || chapterPages.length === 0}
              className="py-2.5 px-6 font-bold text-neutral-950 rounded-xl text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <CheckCircle className="w-4 h-4" /> {isPublishingChapter ? "Нийтэлж байна..." : "Шинэ бүлэг нийтлэх"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
