"use client";

import React, { useEffect, useMemo, useState } from "react";

type RiskLevel = "LOW" | "MEDIUM" | "HIGH";
type VisitStatus = "SCHEDULED" | "CONFIRMED" | "CANCELLED";
type ViewFilter = "ALL" | "HIGH" | "CONFIRMED";

interface Visit {
  id: string;
  time: string;
  patient: string;
  phone: string;
  department: string;
  doctor: string;
  fee: number;
  leadDays: number;
  smsConfirmed: boolean;
  pastNoShows: number;
  riskScore: number;
  riskLevel: RiskLevel;
  factors: string[];
  status: VisitStatus;
  replacedBy?: string;
}

interface WaitlistEntry {
  id: string;
  patient: string;
  phone: string;
  department: string;
  fee: number;
  match: number;
  note: string;
}

interface MessageItem {
  id: string;
  role: "user" | "assistant";
  text: string;
  source?: string;
}

function evaluateRisk(
  leadDays: number,
  smsConfirmed: boolean,
  pastNoShows: number
): {
  riskScore: number;
  riskLevel: RiskLevel;
  factors: string[];
} {
  let score = 10;
  const factors: string[] = [];

  if (leadDays >= 14) {
    score += 30;
    factors.push(`წინასწარ ${leadDays} დღით ადრე`);
  } else if (leadDays >= 7) {
    score += 12;
    factors.push(`${leadDays} დღის ვადა`);
  }

  if (!smsConfirmed) {
    score += 20;
    factors.push("SMS დაუდასტურებელია");
  } else {
    score -= 12;
  }

  if (pastNoShows > 0) {
    score += pastNoShows * 22;
    factors.push(`წინა გაცდენა: ${pastNoShows}`);
  }

  if (factors.length === 0) {
    factors.push("დადასტურებული SMS • სტაბილური ისტორია");
  }

  const riskScore = Math.max(5, Math.min(96, Math.round(score)));
  const riskLevel: RiskLevel =
    riskScore >= 65 ? "HIGH" : riskScore >= 35 ? "MEDIUM" : "LOW";

  return { riskScore, riskLevel, factors };
}

const DEFAULT_VISITS: Visit[] = [
  {
    id: "v-1",
    time: "10:00",
    patient: "ნინო ბერიძე",
    phone: "+995 599 14 28 90",
    department: "კარდიოლოგია",
    doctor: "დრ. ლევან მაისურაძე",
    fee: 95,
    leadDays: 22,
    smsConfirmed: false,
    pastNoShows: 2,
    ...evaluateRisk(22, false, 2),
    status: "SCHEDULED",
  },
  {
    id: "v-2",
    time: "11:00",
    patient: "გიორგი კაპანაძე",
    phone: "+995 577 41 09 32",
    department: "თერაპია",
    doctor: "დრ. ეკა ხუციშვილი",
    fee: 70,
    leadDays: 3,
    smsConfirmed: true,
    pastNoShows: 0,
    ...evaluateRisk(3, true, 0),
    status: "CONFIRMED",
  },
  {
    id: "v-3",
    time: "12:30",
    patient: "მარიამ ლომიძე",
    phone: "+995 555 83 11 47",
    department: "ენდოკრინოლოგია",
    doctor: "დრ. ნათია ჯავახიშვილი",
    fee: 85,
    leadDays: 16,
    smsConfirmed: false,
    pastNoShows: 1,
    ...evaluateRisk(16, false, 1),
    status: "SCHEDULED",
  },
  {
    id: "v-4",
    time: "14:00",
    patient: "დავით მელაძე",
    phone: "+995 591 62 74 05",
    department: "ნევროლოგია",
    doctor: "დრ. გიორგი გოგიჩაიშვილი",
    fee: 90,
    leadDays: 6,
    smsConfirmed: true,
    pastNoShows: 1,
    ...evaluateRisk(6, true, 1),
    status: "CONFIRMED",
  },
];

const DEFAULT_WAITLIST: WaitlistEntry[] = [
  {
    id: "w-1",
    patient: "თამარ გელაშვილი",
    phone: "+995 595 30 12 88",
    department: "კარდიოლოგია",
    fee: 95,
    match: 98,
    note: "მზადაა 20 წუთში მოსვლაზე",
  },
  {
    id: "w-2",
    patient: "ლუკა სანიკიძე",
    phone: "+995 551 77 49 10",
    department: "ენდოკრინოლოგია",
    fee: 85,
    match: 94,
    note: "ელოდება დღევანდელ თავისუფალ დროს",
  },
  {
    id: "w-3",
    patient: "ქეთევან წერეთელი",
    phone: "+995 568 92 04 61",
    department: "თერაპია",
    fee: 70,
    match: 89,
    note: "განმეორებითი ვიზიტი",
  },
];

const QUICK_CHIPS = [
  "შეაჯამე მაღალი რისკის ვიზიტები",
  "რომელ პაციენტს სჭირდება SMS ახლა?",
  "როგორ გავზარდოთ დაცული შემოსავალი?",
];

export default function Page() {
  const [userEmail, setUserEmail] = useState<string>("");
  const [emailInput, setEmailInput] = useState<string>("");
  const [passwordInput, setPasswordInput] = useState<string>("");
  const [authError, setAuthError] = useState<string>("");
  const [ready, setReady] = useState<boolean>(false);

  const [visits, setVisits] = useState<Visit[]>(DEFAULT_VISITS);
  const [waitlist, setWaitlist] = useState<WaitlistEntry[]>(DEFAULT_WAITLIST);
  const [protectedRevenue, setProtectedRevenue] = useState<number>(0);
  const [filter, setFilter] = useState<ViewFilter>("ALL");
  const [logs, setLogs] = useState<string[]>([]);
  const [openLogs, setOpenLogs] = useState<boolean>(false);

  const [addFormOpen, setAddFormOpen] = useState<boolean>(false);
  const [patientName, setPatientName] = useState<string>("");
  const [phone, setPhone] = useState<string>("+995 599 00 00 00");
  const [time, setTime] = useState<string>("15:30");
  const [department, setDepartment] = useState<string>("კარდიოლოგია");
  const [doctor, setDoctor] = useState<string>("დრ. ლევან მაისურაძე");
  const [fee, setFee] = useState<number>(95);
  const [leadDays, setLeadDays] = useState<number>(14);
  const [pastNoShows, setPastNoShows] = useState<number>(0);
  const [smsConfirmed, setSmsConfirmed] = useState<boolean>(false);
  const [addedBanner, setAddedBanner] = useState<string>("");

  const [aiOpen, setAiOpen] = useState<boolean>(false);
  const [chatInput, setChatInput] = useState<string>("");
  const [messages, setMessages] = useState<MessageItem[]>([
    {
      id: "m-0",
      role: "assistant",
      text: "გამარჯობა! ვარ ClinicFlow AI კოორდინატორი. დამისვით კითხვა დღევანდელ ვიზიტებზე, No-Show რისკებზე ან დააჭირეთ „AI SMS შეხსენება“-ს.",
      source: "GEMINI_AI",
    },
  ]);
  const [loadingAi, setLoadingAi] = useState<boolean>(false);

  useEffect(() => {
    const saved = window.localStorage.getItem("clinicflow_email");
    if (saved) setUserEmail(saved);
    setReady(true);
  }, []);

  function signInWithEmail(e: React.FormEvent) {
    e.preventDefault();
    const email = emailInput.trim().toLowerCase();
    if (!email.includes("@") || !email.includes(".")) {
      setAuthError("შეიყვანეთ სწორი ელფოსტის მისამართი.");
      return;
    }
    if (passwordInput.trim().length < 4) {
      setAuthError("პაროლი უნდა შეიცავდეს მინიმუმ 4 სიმბოლოს.");
      return;
    }
    setAuthError("");
    window.localStorage.setItem("clinicflow_email", email);
    setUserEmail(email);
  }

  function quickDemoLogin() {
    const demo = "coordinator@clinicflow.ge";
    setAuthError("");
    window.localStorage.setItem("clinicflow_email", demo);
    setUserEmail(demo);
  }

  function signOut() {
    window.localStorage.removeItem("clinicflow_email");
    setUserEmail("");
    setEmailInput("");
    setPasswordInput("");
  }

  const activeVisits = useMemo(
    () => visits.filter((v) => v.status !== "CANCELLED"),
    [visits]
  );

  const highRiskVisits = useMemo(
    () => activeVisits.filter((v) => v.riskLevel === "HIGH"),
    [activeVisits]
  );

  const totalScheduledGel = useMemo(
    () => activeVisits.reduce((acc, v) => acc + v.fee, 0),
    [activeVisits]
  );

  const highRiskGel = useMemo(
    () => highRiskVisits.reduce((acc, v) => acc + v.fee, 0),
    [highRiskVisits]
  );

  const visibleVisits = useMemo(() => {
    if (filter === "HIGH") return visits.filter((v) => v.riskLevel === "HIGH");
    if (filter === "CONFIRMED")
      return visits.filter((v) => v.status === "CONFIRMED");
    return visits;
  }, [visits, filter]);

  function addVisit(e: React.FormEvent) {
    e.preventDefault();
    const cleanName = patientName.trim();
    if (!cleanName) return;

    const risk = evaluateRisk(leadDays, smsConfirmed, pastNoShows);
    const created: Visit = {
      id: `v-${Date.now()}`,
      time: time.trim() || "16:00",
      patient: cleanName,
      phone: phone.trim() || "+995 599 00 00 00",
      department: department.trim() || "თერაპია",
      doctor: doctor.trim() || "მორიგე ექიმი",
      fee: Number(fee) > 0 ? Number(fee) : 80,
      leadDays: Math.max(0, Number(leadDays) || 0),
      smsConfirmed,
      pastNoShows: Math.max(0, Number(pastNoShows) || 0),
      ...risk,
      status: smsConfirmed ? "CONFIRMED" : "SCHEDULED",
    };

    setVisits((prev) => [...prev, created]);
    setLogs((prev) => [
      `${created.time} — დაემატა ${created.patient} (${created.department}, რისკი ${created.riskScore}%).`,
      ...prev,
    ]);
    setAddedBanner(`დაემატა: ${created.patient} (${created.riskScore}%)`);
    setPatientName("");
  }

  function confirmVisit(id: string) {
    setVisits((prev) =>
      prev.map((v) => {
        if (v.id !== id) return v;
        const updated = evaluateRisk(v.leadDays, true, v.pastNoShows);
        return { ...v, smsConfirmed: true, status: "CONFIRMED", ...updated };
      })
    );
  }

  function cancelAndReplace(id: string) {
    const target = visits.find((v) => v.id === id);
    if (!target || target.status === "CANCELLED") return;

    const candidate =
      waitlist.find((w) => w.department === target.department) || waitlist[0];

    setVisits((prev) =>
      prev.map((v) =>
        v.id === id
          ? {
              ...v,
              status: "CANCELLED",
              replacedBy: candidate ? candidate.patient : undefined,
            }
          : v
      )
    );

    if (candidate) {
      setWaitlist((prev) => prev.filter((w) => w.id !== candidate.id));
      setProtectedRevenue((prev) => prev + candidate.fee);
      setLogs((prev) => [
        `${target.time} — ${target.patient} ჩანაცვლდა Waitlist-იდან (${candidate.patient}, +${candidate.fee} ₾).`,
        ...prev,
      ]);
    } else {
      setLogs((prev) => [
        `${target.time} — ${target.patient}-ის ვიზიტი გაუქმდა (Waitlist ცარიელია).`,
        ...prev,
      ]);
    }
  }

  async function requestSms(visit: Visit) {
    setAiOpen(true);
    setLoadingAi(true);
    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "SMS",
          appointment: visit,
          appointmentsCount: activeVisits.length,
          waitlistCount: waitlist.length,
          highRiskCount: highRiskVisits.length,
          protectedRevenueGel: protectedRevenue,
        }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          id: `sms-${Date.now()}`,
          role: "assistant",
          text: data.reply || "SMS შეხსენება მზადაა.",
          source: data.source || "FALLBACK_AGENT",
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `sms-fb-${Date.now()}`,
          role: "assistant",
          text: `გამარჯობა ${visit.patient}, შეგახსენებთ ${visit.time} საათზე ვიზიტს (${visit.department}). გთხოვთ დაადასტუროთ.`,
          source: "FALLBACK_AGENT",
        },
      ]);
    } finally {
      setLoadingAi(false);
    }
  }

  async function sendQuestion(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loadingAi) return;

    setAiOpen(true);
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: "user", text: trimmed },
    ]);
    setChatInput("");
    setLoadingAi(true);

    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "CHAT",
          prompt: trimmed,
          appointmentsCount: activeVisits.length,
          waitlistCount: waitlist.length,
          highRiskCount: highRiskVisits.length,
          protectedRevenueGel: protectedRevenue,
        }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: data.reply || "პასუხი ვერ მოიძებნა.",
          source: data.source || "FALLBACK_AGENT",
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-fb-${Date.now()}`,
          role: "assistant",
          text: `აქტიური ვიზიტი: ${activeVisits.length} (${totalScheduledGel} ₾), მაღალი რისკი: ${highRiskVisits.length}, Waitlist: ${waitlist.length}, დაცული შემოსავალი: ${protectedRevenue} ₾.`,
          source: "FALLBACK_AGENT",
        },
      ]);
    } finally {
      setLoadingAi(false);
    }
  }

  function handleChatSubmit(e: React.FormEvent) {
    e.preventDefault();
    void sendQuestion(chatInput);
  }

  function importCsv(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const lines = String(reader.result || "")
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length <= 1) return;

      const parsed: Visit[] = lines.slice(1).map((line, i) => {
        const cols = line.split(",").map((c) => c.trim());
        const t = cols[0] || `${15 + i}:00`;
        const p = cols[1] || `პაციენტი ${i + 1}`;
        const dep = cols[2] || "თერაპია";
        const f = Number(cols[3]) || 80;
        const days = Number(cols[4]) || 5;
        const confirmed = cols[5]?.toLowerCase() === "true" || cols[5] === "1";
        const noShows = Number(cols[6]) || 0;
        const risk = evaluateRisk(days, confirmed, noShows);
        return {
          id: `csv-${Date.now()}-${i}`,
          time: t,
          patient: p,
          phone: "+995 599 10 20 30",
          department: dep,
          doctor: "მორიგე ექიმი",
          fee: f,
          leadDays: days,
          smsConfirmed: confirmed,
          pastNoShows: noShows,
          ...risk,
          status: confirmed ? "CONFIRMED" : "SCHEDULED",
        };
      });
      setVisits(parsed);
      setLogs((prev) => [`CSV-დან ჩაიტვირთა ${parsed.length} ვიზიტი.`, ...prev]);
    };
    reader.readAsText(file);
  }

  function exportCsv() {
    const header =
      "time,patient,phone,department,doctor,fee,leadDays,smsConfirmed,pastNoShows,riskScore,riskLevel,status\n";
    const rows = visits
      .map((v) =>
        [
          v.time,
          v.patient,
          v.phone,
          v.department,
          v.doctor,
          v.fee,
          v.leadDays,
          v.smsConfirmed,
          v.pastNoShows,
          v.riskScore,
          v.riskLevel,
          v.status,
        ].join(",")
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "clinicflow-nordic.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!ready) return <div className="min-h-screen bg-[#F7F6F2]" />;

  if (!userEmail) {
    return (
      <div className="min-h-screen bg-[#F7F6F2] text-[#172220] flex items-center justify-center p-6">
        <div className="w-full max-w-2xl space-y-6 rounded-3xl border border-[#E2E6E4] bg-white p-8 shadow-sm">
          <div className="rounded-2xl bg-[#14453D] p-6 text-white">
            <div className="inline-block rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold tracking-wider uppercase text-emerald-100">
              ClinicFlow AI
            </div>
            <h1 className="mt-3 text-2xl font-bold leading-snug">
              კლინიკის განრიგისა და No-Show რისკების პლატფორმა
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-emerald-50/85">
              სუფთა და მკაფიო სამუშაო გარემო ვიზიტების რისკების შესაფასებლად,
              Waitlist-ით სწრაფი ჩანაცვლებისა და AI კოორდინაციისთვის.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-bold text-[#172220]">
                შესვლა ელფოსტით
              </h2>
              <p className="mt-1 text-xs text-[#5C6B67]">
                მიუთითეთ თქვენი ელფოსტა და პაროლი სამუშაო პანელზე გადასასვლელად.
              </p>
            </div>

            <form onSubmit={signInWithEmail} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#2E3D3A]">
                  ელფოსტა
                </label>
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="name@clinic.ge"
                  className="w-full rounded-xl border border-[#D4DBD8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm focus:border-[#14453D] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#2E3D3A]">
                  პაროლი
                </label>
                <input
                  type="password"
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-[#D4DBD8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm focus:border-[#14453D] focus:bg-white focus:outline-none"
                />
              </div>

              {authError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                className="w-full rounded-xl bg-[#14453D] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0E332D]"
              >
                შესვლა
              </button>
            </form>

            <button
              type="button"
              onClick={quickDemoLogin}
              className="w-full rounded-xl border border-[#D4DBD8] bg-[#F3F6F5] px-4 py-2 text-xs font-semibold text-[#14453D] hover:bg-[#E7EFEA]"
            >
              დემო შესვლა (coordinator@clinicflow.ge)
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-[#172220]">
      <header className="sticky top-0 z-10 border-b border-[#E2E6E4] bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-6 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#14453D] text-xs font-bold text-white">
              CF
            </div>
            <div>
              <h1 className="text-base font-bold text-[#172220]">
                ClinicFlow AI
              </h1>
              <p className="text-xs text-[#5C6B67]">{userEmail}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="cursor-pointer rounded-xl border border-[#D4DBD8] bg-[#FAF9F6] px-3 py-1.5 text-xs font-semibold text-[#2E3D3A] hover:bg-[#EFF3F1]">
              CSV იმპორტი
              <input
                type="file"
                accept=".csv"
                onChange={importCsv}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={exportCsv}
              className="rounded-xl border border-[#D4DBD8] bg-[#FAF9F6] px-3 py-1.5 text-xs font-semibold text-[#2E3D3A] hover:bg-[#EFF3F1]"
            >
              რეპორტი (CSV)
            </button>
            <button
              type="button"
              onClick={signOut}
              className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              გასვლა
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 p-6">
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#E2E6E4] bg-white p-4">
            <div className="text-xs font-medium text-[#5C6B67]">
              დაგეგმილი შემოსავალი
            </div>
            <div className="mt-1.5 text-2xl font-bold text-[#172220]">
              {totalScheduledGel} ₾
            </div>
            <div className="mt-1 text-[11px] text-[#5C6B67]">
              {activeVisits.length} აქტიური ვიზიტი
            </div>
          </div>

          <div className="rounded-2xl border border-rose-200 bg-white p-4">
            <div className="text-xs font-medium text-rose-700">
              მაღალი რისკის თანხა
            </div>
            <div className="mt-1.5 text-2xl font-bold text-rose-700">
              {highRiskGel} ₾
            </div>
            <div className="mt-1 text-[11px] text-rose-600">
              {highRiskVisits.length} ვიზიტი (HIGH)
            </div>
          </div>

          <div className="rounded-2xl border border-[#BBD8D1] bg-[#EDF6F3] p-4">
            <div className="text-xs font-semibold text-[#14453D]">
              დაცული შემოსავალი
            </div>
            <div className="mt-1.5 text-2xl font-bold text-[#14453D]">
              {protectedRevenue} ₾
            </div>
            <div className="mt-1 text-[11px] text-[#226459]">
              Waitlist-ით შევსებული სლოტები
            </div>
          </div>

          <div className="rounded-2xl border border-[#E2E6E4] bg-white p-4">
            <div className="text-xs font-medium text-[#5C6B67]">
              Waitlist რეზერვი
            </div>
            <div className="mt-1.5 text-2xl font-bold text-[#172220]">
              {waitlist.length} კანდიდატი
            </div>
            <div className="mt-1 text-[11px] text-[#5C6B67]">
              მზად სწრაფი ჩანაცვლებისთვის
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          <section className="space-y-4 rounded-2xl border border-[#E2E6E4] bg-white p-5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#172220]">
                დღის განრიგი და რისკები
              </h2>
              <div className="flex gap-1 rounded-xl bg-[#F2F4F3] p-1 text-[11px]">
                <button
                  type="button"
                  onClick={() => setFilter("ALL")}
                  className={`rounded-lg px-2.5 py-1 font-semibold ${
                    filter === "ALL"
                      ? "bg-white text-[#14453D]"
                      : "text-[#5C6B67]"
                  }`}
                >
                  ყველა
                </button>
                <button
                  type="button"
                  onClick={() => setFilter("HIGH")}
                  className={`rounded-lg px-2.5 py-1 font-semibold ${
                    filter === "HIGH"
                      ? "bg-white text-rose-700"
                      : "text-[#5C6B67]"
                  }`}
                >
                  მაღალი რისკი
                </button>
                <button
                  type="button"
                  onClick={() => setFilter("CONFIRMED")}
                  className={`rounded-lg px-2.5 py-1 font-semibold ${
                    filter === "CONFIRMED"
                      ? "bg-white text-[#14453D]"
                      : "text-[#5C6B67]"
                  }`}
                >
                  დადასტურებული
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {visibleVisits.map((v) => (
                <div
                  key={v.id}
                  className="space-y-2.5 rounded-xl border border-[#E5E9E7] bg-[#FAF9F6] p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-[#14453D] px-2 py-0.5 font-mono text-xs font-semibold text-white">
                          {v.time}
                        </span>
                        <span className="text-sm font-bold text-[#172220]">
                          {v.patient}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-[#465552]">
                        {v.department} • {v.doctor} •{" "}
                        <span className="font-semibold text-[#172220]">
                          {v.fee} ₾
                        </span>
                      </div>
                      <div className="text-[11px] text-[#6B7A77]">
                        {v.phone} •{" "}
                        {v.status === "CONFIRMED"
                          ? "დადასტურებული"
                          : v.status === "CANCELLED"
                            ? "გაუქმებული"
                            : "დაგეგმილი"}
                      </div>
                    </div>

                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        v.riskLevel === "HIGH"
                          ? "bg-rose-100 text-rose-800"
                          : v.riskLevel === "MEDIUM"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      {v.riskScore}% ({v.riskLevel})
                    </span>
                  </div>

                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E3E7E5]">
                    <div
                      className={`h-full ${
                        v.riskLevel === "HIGH"
                          ? "bg-rose-600"
                          : v.riskLevel === "MEDIUM"
                            ? "bg-amber-500"
                            : "bg-emerald-600"
                      }`}
                      style={{ width: `${v.riskScore}%` }}
                    />
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {v.factors.map((f, i) => (
                      <span
                        key={i}
                        className="rounded border border-[#E5E9E7] bg-white px-2 py-0.5 text-[10px] text-[#465552]"
                      >
                        {f}
                      </span>
                    ))}
                  </div>

                  {v.status === "CANCELLED" ? (
                    <div className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700">
                      გაუქმებული
                      {v.replacedBy ? ` • ჩანაცვლდა: ${v.replacedBy}` : ""}
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {v.status !== "CONFIRMED" && (
                        <button
                          type="button"
                          onClick={() => confirmVisit(v.id)}
                          className="rounded-lg bg-[#E6F2EE] px-2.5 py-1 text-xs font-semibold text-[#14453D] hover:bg-[#D4E9E2]"
                        >
                          დადასტურება
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => cancelAndReplace(v.id)}
                        className="rounded-lg border border-[#D4DBD8] bg-white px-2.5 py-1 text-xs font-medium text-[#2E3D3A] hover:bg-[#F2F4F3]"
                      >
                        გაუქმება + Waitlist
                      </button>
                      <button
                        type="button"
                        onClick={() => requestSms(v)}
                        className="rounded-lg bg-[#14453D] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#0E332D]"
                      >
                        AI SMS შეხსენება
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-[#BBD8D1] bg-[#F3F8F6] p-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setAddFormOpen((prev) => !prev)}
                  className="flex items-center gap-2 font-bold text-[#14453D] hover:text-[#0E332D]"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#14453D] text-sm font-bold text-white">
                    {addFormOpen ? "−" : "+"}
                  </span>
                  <span>ახალი პაციენტის დამატება</span>
                </button>

                {addedBanner && (
                  <span className="font-semibold text-[#14453D]">
                    {addedBanner}
                  </span>
                )}
              </div>

              {addFormOpen && (
                <form onSubmit={addVisit} className="mt-3 space-y-2.5">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      placeholder="სახელი და გვარი"
                      className="rounded-lg border border-[#D4DBD8] bg-white px-2.5 py-1.5"
                    />
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="ტელეფონი"
                      className="rounded-lg border border-[#D4DBD8] bg-white px-2.5 py-1.5"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      placeholder="15:30"
                      className="rounded-lg border border-[#D4DBD8] bg-white px-2.5 py-1.5"
                    />
                    <input
                      type="text"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      placeholder="მიმართულება"
                      className="rounded-lg border border-[#D4DBD8] bg-white px-2.5 py-1.5"
                    />
                    <input
                      type="number"
                      value={fee}
                      onChange={(e) => setFee(Number(e.target.value))}
                      placeholder="ფასი ₾"
                      className="rounded-lg border border-[#D4DBD8] bg-white px-2.5 py-1.5"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={doctor}
                      onChange={(e) => setDoctor(e.target.value)}
                      placeholder="ექიმი"
                      className="rounded-lg border border-[#D4DBD8] bg-white px-2.5 py-1.5"
                    />
                    <input
                      type="number"
                      min={0}
                      value={leadDays}
                      onChange={(e) => setLeadDays(Number(e.target.value))}
                      placeholder="დღეები"
                      className="rounded-lg border border-[#D4DBD8] bg-white px-2.5 py-1.5"
                    />
                    <input
                      type="number"
                      min={0}
                      value={pastNoShows}
                      onChange={(e) => setPastNoShows(Number(e.target.value))}
                      placeholder="გაცდენა"
                      className="rounded-lg border border-[#D4DBD8] bg-white px-2.5 py-1.5"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <label className="flex items-center gap-1.5 text-[#2E3D3A]">
                      <input
                        type="checkbox"
                        checked={smsConfirmed}
                        onChange={(e) => setSmsConfirmed(e.target.checked)}
                        className="accent-[#14453D]"
                      />
                      SMS დადასტურებულია
                    </label>

                    <button
                      type="submit"
                      className="rounded-xl bg-[#14453D] px-3.5 py-1.5 font-semibold text-white hover:bg-[#0E332D]"
                    >
                      დამატება
                    </button>
                  </div>
                </form>
              )}
            </div>

            <div>
              <button
                type="button"
                onClick={() => setOpenLogs((p) => !p)}
                className="text-xs font-semibold text-[#14453D] underline"
              >
                {openLogs
                  ? "ჟურნალის დამალვა"
                  : `მოქმედებების ჟურნალი (${logs.length})`}
              </button>
              {openLogs && (
                <ul className="mt-2 space-y-1 rounded-xl border border-[#E5E9E7] bg-[#FAF9F6] p-3 text-xs text-[#465552]">
                  {logs.length === 0 ? (
                    <li>ჯერ ჩანაწერი არ არის.</li>
                  ) : (
                    logs.map((item, idx) => <li key={idx}>• {item}</li>)
                  )}
                </ul>
              )}
            </div>
          </section>

          <section className="space-y-3.5 rounded-2xl border border-[#E2E6E4] bg-white p-5 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#172220]">
                Smart Waitlist ({waitlist.length})
              </h2>
              <span className="text-[11px] text-[#5C6B67]">
                სწრაფი ჩანაცვლება
              </span>
            </div>
            <p className="text-xs text-[#5C6B67]">
              კანდიდატები გათავისუფლებული სლოტების სწრაფი შევსებისთვის.
            </p>
            <div className="space-y-3">
              {waitlist.map((w) => (
                <div
                  key={w.id}
                  className="space-y-1.5 rounded-xl border border-[#E5E9E7] bg-[#FAF9F6] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#172220]">
                      {w.patient}
                    </span>
                    <span className="rounded-full bg-[#E6F2EE] px-2 py-0.5 text-[11px] font-bold text-[#14453D]">
                      {w.match}%
                    </span>
                  </div>
                  <div className="text-xs text-[#465552]">
                    {w.department} • {w.fee} ₾
                  </div>
                  <div className="text-[11px] text-[#6B7A77]">{w.phone}</div>
                  <div className="rounded-lg border border-[#E5E9E7] bg-white px-2.5 py-1 text-[11px] text-[#465552]">
                    {w.note}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>

      <div className="fixed bottom-5 right-5 z-30 flex flex-col items-end gap-3">
        {aiOpen && (
          <section className="w-[340px] sm:w-[380px] rounded-2xl border border-[#D4DBD8] bg-white p-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E5E9E7] pb-2.5">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#14453D] text-xs font-bold text-white">
                  AI
                </span>
                <div>
                  <h2 className="text-xs font-bold text-[#172220]">
                    Gemini კოორდინატორი
                  </h2>
                  <p className="text-[10px] text-[#5C6B67]">Gemini Agent</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAiOpen(false)}
                aria-label="დახურვა"
                className="rounded-lg px-2 py-1 text-xs font-bold text-[#5C6B67] hover:bg-[#F2F4F3] hover:text-[#172220]"
              >
                ×
              </button>
            </div>

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {QUICK_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => void sendQuestion(chip)}
                  className="rounded-full border border-[#D4DBD8] bg-[#FAF9F6] px-2.5 py-1 text-[10px] font-medium text-[#2E3D3A] hover:border-[#14453D]"
                >
                  {chip}
                </button>
              ))}
            </div>

            <div className="mt-2.5 max-h-[260px] space-y-2 overflow-y-auto rounded-xl border border-[#E5E9E7] bg-[#FAF9F6] p-2.5">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-xl p-2.5 text-xs leading-relaxed ${
                    m.role === "user"
                      ? "ml-5 bg-[#14453D] text-white"
                      : "mr-2 border border-[#E5E9E7] bg-white text-[#172220]"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{m.text}</p>
                  {m.role === "assistant" && m.source && (
                    <div className="mt-1 font-mono text-[9px] uppercase text-[#82928E]">
                      {m.source}
                    </div>
                  )}
                </div>
              ))}
              {loadingAi && (
                <div className="text-xs font-medium text-[#14453D]">
                  პასუხის მომზადება...
                </div>
              )}
            </div>

            <form onSubmit={handleChatSubmit} className="mt-3 flex gap-1.5">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="ჰკითხეთ AI კოორდინატორს..."
                className="flex-1 rounded-xl border border-[#D4DBD8] bg-[#FAF9F6] px-3 py-1.5 text-xs focus:border-[#14453D] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={loadingAi}
                className="rounded-xl bg-[#14453D] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0E332D] disabled:opacity-50"
              >
                გაგზავნა
              </button>
            </form>
          </section>
        )}

        <button
          type="button"
          onClick={() => setAiOpen((prev) => !prev)}
          aria-label="Gemini კოორდინატორის გახსნა"
          className="flex h-12 w-12 items-center justify-center rounded-full border border-[#0E332D] bg-[#14453D] text-xs font-extrabold tracking-wide text-white shadow-lg transition hover:scale-105 hover:bg-[#0E332D]"
        >
          AI
        </button>
      </div>
    </div>
  );
}
