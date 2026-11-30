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
    () => activeVisits
