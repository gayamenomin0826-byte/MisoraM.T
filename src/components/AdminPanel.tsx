import React, { useState, useEffect } from "react";
import { 
  Users, CreditCard, PiggyBank, Settings2, ShieldCheck, CheckCircle2, UserCheck, 
  XCircle, Search, Sliders, Palette, Trash2, HelpCircle, HeartHandshake, Coins, 
  Calendar, Clock, Edit3, DollarSign, FolderPlus, UserPlus, Plus 
} from "lucide-react";
import { User, Transaction, SiteConfig } from "../types";

interface Props {
  currentUser: User | null;
  siteConfig: SiteConfig;
  onRefreshData: () => void;
  accentColor: string;
}

export default function AdminPanel({ currentUser, siteConfig, onRefreshData, accentColor }: Props) {
  const [users, setUsers] = useState<User[]>([]);
  const [queue, setQueue] = useState<Transaction[]>([]);
  const [searchCode, setSearchCode] = useState("");
  const [loading, setLoading] = useState(true);

  // Collaboration Groups states
  const [groups, setGroups] = useState<any[]>([]);
  const [mangas, setMangas] = useState<any[]>([]); // Contains original full manga and chapter objects for calculating salary
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupSuperAdminCode, setNewGroupSuperAdminCode] = useState("");
  const [targetMemberCode, setTargetMemberCode] = useState("");
  const [targetMemberGroupRole, setTargetMemberGroupRole] = useState<"admin" | "editor">("editor");
  const [salaryRates, setSalaryRates] = useState({ translation: 5000, edit: 3000, typeset: 2000, all: 9000 });
  
  // Users editor states
  const [editingUserCode, setEditingUserCode] = useState<string | null>(null);
  const [customDays, setCustomDays] = useState<number>(30);
  const [devicesLimit, setDevicesLimit] = useState<number>(5);
  const [additionalApproved, setAdditionalApproved] = useState<number>(0);

  // Price configs states
  const [pricesInput, setPricesInput] = useState<any>({ ...siteConfig.prices });

  // Bank config states
  const [accountNumber, setAccountNumber] = useState(siteConfig.accountNumber);
  const [accountName, setAccountName] = useState(siteConfig.accountName);

  // Global styling states (Super Admin edits)
  const [siteName, setSiteName] = useState(siteConfig.name);
  const [siteDesc, setSiteDesc] = useState(siteConfig.description);
  const [primaryColor, setPrimaryColor] = useState(siteConfig.primaryColor);
  const [accentColorHex, setAccentColorHex] = useState(siteConfig.accentColor);
  const [requireSubscription, setRequireSubscription] = useState<boolean>(siteConfig.requireSubscription !== false);
  const [logoUrl, setLogoUrl] = useState(siteConfig.logoUrl || "");
  const [coverUrl, setCoverUrl] = useState(siteConfig.coverUrl || "");

  // Trash bin states
  const [trashBin, setTrashBin] = useState<{
    mangas: Array<{ deletedAt: string; deletedBy: string; manga: any }>;
    chapters: Array<{ deletedAt: string; deletedBy: string; mangaId: string; mangaTitle: string; chapter: any }>;
  }>({ mangas: [], chapters: [] });
  const [trashLoading, setTrashLoading] = useState(false);

  useEffect(() => {
    if (siteConfig) {
      setRequireSubscription(siteConfig.requireSubscription !== false);
      setSiteName(siteConfig.name);
      setSiteDesc(siteConfig.description);
      setPrimaryColor(siteConfig.primaryColor);
      setAccentColorHex(siteConfig.accentColor);
      setLogoUrl(siteConfig.logoUrl || "");
      setCoverUrl(siteConfig.coverUrl || "");
    }
  }, [siteConfig]);

  const fetchTrashBin = async () => {
    setTrashLoading(true);
    try {
      const res = await fetch(`/api/admin/trash?userCode=${currentUser?.code}`);
      const data = await res.json();
      if (res.ok) {
        setTrashBin(data.trashBin || { mangas: [], chapters: [] });
      }
    } catch (err) {
      console.error("Error fetching trash bin:", err);
    } finally {
      setTrashLoading(false);
    }
  };

  const handleRestoreTrash = async (type: "manga" | "chapter", id: string) => {
    try {
      const res = await fetch("/api/admin/trash/restore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userCode: currentUser?.code,
          type,
          id
        }),
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message || "Амжилттай сэргээлээ.");
        setTrashBin(data.trashBin);
        onRefreshData();
      } else {
        alert(data.error || "Сэргээхэд алдаа гарлаа.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handlePermanentDeleteTrash = async (type: "manga" | "chapter", id: string) => {
    if (!window.confirm("Энэ мэдээллийг системээс бүрмөсөн устгахдаа итгэлтэй байна уу? Сэргээх боломжгүй!")) {
      return;
    }
    try {
      const res = await fetch("/api/admin/trash/permanent-delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userCode: currentUser?.code,
          type,
          id
        }),
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message || "Бүрмөсөн устгалаа.");
        setTrashBin(data.trashBin);
      } else {
        alert(data.error || "Устгахад алдаа гарлаа.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleClearTrash = async () => {
    if (!window.confirm("Хогийн савыг бүхэлд нь хоослох уу? Бүх мэдээлэл бүрмөсөн устана!")) {
      return;
    }
    try {
      const res = await fetch("/api/admin/trash/clear", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userCode: currentUser?.code
        }),
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message || "Хогийн савыг бүрэн хоослолоо.");
        setTrashBin(data.trashBin);
      } else {
        alert(data.error || "Хоослоход алдаа гарлаа.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchSalaryRates = async () => {
    try {
      const res = await fetch("/api/admin/salary-rates");
      const data = await res.json();
      if (res.ok && data.salaryRates) {
        setSalaryRates(data.salaryRates);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/panel-data?userCode=${currentUser?.code}`);
      const data = await res.json();
      if (res.ok) {
        setUsers(data.users || []);
        setQueue(data.verificationQueue || []);
        setMangas(data.mangas || []);
        setGroups(data.groups || []);
      }
      await fetchSalaryRates();
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // Create a new collaboration group
  const handleCreateGroup = async () => {
    if (!newGroupName.trim() || !newGroupSuperAdminCode.trim()) {
      alert("Группийн нэр болон Группийн ерөнхий админы кодыг оруулна уу.");
      return;
    }
    try {
      const res = await fetch("/api/groups/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userCode: currentUser?.code,
          name: newGroupName.trim(),
          superAdminCode: newGroupSuperAdminCode.trim()
        })
      });
      const data = await res.json();
      if (res.ok) {
        alert("Групп амжилттай үүсгэгдлээ.");
        setGroups(data.groups || []);
        setNewGroupName("");
        setNewGroupSuperAdminCode("");
        fetchAdminData();
      } else {
        alert(data.error || "Алдаа гарлаа.");
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Rename a group
  const handleRenameGroup = async (groupId: string, currentName: string) => {
    const promptName = prompt("Группийн шинэ нэрийг оруулна уу:", currentName);
    if (!promptName || !promptName.trim()) return;

    try {
      const res = await fetch(`/api/groups/${groupId}/update-name`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userCode: currentUser?.code,
          name: promptName.trim()
        })
      });
      const data = await res.json();
      if (res.ok) {
        alert("Группийн нэр солигдлоо.");
        setGroups(data.groups || []);
        fetchAdminData();
      } else {
        alert(data.error);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Re-assign main super admin of group
  const handleAssignGroupSuperAdmin = async (groupId: string) => {
    const targetCode = prompt("Шинэ Ерөнхий админы 8 оронтой кодыг оруулна уу:");
    if (!targetCode || !targetCode.trim()) return;

    try {
      const res = await fetch(`/api/groups/${groupId}/add-super-admin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userCode: currentUser?.code,
          targetUserCode: targetCode.trim()
        })
      });
      const data = await res.json();
      if (res.ok) {
        alert("Группийн Ерөнхий админ солигдлоо.");
        setGroups(data.groups || []);
        fetchAdminData();
      } else {
        alert(data.error);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Add group member
  const handleAddGroupMember = async (groupId: string) => {
    if (!targetMemberCode.trim()) {
      alert("Шинэ гишүүний кодыг оруулна уу.");
      return;
    }
    try {
      const res = await fetch(`/api/groups/${groupId}/add-member`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userCode: currentUser?.code,
          targetUserCode: targetMemberCode.trim(),
          role: targetMemberGroupRole
        })
      });
      const data = await res.json();
      if (res.ok) {
        alert("Группэд гишүүн амжилттай нэмэгдлээ.");
        setGroups(data.groups || []);
        setTargetMemberCode("");
        fetchAdminData();
      } else {
        alert(data.error);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Remove group member
  const handleRemoveGroupMember = async (groupId: string, targetCode: string) => {
    if (!confirm("Уг гишүүнийг группээс хасахдаа итгэлтэй байна уу?")) return;
    try {
      const res = await fetch(`/api/groups/${groupId}/remove-member`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userCode: currentUser?.code,
          targetUserCode: targetCode
        })
      });
      const data = await res.json();
      if (res.ok) {
        alert("Гишүүн группээс хасагдлаа.");
        setGroups(data.groups || []);
        fetchAdminData();
      } else {
        alert(data.error);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Save new salary rate configurations
  const handleSaveSalaryRates = async (rates: any) => {
    try {
      const res = await fetch("/api/admin/salary-rates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userCode: currentUser?.code,
          rates
        })
      });
      const data = await res.json();
      if (res.ok && data.salaryRates) {
        alert("Цалингийн тариф амжилттай хадгалагдлао.");
        setSalaryRates(data.salaryRates);
        fetchAdminData();
      } else {
        alert(data.error || "Хадгалахад алдаа гарлаа.");
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (currentUser) {
      fetchAdminData();
      fetchTrashBin();
    }
  }, [currentUser]);

  // Grant custom days or presets manually
  const handleGrantSubscription = async (targetUserCode: string, days: number, isUnlimited = false) => {
    try {
      const res = await fetch("/api/admin/grant-subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminCode: currentUser?.code,
          targetUserCode,
          days,
          isUnlimited,
        }),
      });
      if (res.ok) {
        alert("Унших эрх амжилттай сунгагдлаа!");
        fetchAdminData();
        onRefreshData();
      } else {
        const d = await res.json();
        alert(d.error);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Alter User Roles and limits
  const handleSaveUserModifications = async (
    targetUserCode: string,
    newRole: string,
    banState: boolean,
    dLimit?: number,
    addDev?: number,
    revokeSubscription?: boolean
  ) => {
    try {
      const res = await fetch("/api/admin/set-user-role", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminCode: currentUser?.code,
          targetUserCode,
          newRole,
          enableBanning: banState,
          devicesLimit: dLimit !== undefined ? dLimit : devicesLimit,
          additionalDevicesApproved: addDev !== undefined ? addDev : additionalApproved,
          revokeSubscription: !!revokeSubscription,
        }),
      });

      if (res.ok) {
        alert("Хэрэглэгчийн тохиргоог хадгаллаа.");
        setEditingUserCode(null);
        fetchAdminData();
        onRefreshData();
      } else {
        const d = await res.json();
        alert(d.error);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Delete user account from system
  const handleDeleteUser = async (targetUserCode: string, targetUserName: string) => {
    if (!confirm(`"${targetUserName}" хэрэглэгчийг системээс бүрмөсөн устгахдаа итгэлтэй байна уу?`)) {
      return;
    }
    try {
      const res = await fetch("/api/admin/delete-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminCode: currentUser?.code,
          targetUserCode,
        }),
      });

      if (res.ok) {
        alert("Хэрэглэгчийг амжилттай устгалаа.");
        setEditingUserCode(null);
        fetchAdminData();
        onRefreshData();
      } else {
        const d = await res.json();
        alert(d.error);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Transaction verification confirmation
  const handleApproveTx = async (txId: string) => {
    try {
      const res = await fetch("/api/admin/approve-transaction", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminCode: currentUser?.code, transactionId: txId }),
      });
      const d = await res.json();
      if (res.ok) {
        alert(d.msg || "Гүйлгээг амжилттай баталгаажууллаа.");
        fetchAdminData();
        onRefreshData();
      } else {
        alert(d.error);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeclineTx = async (txId: string) => {
    try {
      const res = await fetch("/api/admin/decline-transaction", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminCode: currentUser?.code, transactionId: txId }),
      });
      if (res.ok) {
        alert("Гүйлгээний хүсэлтийг цуцаллаа.");
        fetchAdminData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Update Standard Pricing limits (Admins + SuperAdmins)
  const handleUpdatePrices = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/admin/update-prices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminCode: currentUser?.code, prices: pricesInput }),
      });
      if (res.ok) {
        alert("Багцын үнийн өөрчлөлтийг хэрэгжүүллээ.");
        onRefreshData();
        fetchAdminData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Super Admin: Update bank information
  const handleUpdateBankDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/admin/update-bank-details", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminCode: currentUser?.code,
          accountNumber,
          accountName,
        }),
      });
      if (res.ok) {
        alert("Дансны мэдээллийг амжилттай солилоо.");
        onRefreshData();
        fetchAdminData();
      } else {
        const d = await res.json();
        alert(d.error);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Super Admin Rebranding & Site elements editor
  const handleUpdateSiteConfigs = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/admin/update-site-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminCode: currentUser?.code,
          name: siteName,
          description: siteDesc,
          primaryColor,
          accentColor: accentColorHex,
          requireSubscription,
          logoUrl,
          coverUrl,
        }),
      });
      if (res.ok) {
        alert("Платформын өнгө, нэр, загварыг шинэчиллээ.");
        onRefreshData();
        fetchAdminData();
      } else {
        const d = await res.json();
        alert(d.error);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const isSuperAdmin = currentUser?.role === "superadmin";

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20 gap-3 text-neutral-400">
        <div className="w-6 h-6 border-2 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
        <span>Админ өгөгдлийг ачаалж байна...</span>
      </div>
    );
  }

  const filteredUsers = users.filter(
    (u) =>
      u.code.includes(searchCode) ||
      u.name.toLowerCase().includes(searchCode.toLowerCase()) ||
      u.role.toLowerCase().includes(searchCode.toLowerCase())
  );

  return (
    <div className="space-y-8">
      {/* 1. Transaction Verifications Queue */}
      <section className="bg-neutral-900 border border-neutral-800 rounded-xl p-5 shadow-xl">
        <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-4">
          <PiggyBank className="w-5 h-5 text-amber-500 animate-bounce" /> Гүйлгээний Хяналтын Хэсэг ({queue.filter(q=>q.status==="pending").length})
        </h3>

        {queue.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left text-neutral-300">
              <thead className="text-[10px] uppercase font-bold text-neutral-500 bg-neutral-950/60 border-b border-neutral-800">
                <tr>
                  <th className="p-3">Хэрэглэгчийн 8 оронтой Код</th>
                  <th className="p-3">Сонгосон Багц</th>
                  <th className="p-3">Төлсөн Дүн</th>
                  <th className="p-3">Шилжүүлэгч нэр</th>
                  <th className="p-3">Илгээсэн суваг</th>
                  <th className="p-3">Бүртгүүлсэн огноо</th>
                  <th className="p-3">Төлөв</th>
                  <th className="p-3 text-right">Үйлдэл</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-950">
                {queue.map((tx) => (
                  <tr key={tx.id} className="hover:bg-neutral-955 bg-neutral-950/20">
                    <td className="p-3 font-mono font-bold text-amber-500 select-all">{tx.userCode}</td>
                    <td className="p-3 font-semibold text-neutral-100 uppercase">{tx.planId.replace("_", " ")}</td>
                    <td className="p-3 font-mono text-emerald-400 font-bold">{tx.amount.toLocaleString()}₮</td>
                    <td className="p-3 font-semibold text-neutral-200">{tx.senderName}</td>
                    <td className="p-3 text-neutral-400">{tx.bankAccount}</td>
                    <td className="p-3 text-neutral-500 font-mono">{new Date(tx.submittedAt).toLocaleTimeString()}</td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                          tx.status === "approved"
                            ? "bg-emerald-950/80 text-emerald-400 border border-emerald-500/20"
                            : tx.status === "declined"
                            ? "bg-rose-950/80 text-rose-400 border border-rose-500/20"
                            : "bg-amber-950/60 text-amber-400 border border-amber-500/20 animate-pulse"
                        }`}
                      >
                        {tx.status === "approved" ? "Баталгаажсан" : tx.status === "declined" ? "Цуцалсан" : "Хүлээгдэж буй"}
                      </span>
                    </td>
                    <td className="p-3 text-right space-x-1.5 shrink-0">
                      {tx.status === "pending" && (
                        <>
                          <button
                            onClick={() => handleApproveTx(tx.id)}
                            className="px-2 py-1 bg-emerald-500 hover:bg-emerald-600 text-neutral-950 font-bold rounded text-[10px] cursor-pointer"
                          >
                            Эрх нээх
                          </button>
                          <button
                            onClick={() => handleDeclineTx(tx.id)}
                            className="px-2 py-1 bg-neutral-800 hover:bg-neutral-700 text-rose-500 rounded text-[10px] cursor-pointer"
                          >
                            Цуцлах
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-neutral-500 italic text-center py-6 text-xs bg-neutral-950/20 rounded border border-neutral-900 border-dashed">
            Одоогоор хүлээгдэж буй гүйлгээ байхгүй байна.
          </div>
        )}
      </section>

      {/* 2. User Manager with 8-digit identification code */}
      <section className="bg-neutral-900 border border-neutral-800 rounded-xl p-5 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-amber-500" /> Нийт Хэрэглэгчдийг удирдах ({users.length})
          </h3>
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Код, нэр эсвэл эрхээр хайх..."
              value={searchCode}
              onChange={(e) => setSearchCode(e.target.value)}
              className="bg-neutral-950 border border-neutral-800 rounded pl-9 pr-3 py-1.5 text-xs text-neutral-200 focus:outline-none focus:border-amber-500 w-full sm:w-56"
            />
          </div>
        </div>

        <div className="space-y-3">
          {filteredUsers.map((user) => {
            const isEditing = editingUserCode === user.code;
            const remainsTime = (() => {
              if (user.role === "superadmin" || user.role === "admin" || user.role === "editor") return "Хязгааргүй (Ажилтан)";
              if (user.subscribedUntil === "infinite") return "Хязгааргүй эрх";
              if (!user.subscribedUntil) return "Эрхгүй";
              const diffMs = new Date(user.subscribedUntil).getTime() - new Date().getTime();
              if (diffMs <= 0) return "Эрх дууссан";
              const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
              return `${days} хоног үлдсэн`;
            })();

            return (
              <div
                key={user.code}
                className="bg-neutral-950 p-4 rounded-lg border border-neutral-850 flex flex-col md:flex-row md:items-center justify-between gap-4 transition hover:border-neutral-800"
              >
                <div className="flex items-center gap-3">
                  <img src={user.avatar} alt={user.name} className="w-10 h-10 rounded-full object-cover shrink-0" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-neutral-100">{user.name}</span>
                      <span
                        className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded uppercase ${
                          user.role === "superadmin"
                            ? "bg-amber-950 text-amber-400"
                            : user.role === "admin"
                            ? "bg-purple-950 text-purple-400"
                            : user.role === "editor"
                            ? "bg-blue-950 text-blue-400"
                            : "bg-neutral-900 text-neutral-400"
                        }`}
                      >
                        {user.role}
                      </span>
                      {user.isBlocked && (
                        <span className="text-[8px] bg-rose-950/80 border border-rose-500/20 text-rose-500 font-extrabold px-1.5 py-0.5 rounded tracking-wider">
                          ХААГДСАН
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-[10px] text-neutral-500 mt-1">
                      <span>Код: <b className="text-amber-500 select-all font-mono font-semibold">{user.code}</b></span>
                      <span>•</span>
                      <span>Эрх: <b className="text-neutral-300 font-semibold">{remainsTime}</b></span>
                      <span>•</span>
                      <span>Төхөөрөмж: <b className="text-neutral-300 font-semibold">{user.devices?.length || 0} / {user.devicesLimit + user.additionalDevicesApproved}</b></span>
                    </div>
                    {user.deletedDevices && user.deletedDevices.length > 0 && (
                      <div className="text-[10px] text-rose-400 mt-1.5 space-y-1 font-mono">
                        <div className="font-bold uppercase tracking-wider text-[9px] text-rose-500">🚫 УСТГАСАН ТӨХӨӨРӨМЖҮҮД (Super Admin зөвшөөрөл хэрэгтэй):</div>
                        {user.deletedDevices.map((d: string) => (
                          <div key={d} className="flex items-center gap-1.5">
                            <span>• {d}</span>
                            {isSuperAdmin && (
                              <button
                                onClick={async () => {
                                  if (confirm(`"${d}" төхөөрөмжнөөс дахин нэвтрэхийг зөвшөөрөх үү?`)) {
                                    try {
                                      const res = await fetch("/api/admin/approve-deleted-device", {
                                        method: "POST",
                                        headers: { "Content-Type": "application/json" },
                                        body: JSON.stringify({ adminCode: currentUser?.code, targetUserCode: user.code, deviceName: d }),
                                      });
                                      if (res.ok) {
                                        alert("Төхөөрөмжийг амжилттай сэргээн зөвшөөрлөө.");
                                        fetchAdminData();
                                        onRefreshData();
                                      } else {
                                        const errData = await res.json();
                                        alert(errData.error);
                                      }
                                    } catch (err) {
                                      console.error(err);
                                    }
                                  }
                                }}
                                className="text-[8px] bg-emerald-950 text-emerald-400 hover:bg-emerald-900 border border-emerald-800 px-1.5 py-0.5 rounded font-extrabold cursor-pointer transition-colors"
                              >
                                Сэргээх
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Submitting quick editing forms */}
                {isEditing ? (
                  <div className="bg-neutral-900 p-3 rounded border border-neutral-800 space-y-3 w-full md:max-w-md">
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="block text-[10px] text-neutral-400 uppercase font-semibold mb-1">Нийтлэх тушаал:</label>
                        <select
                          id={`select-role-${user.code}`}
                          defaultValue={user.role}
                          disabled={!isSuperAdmin && ["admin", "superadmin"].includes(user.role)}
                          className="w-full bg-neutral-950 border border-neutral-800 rounded px-2.5 py-1 text-xs text-neutral-200 focus:outline disabled:opacity-50"
                        >
                          <option value="user">Уншигч (User)</option>
                          <option value="editor">Эдитор / Оруулагч</option>
                          {isSuperAdmin && <option value="admin">Энгийн Админ</option>}
                          {isSuperAdmin && <option value="superadmin">Ерөнхий Админ (Super)</option>}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] text-neutral-400 uppercase font-semibold mb-1">Зөрчил / Хаах:</label>
                        <select
                          id={`select-ban-${user.code}`}
                          defaultValue={user.isBlocked ? "true" : "false"}
                          className="w-full bg-neutral-950 border border-neutral-800 rounded px-2.5 py-1 text-xs text-neutral-200"
                        >
                          <option value="false">Идэвхтэй (Хэвийн)</option>
                          <option value="true">Бүр мөсөн ХААХ</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="block text-[10px] text-neutral-400 uppercase font-semibold mb-1">Төхөөрөмжийн хязгаар:</label>
                        <input
                          type="number"
                          id={`select-devlimit-${user.code}`}
                          defaultValue={user.devicesLimit}
                          className="w-full bg-neutral-950 border border-neutral-800 rounded px-2.5 py-1 text-xs text-neutral-200"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-neutral-400 uppercase font-semibold mb-1">Зөвшөөрсөн нэмэлт утас:</label>
                        <input
                          type="number"
                          id={`select-adddev-${user.code}`}
                          defaultValue={user.additionalDevicesApproved}
                          className="w-full bg-neutral-950 border border-neutral-800 rounded px-2.5 py-1 text-xs text-neutral-200"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1.5 border-t border-neutral-900 mt-2">
                      <label className="flex items-center gap-1.5 text-[10px] text-rose-400 uppercase font-bold cursor-pointer hover:text-rose-300 select-none">
                        <input
                          type="checkbox"
                          id={`select-revoke-${user.code}`}
                          className="accent-rose-500 w-3.5 h-3.5 cursor-pointer rounded"
                        />
                        <span>Эрх устгах / цуцлах (Revoke Sub)</span>
                      </label>
                    </div>

                    <div className="flex justify-between items-center gap-2 text-xs pt-2.5 border-t border-neutral-800">
                      {currentUser?.code !== user.code && (isSuperAdmin || (currentUser?.role === "admin" && ["user", "editor"].includes(user.role))) ? (
                        <button
                          type="button"
                          onClick={() => handleDeleteUser(user.code, user.name)}
                          className="px-2.5 py-1 bg-rose-950 hover:bg-rose-900 border border-rose-800 text-rose-400 font-bold rounded cursor-pointer transition-colors"
                        >
                          Бүрмөсөн устгах
                        </button>
                      ) : (
                        <div></div>
                      )}
                      <div className="flex gap-2">
                        <button
                          onClick={() => setEditingUserCode(null)}
                          className="px-2.5 py-1 bg-neutral-850 hover:bg-neutral-800 rounded text-neutral-400 cursor-pointer"
                        >
                          Болих
                        </button>
                        <button
                          onClick={() => {
                            const r = (document.getElementById(`select-role-${user.code}`) as HTMLSelectElement).value;
                            const b = (document.getElementById(`select-ban-${user.code}`) as HTMLSelectElement).value === "true";
                            const dLimit = Number((document.getElementById(`select-devlimit-${user.code}`) as HTMLInputElement).value);
                            const addDev = Number((document.getElementById(`select-adddev-${user.code}`) as HTMLInputElement).value);
                            const revokeSub = (document.getElementById(`select-revoke-${user.code}`) as HTMLInputElement)?.checked || false;

                            setDevicesLimit(dLimit);
                            setAdditionalApproved(addDev);

                            handleSaveUserModifications(user.code, r, b, dLimit, addDev, revokeSub);
                          }}
                          className="px-3 py-1 bg-amber-500 hover:bg-amber-600 text-neutral-950 font-bold rounded cursor-pointer"
                        >
                          Хадгалах
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {/* Grant 1-30 Scrolling Days picker */}
                    <div className="flex items-center gap-1 rounded bg-neutral-900 border border-neutral-800 px-2 py-1">
                      <input
                        type="range"
                        min="1"
                        max="30"
                        id={`days-picker-${user.code}`}
                        defaultValue="7"
                        onChange={(e) => {
                          const lbl = document.getElementById(`days-label-${user.code}`);
                          if (lbl) lbl.innerText = `${e.target.value}х`;
                        }}
                        className="w-16 cursor-pointer accent-amber-500"
                      />
                      <span id={`days-label-${user.code}`} className="font-mono text-[10px] text-amber-500 font-bold shrink-0">7х</span>
                      <button
                        onClick={() => {
                          const rng = (document.getElementById(`days-picker-${user.code}`) as HTMLInputElement).value;
                          handleGrantSubscription(user.code, Number(rng));
                        }}
                        className="bg-amber-500 hover:bg-amber-600 text-neutral-950 text-[9px] font-bold py-0.5 px-1.5 rounded shrink-0 cursor-pointer"
                      >
                        Эрх өгөх
                      </button>
                    </div>

                    {/* Presets buttons */}
                    <button
                      onClick={() => handleGrantSubscription(user.code, 30)}
                      className="bg-neutral-900 border border-neutral-800 hover:border-amber-500/50 text-neutral-300 text-[10px] py-1 px-2 rounded cursor-pointer"
                    >
                      1 сар
                    </button>
                    <button
                      onClick={() => handleGrantSubscription(user.code, 180)}
                      className="bg-neutral-900 border border-neutral-800 hover:border-amber-500/50 text-neutral-300 text-[10px] py-1 px-2 rounded cursor-pointer"
                    >
                      6 сар
                    </button>
                    <button
                      onClick={() => handleGrantSubscription(user.code, 365)}
                      className="bg-neutral-900 border border-neutral-800 hover:border-amber-500/50 text-neutral-300 text-[10px] py-1 px-2 rounded cursor-pointer"
                    >
                      1 жил
                    </button>
                    <button
                      onClick={() => handleGrantSubscription(user.code, 0, true)}
                      className="bg-neutral-900 border border-neutral-800 hover:border-amber-500/50 text-neutral-300 text-[10px] py-1 px-2 rounded cursor-pointer"
                    >
                      Хязгааргүй
                    </button>

                    <button
                      onClick={() => {
                        setEditingUserCode(user.code);
                        setDevicesLimit(user.devicesLimit);
                        setAdditionalApproved(user.additionalDevicesApproved);
                      }}
                      className="p-1.5 bg-neutral-800 hover:bg-neutral-700 hover:text-white rounded text-neutral-300 text-[10px] font-bold cursor-pointer"
                    >
                      Засах
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Package Price Customizer (Any Admin can change prices!) */}
      <section className="bg-neutral-900 border border-neutral-800 rounded-xl p-5 shadow-xl">
        <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-2">
          <Settings2 className="w-5 h-5 text-amber-500" /> Багцын Үнийн Тохиргоо (Ажилчид засах эрхтэй)
        </h3>
        <p className="text-xs text-neutral-400 mb-4">
          Нийт багцуудын унших эрх сунгахад харагдах үнийн мэдээллүүдийг эндээс өөрчилнө.
        </p>

        <form onSubmit={handleUpdatePrices} className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Object.keys(pricesInput).map((key) => (
            <div key={key}>
              <label className="block text-[11px] text-neutral-400 font-semibold mb-1 uppercase">
                {key.replace("_", " ")}:
              </label>
              <div className="flex items-center bg-neutral-950 border border-neutral-805 rounded px-2 focus-within:border-amber-500">
                <input
                  type="number"
                  value={pricesInput[key]}
                  onChange={(e) => {
                    const price = Number(e.target.value);
                    setPricesInput((prev: any) => ({ ...prev, [key]: price }));
                  }}
                  className="w-full bg-transparent border-none text-xs text-neutral-100 py-1.5 outline-none font-mono"
                />
                <span className="text-[10px] text-neutral-500 shrink-0 font-bold ml-1">₮</span>
              </div>
            </div>
          ))}

          <div className="col-span-2 md:col-span-4 text-right pt-2">
            <button
              type="submit"
              className="py-1.5 px-6 bg-amber-500 hover:bg-amber-600 text-neutral-950 font-bold rounded text-xs cursor-pointer transition-all"
            >
              Үнэ өөрчлөх
            </button>
          </div>
        </form>
      </section>

      {/* 4. Super Admin Specific Site rebranding, configurations */}
      {isSuperAdmin && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Bank Accounts manager */}
          <section className="bg-neutral-900 border border-neutral-800 rounded-xl p-5 shadow-xl">
            <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-2">
              <PiggyBank className="w-5 h-5 text-amber-500" /> [Super Admin] Төлбөрийн Хүлээн авах Данс
            </h3>
            <p className="text-xs text-neutral-400 mb-4">
              Хэрэглэгчид унших эрх авах хэсэгт заагдах банкны дансны дугаар, эзэмшигчийг солих.
            </p>

            <form onSubmit={handleUpdateBankDetails} className="space-y-4 text-xs">
              <div>
                <label className="block text-neutral-400 mb-1">Дансны дугаар:</label>
                <input
                  type="text"
                  required
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-neutral-200 focus:outline-none focus:border-amber-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-neutral-400 mb-1">Хүлээн авагчийн Нэр:</label>
                <input
                  type="text"
                  required
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-neutral-200 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="text-right">
                <button
                  type="submit"
                  className="py-1.5 px-4 bg-amber-500 hover:bg-amber-600 text-neutral-950 font-bold rounded text-xs cursor-pointer"
                >
                  Дансны мэдээлэл хадгалах
                </button>
              </div>
            </form>
          </section>

          {/* Site-wide branding / copy rebranders */}
          <section className="bg-neutral-900 border border-neutral-800 rounded-xl p-5 shadow-xl">
            <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-2">
              <Palette className="w-5 h-5 text-amber-500" /> [Super Admin] Системийн Загвар, Үг өөрчлөх
            </h3>
            <p className="text-xs text-neutral-400 mb-4">
              Ситэ-ийн нэр, гарчиг, уриа үг, гүн улаан өнгийн код зэргийг хүссэнээрээ солих хэсэг.
            </p>

            <form onSubmit={handleUpdateSiteConfigs} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-400 mb-1">Сайтын нэр (Брэндинг):</label>
                  <input
                    type="text"
                    required
                    value={siteName}
                    onChange={(e) => setSiteName(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-neutral-200 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-neutral-400 mb-1">Сэдвийн Өнгө (Theme Color):</label>
                  <div className="flex items-center bg-neutral-950 border border-neutral-800 rounded px-2">
                    <input
                      type="color"
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="w-6 h-6 bg-transparent border-0 cursor-pointer shrink-0"
                    />
                    <input
                      type="text"
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="w-full bg-transparent border-none text-[11px] text-neutral-300 outline-none pl-2 py-2 font-mono"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-neutral-400 mb-1">Сайтын Тайлбар хамгаалах уриа үг:</label>
                <textarea
                  rows={2}
                  required
                  value={siteDesc}
                  onChange={(e) => setSiteDesc(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-neutral-200 focus:outline-none focus:border-amber-500 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-neutral-950/40 p-3 rounded-lg border border-neutral-850">
                <div>
                  <label className="block text-neutral-350 mb-1 font-bold">Сайтын Лого (Логоны линк):</label>
                  <input
                    type="text"
                    required
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    placeholder="Логоны зургийн URL оруулна уу"
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-neutral-200 focus:outline-none focus:border-amber-500 text-xs"
                  />
                  {logoUrl && (
                    <div className="mt-1.5 flex items-center gap-2">
                      <span className="text-neutral-500 text-[10px]">Логоны харагдац:</span>
                      <img src={logoUrl} alt="Logo Preview" referrerPolicy="no-referrer" className="w-8 h-8 rounded-full border border-neutral-800 object-cover bg-neutral-900" />
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-neutral-350 mb-1 font-bold">Сайтын Цонхны Нүүр (Зурагны линк):</label>
                  <input
                    type="text"
                    required
                    value={coverUrl}
                    onChange={(e) => setCoverUrl(e.target.value)}
                    placeholder="Нүүр/Баннер зургийн URL оруулна уу"
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-neutral-200 focus:outline-none focus:border-amber-500 text-xs"
                  />
                  {coverUrl && (
                    <div className="mt-1.5 flex items-center gap-2">
                      <span className="text-neutral-500 text-[10px]">Нүүр зурагны харагдац:</span>
                      <img src={coverUrl} alt="Cover Preview" referrerPolicy="no-referrer" className="w-16 h-8 rounded border border-neutral-800 object-cover bg-neutral-900" />
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-lg space-y-3">
                <span className="block text-neutral-200 font-extrabold uppercase tracking-wider text-[11px] text-amber-500">
                  📚 УНШИХ ЭРХИЙН ЕРӨНХИЙ ТОХИРГОО (SITE READING MODE)
                </span>
                <p className="text-neutral-400 text-[11px] leading-relaxed">
                  Ерөнхий админ сайтын нийт унших горимыг энд солино. "Үнэгүй унших боломжтой" болговол хэрэглэгчид бүлгүүдийг ямар ч саадгүй шууд үзэх ба сурталчилгаа эсвэл чөлөөт замаар унших боломжтой болно.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 pt-1">
                  <label className="flex items-center gap-2 text-neutral-300 font-medium cursor-pointer">
                    <input
                      type="radio"
                      name="siteReadSubMode"
                      checked={requireSubscription === true}
                      onChange={() => setRequireSubscription(true)}
                      className="accent-amber-500 w-4 h-4 cursor-pointer"
                    />
                    <span>Эрхтэйгээр унших шаардлагатай (Require Subscription)</span>
                  </label>
                  <label className="flex items-center gap-2 text-neutral-350 font-medium cursor-pointer">
                    <input
                      type="radio"
                      name="siteReadSubMode"
                      checked={requireSubscription === false}
                      onChange={() => setRequireSubscription(false)}
                      className="accent-amber-500 w-4 h-4 cursor-pointer"
                    />
                    <span className="text-emerald-400 font-bold">Эрхгүй унших боломжтой (Free Reading Mode)</span>
                  </label>
                </div>
              </div>

              <div className="text-right">
                <button
                  type="submit"
                  className="py-1.5 px-4 bg-amber-500 hover:bg-amber-600 text-neutral-950 font-bold rounded text-xs cursor-pointer"
                >
                  Загварын өөрчлөлтийг нийтлэх
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* --- HAMTYN AJILLAGAA (COLLABORATION GROUPS & STAFF SALARY AND PERFORMANCE TRACKING) --- */}
      <div className="space-y-8">
        
        {/* SECTION A: GROUP CREATION & MANAGEMENT (Visible to Site Super Admin or Group Super Admins) */}
        <section className="bg-neutral-900 border border-neutral-800 rounded-xl p-5 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 pb-3 border-b border-neutral-800">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <HeartHandshake className="w-5 h-5 text-amber-500 animate-pulse" /> 👥 Хамтын Ажиллагааны Баг, Группүүд (Groups & Teams)
              </h3>
              <p className="text-xs text-neutral-400 mt-1">
                Сайтад бусад баг, хамт олонтой нэгдэн хөгжүүлэх, манга болон бүлэг оруулах баг удирдлагын хэсэг.
              </p>
            </div>
          </div>

          {/* Group Creation (Site Super Admin only can create groups) */}
          {isSuperAdmin && (
            <div className="bg-neutral-950 p-4 rounded-xl border border-neutral-800 space-y-3 mb-6">
              <h4 className="text-xs font-extrabold text-amber-500 uppercase tracking-widest flex items-center gap-1">
                <Plus className="w-4 h-4 text-emerald-500" /> ШИНЭЭР ХАМТРАГЧ ГРУПП ҮҮСГЭХ
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block text-neutral-400 mb-1">Группийн Нэр:</label>
                  <input
                    type="text"
                    placeholder="Жишээ: FanSub Mongol"
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    className="w-full bg-neutral-900 border border-neutral-800 rounded px-2.5 py-1.5 text-neutral-200 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-neutral-400 mb-1">Группийн Ерөнхий админы 8 орон Код:</label>
                  <input
                    type="text"
                    maxLength={8}
                    placeholder="Жишээ: 48310934"
                    value={newGroupSuperAdminCode}
                    onChange={(e) => setNewGroupSuperAdminCode(e.target.value)}
                    className="w-full bg-neutral-900 border border-neutral-800 rounded px-2.5 py-1.5 text-neutral-200 focus:outline-none focus:border-amber-500 font-mono font-bold"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    onClick={handleCreateGroup}
                    className="w-full bg-amber-500 hover:bg-amber-600 text-neutral-950 font-bold py-1.5 rounded cursor-pointer transition text-xs"
                  >
                    Шинэ Групп Хамтрагч Нээх
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Groups List */}
          <div className="space-y-4">
            {groups.filter(g => isSuperAdmin || g.superAdminCode === currentUser?.code).length > 0 ? (
              groups.filter(g => isSuperAdmin || g.superAdminCode === currentUser?.code).map((g: any) => {
                const groupSuperAdmin = users.find(u => u.code === g.superAdminCode);
                
                return (
                  <div key={g.id} className="bg-neutral-950/40 p-4 rounded-xl border border-neutral-800 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-900 pb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-black text-neutral-100 uppercase tracking-wide">{g.name}</span>
                          <span className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
                            ID: {g.id}
                          </span>
                        </div>
                        <p className="text-[10px] text-neutral-400 mt-1">
                          Группийн үүсгэн байгуулагч: <b className="text-neutral-300">{groupSuperAdmin?.name || g.superAdminCode}</b> ({g.superAdminCode})
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        <button
                          onClick={() => handleRenameGroup(g.id, g.name)}
                          className="px-2 py-1 bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-white rounded text-[10px] border border-neutral-800 transition cursor-pointer"
                        >
                          Нэр өөрчлөх
                        </button>
                        {isSuperAdmin && (
                          <button
                            onClick={() => handleAssignGroupSuperAdmin(g.id)}
                            className="px-2 py-1 bg-amber-950 hover:bg-amber-900 text-amber-400 border border-amber-900 rounded text-[10px] cursor-pointer"
                          >
                            Ерөнхий Админ солих
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
                      {/* Left: Group Members */}
                      <div className="lg:col-span-7 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-extrabold text-neutral-400 uppercase tracking-widest block">
                            👥 БҮРЭЛДЭХҮҮН, ГИШҮҮД ({g.members?.length || 0})
                          </span>
                        </div>

                        {/* Add team member block */}
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 bg-neutral-900/40 p-2.5 rounded-lg border border-neutral-850">
                          <div className="sm:col-span-5">
                            <input
                              type="text"
                              maxLength={8}
                              placeholder="8 оронтой Код"
                              value={selectedGroupId === g.id ? targetMemberCode : ""}
                              onChange={(e) => {
                                setSelectedGroupId(g.id);
                                setTargetMemberCode(e.target.value);
                              }}
                              className="w-full bg-neutral-950 border border-neutral-800 rounded px-2 py-1 text-xs text-neutral-200 focus:outline-none focus:border-amber-500 font-mono"
                            />
                          </div>
                          <div className="sm:col-span-4">
                            <select
                              value={selectedGroupId === g.id ? targetMemberGroupRole : "editor"}
                              onChange={(e) => {
                                setSelectedGroupId(g.id);
                                setTargetMemberGroupRole(e.target.value as any);
                              }}
                              className="w-full bg-neutral-950 border border-neutral-800 rounded px-2 py-1 text-xs text-neutral-200 focus:outline-none focus:border-amber-500"
                            >
                              <option value="editor">Группийн Эдитор</option>
                              <option value="admin">Группийн Энгийн Админ</option>
                            </select>
                          </div>
                          <div className="sm:col-span-3">
                            <button
                              onClick={() => {
                                setSelectedGroupId(g.id);
                                handleAddGroupMember(g.id);
                              }}
                              className="w-full py-1 bg-emerald-500 hover:bg-emerald-600 text-neutral-950 font-bold rounded text-xs transition cursor-pointer"
                            >
                              Нэмэх
                            </button>
                          </div>
                        </div>

                        {/* Members list */}
                        {g.members && g.members.length > 0 ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
                            {g.members.map((mbr: any) => (
                              <div
                                key={mbr.userCode}
                                className="bg-neutral-900 border border-neutral-850 rounded-lg p-2.5 flex items-center justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <p className="font-bold text-neutral-200 truncate">{mbr.name}</p>
                                  <p className="text-[10px] font-mono text-neutral-500 leading-none mt-0.5">{mbr.userCode}</p>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span
                                    className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-tight ${
                                      mbr.role === "superadmin"
                                        ? "bg-rose-950/85 text-rose-400 border border-rose-500/10"
                                        : mbr.role === "admin"
                                        ? "bg-amber-950/85 text-amber-400 border border-amber-500/10"
                                        : "bg-neutral-950 text-neutral-400 border border-neutral-800"
                                    }`}
                                  >
                                    {mbr.role === "superadmin" ? "Ерөнхий Админ" : mbr.role === "admin" ? "Админ" : "Эдитор"}
                                  </span>
                                  {mbr.role !== "superadmin" && (
                                    <button
                                      onClick={() => handleRemoveGroupMember(g.id, mbr.userCode)}
                                      className="text-neutral-500 hover:text-rose-500 font-bold font-mono text-xs px-1 cursor-pointer transition"
                                      title="Устгах"
                                    >
                                      ×
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-[10px] text-neutral-600 italic">Группэд бүртгэлтэй гишүүн түүх байхгүй байна.</p>
                        )}
                      </div>

                      {/* Right: Group Content & Trace Tracker */}
                      <div className="lg:col-span-5 bg-neutral-900/30 p-3 rounded-lg border border-neutral-850 self-start text-[11px] text-neutral-400 space-y-2">
                        <span className="text-[10px] uppercase tracking-widest font-black text-neutral-400 block mb-1">
                          📊 УРАН БҮТЭЭЛИЙН ИДЭВХ, ОРУУЛАЛТ
                        </span>
                        <div className="flex items-center justify-between border-b border-neutral-900 pb-1.5">
                          <span>Нийт хуулагдсан Бүтээл (Manga):</span>
                          <b className="text-white font-mono">{g.uploadedMangas?.length || 0} вэбтүүн</b>
                        </div>
                        <div className="flex items-center justify-between border-b border-neutral-900 pb-1.5">
                          <span>Хариуцан нийтэлсэн Бүлэг (Chapter):</span>
                          <b className="text-white font-mono">{g.uploadedChapters?.length || 0} бүлэг</b>
                        </div>
                        <p className="text-[10px] text-neutral-500 italic leading-relaxed pt-1">
                          📋 Группийн доор бүртгэгдсэн гишүүд мөн шинэ manga оруулах, бусад манга дээр шинэ бүлэг нэмэх эрхтэй ба зөвхөн өөрсдийн оруулсан бүлгийг устгахыг систем зөвшөөрнө.
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-neutral-500 italic text-center py-8 text-xs bg-neutral-950/20 rounded-lg border border-neutral-900 border-dashed">
                Та ямар нэгэн группийн удирдлагад хуваарилагдаагүй байна эсвэл групп шинээр бүртгэгдээгүй байна.
              </div>
            )}
          </div>
        </section>

        {/* SECTION B: NATIONAL SALARY STANDARDS & CONFIGURATIONS (Visible only to Site Super Admin) */}
        {isSuperAdmin && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* 1. Global Salary Presets */}
            <section className="lg:col-span-4 bg-neutral-900 border border-neutral-800 rounded-xl p-5 shadow-xl flex flex-col justify-between">
              <div>
                <h3 className="text-md font-bold text-white flex items-center gap-1.5 mb-2">
                  <Coins className="w-5 h-5 text-amber-500" /> [Ерөнхий Админ] Тариф тохируулга
                </h3>
                <p className="text-[11px] text-neutral-400 mb-4 leading-relaxed">
                  Бүлэг оруулсан ажилтнуудын ажлын үнэлгээг энд засна. (Бүлэг тутамд бодогдох үнэлгээ - Төгрөгөөр).
                </p>

                <div className="space-y-3.5 text-xs text-neutral-300">
                  <div className="flex items-center justify-between gap-2">
                    <span>Орчуулга (Translation) бүлэгт:</span>
                    <div className="relative w-28">
                      <input
                        type="number"
                        value={salaryRates.translation}
                        onChange={(e) => setSalaryRates({ ...salaryRates, translation: Number(e.target.value) })}
                        className="w-full bg-neutral-950 border border-neutral-800 rounded px-2.5 py-1 text-right text-amber-500 font-bold font-mono focus:outline-none"
                      />
                      <span className="absolute right-1 top-1 text-[8px] text-neutral-500">₮</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span>Текстийн Хяналт (Edit) бүлэгт:</span>
                    <div className="relative w-28">
                      <input
                        type="number"
                        value={salaryRates.edit}
                        onChange={(e) => setSalaryRates({ ...salaryRates, edit: Number(e.target.value) })}
                        className="w-full bg-neutral-950 border border-neutral-800 rounded px-2.5 py-1 text-right text-amber-500 font-bold font-mono focus:outline-none"
                      />
                      <span className="absolute right-1 top-1 text-[8px] text-neutral-500">₮</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span>Зурган өрөлт (Typeset) бүлэгт:</span>
                    <div className="relative w-28">
                      <input
                        type="number"
                        value={salaryRates.typeset}
                        onChange={(e) => setSalaryRates({ ...salaryRates, typeset: Number(e.target.value) })}
                        className="w-full bg-neutral-950 border border-neutral-800 rounded px-2.5 py-1 text-right text-amber-500 font-bold font-mono focus:outline-none"
                      />
                      <span className="absolute right-1 top-1 text-[8px] text-neutral-500">₮</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span>Бүх үүргийг тугалсан (All):</span>
                    <div className="relative w-28">
                      <input
                        type="number"
                        value={salaryRates.all}
                        onChange={(e) => setSalaryRates({ ...salaryRates, all: Number(e.target.value) })}
                        className="w-full bg-neutral-950 border border-neutral-800 rounded px-2.5 py-1 text-right text-amber-500 font-bold font-mono focus:outline-none"
                      />
                      <span className="absolute right-1 top-1 text-[8px] text-neutral-500">₮</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-4 text-right">
                <button
                  type="button"
                  onClick={() => handleSaveSalaryRates(salaryRates)}
                  className="w-full py-2 bg-amber-500 hover:bg-amber-600 text-neutral-950 font-black rounded text-[11px] uppercase tracking-wider cursor-pointer font-sans"
                >
                  Тарифийн үнэлгээг Хадгалах
                </button>
              </div>
            </section>

            {/* 2. Automated Monthly Performance and Calculations Table */}
            <section className="lg:col-span-8 bg-neutral-900 border border-neutral-800 rounded-xl p-5 shadow-xl">
              <h3 className="text-md font-bold text-white flex items-center gap-1.5 mb-2">
                <Coins className="w-5 h-5 text-emerald-500" /> 📊 Бүлэг оруулсан хүмүүсийн ажлын хяналт & Цалин бодолт
              </h3>
              <p className="text-xs text-neutral-400 mb-4 leading-relaxed">
                Сонгогдож ажилласан бүлэг тутамд үндэслэн ажилтнуудын долоо хоног, сарын гүйцэтгэлийг систем автоматаар шүүж, цалинг гаргалаа.
              </p>

              <div className="overflow-x-auto min-h-40">
                <table className="w-full text-xs text-left text-neutral-300">
                  <thead className="text-[10px] uppercase font-bold text-neutral-500 bg-neutral-950/60 border-b border-neutral-800">
                    <tr>
                      <th className="p-2.5">Хамтрагчийн Нэр, Код</th>
                      <th className="p-2.5 text-center">Энэ 7 хоногт хийсэн</th>
                      <th className="p-2.5 text-center">Энэ Сард хийсэн</th>
                      <th className="p-2.5 text-right">Бодогдсон Сарны Цалин</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-950">
                    {(() => {
                      const now = new Date();
                      const currentYear = now.getFullYear();
                      const currentMonth = now.getMonth();
                      const sevenDaysAgo = new Date();
                      sevenDaysAgo.setDate(now.getDate() - 7);

                      const statsMap: Record<string, {
                        userCode: string;
                        name: string;
                        monthlyCount: Record<string, number>;
                        weeklyCount: Record<string, number>;
                        totalEarnings: number;
                      }> = {};

                      const resolveRoleKey = (r: string) => {
                        if (r === "translation" || r === "edit" || r === "typeset" || r === "all") return r;
                        return "translation";
                      };

                      mangas.forEach((m: any) => {
                        (m.chapters || []).forEach((ch: any) => {
                          const upDate = new Date(ch.uploadDate);
                          const isThisMonth = upDate.getFullYear() === currentYear && upDate.getMonth() === currentMonth;
                          const isThisWeek = upDate >= sevenDaysAgo && upDate <= now;

                          const contribs = ch.contributions || [];
                          contribs.forEach((cn: any) => {
                            const uCode = cn.userCode;
                            if (!statsMap[uCode]) {
                              statsMap[uCode] = {
                                userCode: uCode,
                                name: cn.name || "Гишүүн",
                                monthlyCount: { translation: 0, edit: 0, typeset: 0, all: 0 },
                                weeklyCount: { translation: 0, edit: 0, typeset: 0, all: 0 },
                                totalEarnings: 0
                              };
                            }

                            const roleKey = resolveRoleKey(cn.role);
                            if (isThisMonth) {
                              statsMap[uCode].monthlyCount[roleKey]++;
                            }
                            if (isThisWeek) {
                              statsMap[uCode].weeklyCount[roleKey]++;
                            }
                          });
                        });
                      });

                      // Compute earnings based on monthly counts
                      Object.values(statsMap).forEach((st: any) => {
                        const transEarnings = st.monthlyCount.translation * (salaryRates.translation || 5000);
                        const editEarnings = st.monthlyCount.edit * (salaryRates.edit || 3000);
                        const typesetEarnings = st.monthlyCount.typeset * (salaryRates.typeset || 2000);
                        const allEarnings = st.monthlyCount.all * (salaryRates.all || 9000);
                        st.totalEarnings = transEarnings + editEarnings + typesetEarnings + allEarnings;
                      });

                      const metrics = Object.values(statsMap);

                      return metrics.length > 0 ? (
                        metrics.map((st) => (
                          <tr key={st.userCode} className="hover:bg-neutral-950/40 bg-neutral-950/10">
                            <td className="p-2.5">
                              <span className="font-bold text-neutral-100 block">{st.name}</span>
                              <span className="font-mono text-[9px] text-amber-500 select-all">{st.userCode}</span>
                            </td>
                            <td className="p-2.5 text-center font-mono text-neutral-400">
                              <div className="flex items-center justify-center gap-1.5 flex-wrap">
                                <span className="bg-neutral-950 text-neutral-300 px-1.5 py-0.5 rounded text-[9px]" title="Орчуулга">O:{st.weeklyCount.translation}</span>
                                <span className="bg-neutral-950 text-neutral-300 px-1.5 py-0.5 rounded text-[9px]" title="Эдит">Э:{st.weeklyCount.edit}</span>
                                <span className="bg-neutral-950 text-neutral-300 px-1.5 py-0.5 rounded text-[9px]" title="Өрөлт">Ө:{st.weeklyCount.typeset}</span>
                                <span className="bg-neutral-950 text-neutral-300 px-1.5 py-0.5 rounded text-[9px]" title="Бүгд">Б:{st.weeklyCount.all}</span>
                              </div>
                            </td>
                            <td className="p-2.5 text-center font-mono text-neutral-450">
                              <div className="flex items-center justify-center gap-1 flex-wrap">
                                <span className="bg-amber-950/40 text-amber-400 px-1.5 py-0.2 rounded text-[10px]" title="Орчуулга">Орчуулга: {st.monthlyCount.translation}</span>
                                <span className="bg-emerald-950/40 text-emerald-450 px-1.5 py-0.2 rounded text-[10px]" title="Эдит">Эдит: {st.monthlyCount.edit}</span>
                                <span className="bg-rose-950/40 text-rose-450 px-1.5 py-0.2 rounded text-[10px]" title="Өрөлт">Өрөлт: {st.monthlyCount.typeset}</span>
                                <span className="bg-neutral-950 text-white px-1.5 py-0.2 rounded text-[10px]" title="Бүгд">Бүгдийг: {st.monthlyCount.all}</span>
                              </div>
                            </td>
                            <td className="p-2.5 text-right">
                              <span className="font-bold font-mono text-emerald-400 text-sm select-all">
                                {st.totalEarnings.toLocaleString()}₮
                              </span>
                              <span className="text-[8px] bg-emerald-950/30 text-emerald-500 border border-emerald-500/15 py-0.2 px-1 rounded block w-max ml-auto mt-0.5 font-bold uppercase tracking-wider">
                                Төлөхөд бэлэн
                              </span>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={4} className="text-center italic py-8 text-neutral-600">
                            Энэ сард одоогоор ямар нэгэн багийн гишүүд тэмдэглэгдсэн бүлэг нийтлэгдээгүй байна.
                          </td>
                        </tr>
                      );
                    })()}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </div>

      {/* 5. TS-Style Trash Bin Management Component */}
      <section className="bg-neutral-900 border border-neutral-800 rounded-xl p-5 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 pb-3 border-b border-neutral-800">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-rose-500" /> 🗑️ Хогийн сав (Trash Bin)
            </h3>
            <p className="text-xs text-neutral-400 mt-1">
              Устгагдсан манга болон бүлгүүд энд хадгалагдана. Хэрэгтэй үед сэргээж, эсвэл Ерөнхий админ бүрмөсөн устгаж болно.
            </p>
          </div>
          {currentUser?.role === "superadmin" && (trashBin.mangas.length > 0 || trashBin.chapters.length > 0) && (
            <button
              onClick={handleClearTrash}
              className="px-3 py-1.5 bg-rose-950 hover:bg-rose-900 text-rose-400 text-xs font-bold rounded-lg border border-rose-900 cursor-pointer transition flex items-center gap-1"
            >
              <Trash2 className="w-4 h-4" /> Хогийн савыг бүрэн хоослох
            </button>
          )}
        </div>

        {trashLoading ? (
          <div className="text-neutral-500 text-xs italic text-center py-6">Уншиж байна...</div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 text-xs">
            {/* Mangas Trash Column */}
            <div className="space-y-3 bg-neutral-950/30 p-4 rounded-xl border border-neutral-850">
              <h4 className="text-sm font-extrabold text-amber-500 uppercase tracking-widest flex items-center justify-between col-span-2">
                <span>📚 Устгагдсан Манганууд ({trashBin.mangas.length})</span>
              </h4>
              {trashBin.mangas.length > 0 ? (
                <div className="space-y-3.5 max-h-80 overflow-y-auto pr-1">
                  {trashBin.mangas.map((item) => (
                    <div key={item.manga.id} className="flex gap-3 bg-neutral-950 p-3 rounded-lg border border-neutral-850">
                      <img src={item.manga.coverUrl} alt="Cover" referrerPolicy="no-referrer" className="w-12 h-16 rounded object-cover border border-neutral-800 shrink-0 bg-neutral-900" />
                      <div className="flex-1 space-y-1 min-w-0">
                        <p className="font-bold text-neutral-100 truncate">{item.manga.title}</p>
                        <p className="text-neutral-400 text-[10px] italic">Зохиолч: {item.manga.author}</p>
                        <div className="text-[9px] text-neutral-500 space-y-0.5">
                          <p>Устгасан огноо: {new Date(item.deletedAt).toLocaleString()}</p>
                          <p>Устгасан хүн: <span className="text-neutral-300 font-bold">{item.deletedBy}</span></p>
                        </div>
                        <div className="flex gap-2 pt-1.5">
                          <button
                            onClick={() => handleRestoreTrash("manga", item.manga.id)}
                            className="bg-emerald-950 hover:bg-emerald-900 text-emerald-400 border border-emerald-900 text-[10px] px-2.5 py-1 rounded font-bold cursor-pointer transition"
                          >
                            Сэргээх
                          </button>
                          {currentUser?.role === "superadmin" && (
                            <button
                              onClick={() => handlePermanentDeleteTrash("manga", item.manga.id)}
                              className="bg-rose-950 hover:bg-rose-900 text-rose-400 border border-rose-900 text-[10px] px-2.5 py-1 rounded font-bold cursor-pointer transition"
                            >
                              Бүрмөсөн устгах
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-neutral-500 italic bg-neutral-950/10 rounded-lg border border-neutral-850 border-dashed">
                  Устгагдсан манга байхгүй байна.
                </div>
              )}
            </div>

            {/* Chapters Trash Column */}
            <div className="space-y-3 bg-neutral-950/30 p-4 rounded-xl border border-neutral-850">
              <h4 className="text-sm font-extrabold text-amber-500 uppercase tracking-widest flex items-center justify-between col-span-2">
                <span>📖 Устгагдсан Бүлгүүд ({trashBin.chapters.length})</span>
              </h4>
              {trashBin.chapters.length > 0 ? (
                <div className="space-y-3.5 max-h-80 overflow-y-auto pr-1">
                  {trashBin.chapters.map((item) => (
                    <div key={item.chapter.id} className="bg-neutral-950 p-3 rounded-lg border border-neutral-850 space-y-1.5">
                      <div className="flex justify-between items-start gap-2">
                        <div className="min-w-0">
                          <p className="font-bold text-neutral-100 truncate">{item.chapter.title}</p>
                          <p className="text-[10px] text-neutral-400">Манга: <span className="font-bold text-neutral-300">{item.mangaTitle}</span></p>
                        </div>
                        <span className="text-[9px] bg-neutral-900 px-1.5 py-0.5 rounded font-mono text-neutral-400 border border-neutral-800">
                          {item.chapter.pages?.length || 0} хуудас
                        </span>
                      </div>
                      <div className="text-[9px] text-neutral-500 space-y-0.5 border-t border-neutral-900/40 pt-1.5">
                        <p>Устгасан огноо: {new Date(item.deletedAt).toLocaleString()}</p>
                        <p>Устгасан хүн: <span className="text-neutral-300 font-bold">{item.deletedBy}</span></p>
                      </div>
                      <div className="flex gap-2 pt-1 border-t border-neutral-900/20">
                        <button
                          onClick={() => handleRestoreTrash("chapter", item.chapter.id)}
                          className="bg-emerald-950 hover:bg-emerald-900 text-emerald-400 border border-emerald-900 text-[10px] px-2.5 py-1 rounded font-bold cursor-pointer transition"
                        >
                          Сэргээх
                        </button>
                        {currentUser?.role === "superadmin" && (
                          <button
                            onClick={() => handlePermanentDeleteTrash("chapter", item.chapter.id)}
                            className="bg-rose-950 hover:bg-rose-900 text-rose-400 border border-rose-900 text-[10px] px-2.5 py-1 rounded font-bold cursor-pointer transition"
                          >
                            Бүрмөсөн устгах
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-neutral-500 italic bg-neutral-950/10 rounded-lg border border-neutral-850 border-dashed">
                  Устгагдсан бүлэг байхгүй байна.
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
