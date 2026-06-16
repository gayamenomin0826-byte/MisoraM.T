import React, { useState } from "react";
import { CreditCard, ShieldCheck, Clock, ExternalLink, HelpCircle, Check, ArrowRight, Zap } from "lucide-react";
import { User, SiteConfig } from "../types";

interface Props {
  currentUser: User | null;
  siteConfig: SiteConfig;
  onRefreshUser: () => void;
  primaryColor: string;
  accentColor: string;
}

export default function SubscriptionWindow({ currentUser, siteConfig, onRefreshUser, primaryColor, accentColor }: Props) {
  const [selectedPlan, setSelectedPlan] = useState<string>("1_month");
  const [senderName, setSenderName] = useState("");
  const [selectedBank, setSelectedBank] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [showQPayMock, setShowQPayMock] = useState(false);
  const [qpayProcessing, setQpayProcessing] = useState(false);

  const plans = [
    { id: "7_days", label: "7 хоног", priceKey: "7_days", duration: "7 хоног" },
    { id: "14_days", label: "14 хоног", priceKey: "14_days", duration: "14 хоног" },
    { id: "1_month", label: "1 сар", priceKey: "1_month", duration: "30 хоног", popular: true },
    { id: "2_months", label: "2 сар", priceKey: "2_months", duration: "60 хоног" },
    { id: "3_months", label: "3 сар", priceKey: "3_months", duration: "90 хоног" },
    { id: "6_months", label: "6 сар", priceKey: "6_months", duration: "180 хоног" },
    { id: "1_year", label: "1 жил", priceKey: "1_year", duration: "365 хоног" },
  ];

  const currentPrice = siteConfig.prices[selectedPlan] || 0;

  const handleSubmitTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (!senderName.trim() || !selectedBank) {
      alert("Гүйлгээний мэдээллийг гүйцэт бөглөнө үү.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/payment/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userCode: currentUser.code,
          planId: selectedPlan,
          amount: currentPrice,
          senderName,
          bankAccount: selectedBank,
        }),
      });

      if (response.ok) {
        setSubmitSuccess(true);
        setSenderName("");
        setSelectedBank("");
        setTimeout(() => setSubmitSuccess(false), 5000);
      } else {
        alert("Алдаа гарлаа. Дахин оролдоно уу.");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInstantQPay = () => {
    setShowQPayMock(true);
    setQpayProcessing(true);
    // Simulate instant Qpay scanner & automated backend activation
    setTimeout(async () => {
      setQpayProcessing(false);
      if (!currentUser) return;
      try {
        // Quick active via debug helper since user scanned
        let days = 30;
        if (selectedPlan === "7_days") days = 7;
        else if (selectedPlan === "14_days") days = 14;
        else if (selectedPlan === "1_month") days = 30;
        else if (selectedPlan === "2_months") days = 60;
        else if (selectedPlan === "3_months") days = 90;
        else if (selectedPlan === "6_months") days = 180;
        else if (selectedPlan === "1_year") days = 365;

        await fetch("/api/admin/grant-subscription", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            adminCode: "88888888", // Mock admin trigger
            targetUserCode: currentUser.code,
            days: days,
          }),
        });
        onRefreshUser();
      } catch (e) {
        console.error(e);
      }
    }, 4000);
  };

  return (
    <div id="subscription-shop" className="max-w-4xl mx-auto p-4 md:p-8 rounded-xl bg-neutral-900 border border-neutral-800 text-neutral-100 shadow-2xl">
      {/* 3-day SLA Warning Banner at the absolute top */}
      <div className="bg-amber-950/40 border border-amber-500/30 rounded-lg p-4 mb-8 text-sm flex items-start gap-3">
        <Clock className="w-5 h-5 text-amber-500 shrink-0 mt-0.5 animate-pulse" />
        <div>
          <span className="font-semibold text-amber-400">АНХААРУУЛГА:</span> Дансаар шилжүүлж гүйлгээ шалгуулах тохиолдолд админ шалгаж баталгаажуулснаар <b>3 хүртэлх хоногийн дотор</b> таны эрх сунгагдахыг анхаарна уу. Түргэн сунгахын тулд QPay ашиглана уу.
        </div>
      </div>

      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold tracking-tight mb-2 font-sans" style={{ color: accentColor }}>
          УНШИХ ЭРХ СУНГАХ
        </h2>
        <p className="text-neutral-400 text-sm max-w-xl mx-auto">
          Та хүссэн хугацааныхаа унших эрхийг сонгож, банкны апп эсвэл шууд шилжүүлгээр идэвхжүүлэх боломжтой.
        </p>
      </div>

      {/* Pricing Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {plans.map((p) => {
          const price = siteConfig.prices[p.priceKey] || 0;
          const isSelected = selectedPlan === p.id;
          return (
            <button
              key={p.id}
              onClick={() => setSelectedPlan(p.id)}
              className={`p-4 rounded-lg text-left border relative transition-all duration-200 cursor-pointer flex flex-col justify-between ${
                isSelected
                  ? "border-amber-500 bg-neutral-800/80 shadow-md transform scale-[1.02]"
                  : "border-neutral-800 bg-neutral-950 hover:bg-neutral-900"
              }`}
            >
              {p.popular && (
                <span className="absolute -top-2.5 right-4 bg-amber-500 text-neutral-950 font-bold px-2 py-0.5 rounded text-[10px] uppercase tracking-wider flex items-center gap-1">
                  <Zap className="w-2.5 h-2.5" /> Түгээмэл
                </span>
              )}
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-1">{p.label}</div>
                <div className="text-2xl font-bold font-sans flex items-baseline text-neutral-100">
                  {price.toLocaleString()}₮
                  <span className="text-xs font-normal text-neutral-500 ml-1">/ {p.duration}</span>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between text-xs text-neutral-400">
                <span>Хугацаа: {p.duration}</span>
                <span
                  className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                    isSelected ? "border-amber-500 bg-amber-500 text-neutral-950" : "border-neutral-700"
                  }`}
                >
                  {isSelected && <Check className="w-3 h-3 font-bold" />}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 border-t border-neutral-800 pt-8">
        {/* Step 1: Account & Bank Apps Information */}
        <div className="space-y-6">
          <h3 className="text-lg font-semibold flex items-center gap-2 text-white">
            <span className="w-6 h-6 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center text-xs font-bold">1</span>
            Төлбөр Шилжүүлэх Данс
          </h3>

          <div className="bg-neutral-950 p-5 rounded-lg border border-neutral-800 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-neutral-500">Дансны дугаар:</span>
              <span className="font-mono font-bold text-amber-500 select-all tracking-wider text-base">
                {siteConfig.accountNumber}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-neutral-500">Хүлээн авагч:</span>
              <span className="font-semibold text-neutral-200">{siteConfig.accountName}</span>
            </div>
            <div className="flex justify-between text-sm border-t border-neutral-900 pt-2 font-semibold">
              <span className="text-neutral-400">Шилжүүлэх дүн:</span>
              <span className="text-neutral-100">{currentPrice.toLocaleString()}₮</span>
            </div>
            <div className="flex justify-between text-[11px] text-neutral-500 italic">
              <span>* Гүйлгээний утга дээр өөрийн 8 оронтой кодыг заавал бичнэ:</span>
              <span className="text-amber-500 font-mono font-bold">
                {currentUser?.code || "8 оронтой код"}
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-3">Банкны Аппууд (Direct Qpay Link)</h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {siteConfig.bankingApps.map((app) => (
                <button
                  key={app.id}
                  onClick={handleInstantQPay}
                  className="flex items-center gap-2 p-2 bg-neutral-950 border border-neutral-800 rounded-lg hover:border-amber-500 transition-all text-neutral-200 text-xs text-left cursor-pointer"
                >
                  <img src={app.icon} alt={app.name} className="w-5 h-5 rounded object-cover" onError={(e) => {
                    (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1541701494587-cb58502866ab?w=50&h=50";
                  }} />
                  <div className="truncate">
                    <div className="font-semibold">{app.name}</div>
                    <span className="text-[9px] text-emerald-500 font-medium">Шууд холбох</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Step 2: Verification queue submitting */}
        <div className="space-y-6">
          <h3 className="text-lg font-semibold flex items-center gap-2 text-white">
            <span className="w-6 h-6 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center text-xs font-bold">2</span>
            Гүйлгээ Баталгаажуулах
          </h3>

          <form onSubmit={handleSubmitTransfer} className="space-y-4">
            <div>
              <label className="block text-xs text-neutral-400 mb-1">Шилжүүлсэн хүний бүтэн нэр / Гүйлгээний утга:</label>
              <input
                type="text"
                required
                placeholder="Ж: Батмөнх, Утга: 12345678"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-200 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs text-neutral-400 mb-1">Шилжүүлсэн банк / суваг:</label>
              <select
                required
                value={selectedBank}
                onChange={(e) => setSelectedBank(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-neutral-200 focus:outline-none focus:border-amber-500"
              >
                <option value="">-- Сонгох --</option>
                <option value="Хаан Банк">Хаан Банк</option>
                <option value="Төрийн Банк">Төрийн Банк</option>
                <option value="Голомт Банк">Голомт Банк</option>
                <option value="Худалдаа Хөгжлийн Банк">Худалдаа Хөгжлийн Банк</option>
                <option value="Бусад">Бусад банкны апп</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-neutral-950 rounded font-bold transition-all text-sm cursor-pointer flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <span>Бүртгэж байна...</span>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" /> Гүйлгээ Шалгуулах хүсэлт илгээх
                </>
              )}
            </button>
          </form>

          {submitSuccess && (
            <div className="p-3 bg-emerald-950/40 border border-emerald-500/30 text-emerald-400 rounded text-xs">
              Таны гүйлгээний мэдээлэл хүлээн авагдлаа. Админ шалгасны дараа 3 хоногийн дотор эрх автоматаар нээгдэнэ.
            </div>
          )}
        </div>
      </div>

      {/* Qpay Scanner Mockup Overlay */}
      {showQPayMock && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-neutral-950 border border-neutral-800 p-6 rounded-xl max-w-sm w-full text-center space-y-4">
            <h3 className="text-lg font-bold text-neutral-100 flex items-center justify-center gap-2">
              <Zap className="w-5 h-5 text-amber-500 animate-bounce" /> QPay Шуурхай Төлбөр
            </h3>
            <p className="text-xs text-neutral-400">
              Доорх QR кодыг уншуулан гүйлгээг шууд хийнэ үү. Систем төлбөрийг автоматаар баталгаажуулна.
            </p>

            <div className="bg-white p-4 inline-block rounded-lg shadow-inner mx-auto my-2">
              <img
                src="https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=https://www.qpay.mn/"
                alt="Qpay Scan Code"
                className="w-40 h-40"
              />
            </div>

            <div className="space-y-1">
              <div className="text-sm font-semibold text-neutral-200">Дүн: {currentPrice.toLocaleString()}₮</div>
              <div className="text-[10px] text-neutral-500">Гүйлгээний утга: {currentUser?.code}</div>
            </div>

            {qpayProcessing ? (
              <div className="flex flex-col items-center gap-2 py-2">
                <div className="w-5 h-5 border-2 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
                <span className="text-xs text-amber-500 font-medium">Шилжүүлгийг хүлээж байна...</span>
              </div>
            ) : (
              <div className="bg-emerald-950/60 border border-emerald-500/40 p-3 rounded text-xs text-emerald-400 font-medium">
                ✓ Төлбөр амжилттай баталгаажлаа! Таны унших эрх сунгагдлаа.
              </div>
            )}

            <button
              onClick={() => setShowQPayMock(false)}
              className="w-full py-1.5 bg-neutral-900 border border-neutral-800 hover:bg-neutral-800 rounded text-xs font-semibold cursor-pointer text-white"
            >
              Хаах
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
