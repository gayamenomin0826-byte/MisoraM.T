import React, { useState, useEffect } from "react";
import { Play, Flame, Film, Tv, Sparkles, Clock, AlertTriangle, ShieldCheck, Lock, CheckCircle } from "lucide-react";
import { User, SecretVideo } from "../types";

interface Props {
  currentUser: User | null;
  accentColor: string;
}

export default function SecretSection({ currentUser, accentColor }: Props) {
  const [videos, setVideos] = useState<SecretVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [activeVideo, setActiveVideo] = useState<SecretVideo | null>(null);

  // Video publishing state form (for Admins / Editors)
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDuration, setNewDuration] = useState("");
  const [newType, setNewType] = useState<"short" | "long" | "series">("series");
  const [newUrl, setNewUrl] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [isPublishing, setIsPublishing] = useState(false);

  const fetchSecretVideos = async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const ucode = currentUser?.code || "";
      const res = await fetch(`/api/secret/videos?userCode=${ucode}`);
      const data = await res.json();
      if (res.ok) {
        setVideos(data);
        if (data.length > 0) {
          setActiveVideo(data[0]);
        }
      } else {
        setErrorMsg(data.error || "Эрх хүрэлцэхгүй байна.");
      }
    } catch (e) {
      console.error(e);
      setErrorMsg("Сүлжээний алдаа гарлаа.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser) {
      fetchSecretVideos();
    }
  }, [currentUser]);

  const handleCreateVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newUrl.trim()) {
      alert("Гарчиг болон видео холбоосыг оруулна уу.");
      return;
    }

    setIsPublishing(true);
    try {
      const res = await fetch("/api/secret/videos/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userCode: currentUser?.code,
          title: newTitle,
          duration: newDuration,
          type: newType,
          videoUrl: newUrl,
          description: newDesc,
        }),
      });

      if (res.ok) {
        alert("Шинэ нууц видео / кино амжилттай нэмэгдлээ!");
        setNewTitle("");
        setNewDuration("");
        setNewUrl("");
        setNewDesc("");
        setShowAddForm(false);
        fetchSecretVideos();
      } else {
        const d = await res.json();
        alert(d.error);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsPublishing(false);
    }
  };

  const isStaff = currentUser && ["superadmin", "admin", "editor"].includes(currentUser.role);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3 text-neutral-400">
        <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
        <span>Нууц Хэсэгт Нэвтэрч Байна...</span>
      </div>
    );
  }

  // Display strict access-control warning if blocked
  if (errorMsg) {
    return (
      <div className="max-w-md mx-auto p-8 rounded-xl bg-neutral-950 border border-neutral-905 text-center space-y-4 my-10 shadow-2xl">
        <Lock className="w-16 h-16 text-rose-500 mx-auto animate-pulse" />
        <h3 className="text-lg font-bold text-neutral-100 uppercase tracking-wider">Эрх Шаардлагатай Кино Сан</h3>
        <p className="text-xs text-neutral-400 leading-relaxed">
          Уучлаарай, энэ хэсэг бол зөвхөн <b>Идэвхтэй Унших Эрхтэй (Manga Subscription)</b> хэрэглэгчдэд зориулсан нууц кино сан юм.
        </p>
        <div className="text-[11px] text-amber-500 font-bold bg-amber-950/20 p-3 rounded border border-amber-500/10">
          Унших эрх авах цонхоор зочлон багцаа сунгаснаар та кино болон анимэ уудыг хязгааргүй үзэх боломжтой болно.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-neutral-950 border border-neutral-850 p-6 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Flame className="w-6 h-6 text-rose-500 animate-pulse" /> МИСОРA КИНО САН (Нууц Хэсэг)
          </h2>
          <p className="text-xs text-neutral-400">
            Манга унших эрхтэй хэрэглэгчиддээ зориулсан тусгай олон ангит цуврал, богино ба урт хэмжээний анимэ соёл заах булан.
          </p>
        </div>

        {/* Staff Publish Controls */}
        {isStaff && (
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded text-xs transition cursor-pointer"
          >
            {showAddForm ? "Болих" : "+ Нууц Кино нэмэх"}
          </button>
        )}
      </div>

      {showAddForm && (
        <form onSubmit={handleCreateVideo} className="bg-neutral-900 border border-neutral-800 p-5 rounded-xl space-y-4 text-xs max-w-xl mx-auto">
          <h3 className="font-bold text-sm text-rose-500">Шинэ Кино Оруулах Form</h3>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-neutral-400 mb-1">Нийтлэлийн гарчиг:</label>
              <input
                type="text"
                required
                placeholder="Ж: Demon Slayer Season 2"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 rounded px-2.5 py-1.5 text-neutral-200"
              />
            </div>
            <div>
              <label className="block text-neutral-400 mb-1">Хугацаа:</label>
              <input
                type="text"
                placeholder="Ж: 2 цаг 10 минут эсвэл 12 анги"
                value={newDuration}
                onChange={(e) => setNewDuration(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 rounded px-2.5 py-1.5 text-neutral-200"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-neutral-400 mb-1">Филтрийн Төрөл:</label>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as any)}
                className="w-full bg-neutral-950 border border-neutral-800 rounded px-2.5 py-1.5 text-neutral-200"
              >
                <option value="short">Богино хэмжээний (Short Clip)</option>
                <option value="long">Бүрэн хэмжээний кино (Long Mode)</option>
                <option value="series">Олон ангит цуврал (Anime series)</option>
              </select>
            </div>
            <div>
              <label className="block text-neutral-400 mb-1">Видео файл / Stream URL:</label>
              <input
                type="text"
                required
                placeholder="Видео эх сурвалжийн холбоос (.mp4)"
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 rounded px-2.5 py-1.5 text-neutral-200 font-mono text-[10px]"
              />
            </div>
          </div>

          <div>
            <label className="block text-neutral-400 mb-1">Кино тайлбар:</label>
            <textarea
              rows={2}
              placeholder="Киноны товч агуулгыг бичнэ үү..."
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className="w-full bg-neutral-950 border border-neutral-800 rounded p-2 text-neutral-200"
            />
          </div>

          <div className="text-right">
            <button
              type="submit"
              disabled={isPublishing}
              className="py-1.5 px-6 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded cursor-pointer disabled:opacity-40"
            >
              {isPublishing ? "Хадгалж байна..." : "Нийтлэх"}
            </button>
          </div>
        </form>
      )}

      {/* Video Cinema Theater Screen */}
      {activeVideo && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-black aspect-video rounded-xl border border-neutral-850 overflow-hidden relative group shadow-2xl">
              <video
                key={activeVideo.id}
                src={activeVideo.videoUrl}
                controls
                autoPlay
                className="w-full h-full object-cover"
              />
              <div className="absolute top-3 left-3 bg-neutral-950/80 border border-neutral-800 rounded-lg px-3 py-1 font-mono text-[10px] text-rose-500 font-bold flex items-center gap-1">
                <Tv className="w-3.5 h-3.5 animate-pulse" /> СТРИЙМ ЗАЙ : HD ЧАНАР
              </div>
            </div>

            <div className="bg-neutral-900 border border-neutral-800 p-5 rounded-xl space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-xs bg-rose-950 text-rose-400 font-bold uppercase tracking-wider px-2 py-0.5 rounded">
                  {activeVideo.type === "short" ? "БОГИНО ХЭМЖЭЭ" : activeVideo.type === "long" ? "БҮРЭН ХЭМЖЭЭ" : "АНГИЛАЛТ ЦУВРАЛ"}
                </span>
                <span className="text-xs text-neutral-400 font-mono flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-neutral-500" /> Хугацааг хамгаалах: {activeVideo.duration}
                </span>
              </div>
              <h3 className="text-xl font-bold text-white">{activeVideo.title}</h3>
              <p className="text-xs text-neutral-300 leading-relaxed pt-2 border-t border-neutral-800">
                {activeVideo.description || "Агуулгын тайлбар одоохондоо байхгүй байна."}
              </p>
            </div>
          </div>

          {/* Right Selector Playlist strip */}
          <div className="lg:col-span-1 space-y-4">
            <h4 className="text-xs uppercase font-extrabold text-neutral-400 tracking-wider">Тоглуулах Playlist</h4>
            <div className="divide-y divide-neutral-950 bg-neutral-950 border border-neutral-800 rounded-xl max-h-[460px] overflow-y-auto">
              {videos.map((vid) => {
                const isPlaying = activeVideo.id === vid.id;
                return (
                  <button
                    key={vid.id}
                    onClick={() => setActiveVideo(vid)}
                    className={`w-full p-3.5 text-left transition flex items-start gap-3 cursor-pointer ${
                      isPlaying ? "bg-rose-950/40 hover:bg-rose-950/50" : "hover:bg-neutral-900"
                    }`}
                  >
                    <div className="w-10 h-10 bg-neutral-900 rounded-lg flex items-center justify-center shrink-0 border border-neutral-800 my-auto">
                      <Film className={`w-5 h-5 ${isPlaying ? "text-rose-500 animate-spin" : "text-neutral-500"}`} />
                    </div>
                    <div className="truncate">
                      <div className={`text-xs font-bold truncate ${isPlaying ? "text-rose-400" : "text-neutral-200"}`}>
                        {vid.title}
                      </div>
                      <div className="flex items-center gap-1 text-[10px] text-neutral-500 font-mono mt-1">
                        <span>{vid.duration}</span>
                        <span>•</span>
                        <span className="capitalize">{vid.type}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
