"use client";

import React, { useEffect, useMemo, useState } from "react";

type Lang = "KA" | "EN";
type ThemeMode = "LIGHT" | "DARK";
type PortalRole = "STAFF" | "PATIENT";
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

const COPY = {
  KA: {
    appTitle: "ClinicFlow AI",
    roleStaff: "თანამშრომელი",
    rolePatient: "პაციენტი",
    authBadge: "ClinicFlow AI",
    authTitle: "კლინიკის განრიგისა და No-Show რისკების პლატფორმა",
    authSubtitle:
      "ცალკე სამუშაო სივრცე კლინიკის თანამშრომლებისთვის და პაციენტის პორტალი ვიზიტების მართვისთვის.",
    loginHeading: "შესვლა",
    loginHint: "შედით Google ანგარიშით ან ელფოსტით და პაროლით.",
    googleSignIn: "შესვლა Google-ით",
    googleAccountLabel: "Google ანგარიში (სურვილისამებრ)",
    orDivider: "ან ელფოსტით",
    emailLabel: "ელფოსტა",
    passwordLabel: "პაროლი",
    invalidEmail: "შეიყვანეთ სწორი ელფოსტის მისამართი.",
    shortPassword: "პაროლი უნდა შეიცავდეს მინიმუმ 4 სიმბოლოს.",
    signIn: "შესვლა",
    demoLogin: "დემო შესვლა (coordinator@clinicflow.ge)",
    csvImport: "CSV იმპორტი",
    csvExport: "რეპორტი (CSV)",
    signOut: "გასვლა",
    kpiScheduled: "დაგეგმილი შემოსავალი",
    kpiActiveVisits: (n: number) => `${n} აქტიური ვიზიტი`,
    kpiHighRisk: "მაღალი რისკის თანხა",
    kpiHighCount: (n: number) => `${n} ვიზიტი (HIGH)`,
    kpiProtected: "დაცული შემოსავალი",
    kpiProtectedSub: "Waitlist-ით შევსებული სლოტები",
    kpiWaitlist: "Waitlist რეზერვი",
    kpiWaitlistCount: (n: number) => `${n} კანდიდატი`,
    kpiWaitlistSub: "მზად სწრაფი ჩანაცვლებისთვის",
    scheduleTitle: "დღის განრიგი და რისკები",
    filterAll: "ყველა",
    filterHigh: "მაღალი რისკი",
    filterConfirmed: "დადასტურებული",
    statusConfirmed: "დადასტურებული",
    statusCancelled: "გაუქმებული",
    statusScheduled: "დაგეგმილი",
    replacedBy: (name: string) => `ჩანაცვლდა: ${name}`,
    btnConfirm: "დადასტურება",
    btnCancelReplace: "გაუქმება + Waitlist",
    btnCancelPatient: "ვიზიტის გაუქმება",
    btnAiSms: "AI SMS შეხსენება",
    addPatientTitle: "ახალი პაციენტის დამატება",
    addedPrefix: "დაემატა",
    namePlaceholder: "სახელი და გვარი",
    phonePlaceholder: "ტელეფონი",
    timePlaceholder: "15:30",
    deptPlaceholder: "მიმართულება",
    feePlaceholder: "ფასი ₾",
    doctorPlaceholder: "ექიმი",
    daysPlaceholder: "დღეები",
    noShowsPlaceholder: "გაცდენა",
    smsConfirmedLabel: "SMS დადასტურებულია",
    addBtn: "დამატება",
    hideLogs: "ჟურნალის დამალვა",
    showLogs: (n: number) => `მოქმედებების ჟურნალი (${n})`,
    emptyLogs: "ჯერ ჩანაწერი არ არის.",
    waitlistTitle: (n: number) => `Smart Waitlist (${n})`,
    waitlistBadge: "სწრაფი ჩანაცვლება",
    waitlistDesc: "კანდიდატები გათავისუფლებული სლოტების სწრაფი შევსებისთვის.",
    addCandidateTitle: "ახალი კანდიდატის დამატება",
    matchPlaceholder: "მორგება %",
    notePlaceholder: "შენიშვნა (მაგ. მზადაა 20 წუთში)",
    patientPortalTitle: "პაციენტის სივრცე",
    patientPortalSub: "აირჩიეთ თქვენი ვიზიტი, დაადასტურეთ, გააუქმეთ ან დაჯავშნეთ ახალი დრო.",
    selectPatientLabel: "აქტიური პაციენტის პროფილი",
    myVisitsTitle: "ჩემი ვიზიტები",
    noMyVisits: "ამ პროფილზე ვიზიტები ჯერ არ არის.",
    bookVisitTitle: "ახალი ვიზიტის დაჯავშნა",
    bookVisitBtn: "დაჯავშნა",
    bookedNotice: "ვიზიტი წარმატებით დაიჯავშნა და გამოჩნდა განრიგში.",
    confirmedNotice: "ვიზიტი დადასტურდა.",
    cancelledNotice: "ვიზიტი გაუქმდა.",
    aiTitle: "Gemini კოორდინატორი",
    aiGreeting:
      "გამარჯობა! ვარ ClinicFlow AI კოორდინატორი. დამისვით კითხვა დღევანდელ ვიზიტებზე, No-Show რისკებზე ან დააჭირეთ „AI SMS შეხსენება“-ს.",
    aiThinking: "პასუხის მომზადება...",
    aiPlaceholder: "ჰკითხეთ AI კოორდინატორს...",
    aiSend: "გაგზავნა",
    chips: [
      "შეაჯამე მაღალი რისკის ვიზიტები",
      "რომელ პაციენტს სჭირდება SMS ახლა?",
      "როგორ გავზარდოთ დაცული შემოსავალი?",
    ],
    factorAdvance: (d: number) => `წინასწარ ${d} დღით ადრე`,
    factorDays: (d: number) => `${d} დღის ვადა`,
    factorNoSms: "SMS დაუდასტურებელია",
    factorPastNoShow: (n: number) => `წინა გაცდენა: ${n}`,
    factorStable: "დადასტურებული SMS • სტაბილური ისტორია",
    defaultDept: "თერაპია",
    defaultDoctor: "მორიგე ექიმი",
    defaultWlNote: "მზადაა სწრაფი ვიზიტისთვის",
  },
  EN: {
    appTitle: "ClinicFlow AI",
    roleStaff: "Staff",
    rolePatient: "Patient",
    authBadge: "ClinicFlow AI",
    authTitle: "Clinic Schedule & No-Show Risk Workspace",
    authSubtitle:
      "Dedicated staff operations workspace and patient portal for visit confirmation, cancellation, and booking.",
    loginHeading: "Sign in",
    loginHint: "Continue with Google or sign in with email and password.",
    googleSignIn: "Continue with Google",
    googleAccountLabel: "Google Account (optional)",
    orDivider: "or with email",
    emailLabel: "Email",
    passwordLabel: "Password",
    invalidEmail: "Please enter a valid email address.",
    shortPassword: "Password must be at least 4 characters.",
    signIn: "Sign In",
    demoLogin: "Demo Sign In (coordinator@clinicflow.ge)",
    csvImport: "CSV Import",
    csvExport: "Report (CSV)",
    signOut: "Sign Out",
    kpiScheduled: "Scheduled Revenue",
    kpiActiveVisits: (n: number) => `${n} active visits`,
    kpiHighRisk: "High-Risk Revenue",
    kpiHighCount: (n: number) => `${n} visits (HIGH)`,
    kpiProtected: "Protected Revenue",
    kpiProtectedSub: "Slots filled from Waitlist",
    kpiWaitlist: "Waitlist Reserve",
    kpiWaitlistCount: (n: number) => `${n} candidates`,
    kpiWaitlistSub: "Ready for quick replacement",
    scheduleTitle: "Daily Schedule & Risks",
    filterAll: "All",
    filterHigh: "High Risk",
    filterConfirmed: "Confirmed",
    statusConfirmed: "Confirmed",
    statusCancelled: "Cancelled",
    statusScheduled: "Scheduled",
    replacedBy: (name: string) => `Replaced by: ${name}`,
    btnConfirm: "Confirm",
    btnCancelReplace: "Cancel + Waitlist",
    btnCancelPatient: "Cancel Visit",
    btnAiSms: "AI SMS Reminder",
    addPatientTitle: "Add New Patient",
    addedPrefix: "Added",
    namePlaceholder: "Full name",
    phonePlaceholder: "Phone",
    timePlaceholder: "15:30",
    deptPlaceholder: "Department",
    feePlaceholder: "Fee ₾",
    doctorPlaceholder: "Doctor",
    daysPlaceholder: "Lead days",
    noShowsPlaceholder: "No-shows",
    smsConfirmedLabel: "SMS confirmed",
    addBtn: "Add",
    hideLogs: "Hide activity log",
    showLogs: (n: number) => `Activity log (${n})`,
    emptyLogs: "No activity recorded yet.",
    waitlistTitle: (n: number) => `Smart Waitlist (${n})`,
    waitlistBadge: "Fast replacement",
    waitlistDesc: "Candidates ready to fill cancelled appointment slots.",
    addCandidateTitle: "Add Waitlist Candidate",
    matchPlaceholder: "Match %",
    notePlaceholder: "Note (e.g. Ready in 20 mins)",
    patientPortalTitle: "Patient Space",
    patientPortalSub: "Select your patient profile to confirm, cancel, or book a new visit.",
    selectPatientLabel: "Active Patient Profile",
    myVisitsTitle: "My Appointments",
    noMyVisits: "No appointments for this patient profile yet.",
    bookVisitTitle: "Book a New Visit",
    bookVisitBtn: "Book Visit",
    bookedNotice: "Appointment booked and added to the schedule.",
    confirmedNotice: "Appointment confirmed.",
    cancelledNotice: "Appointment cancelled.",
    aiTitle: "Gemini Coordinator",
    aiGreeting:
      "Hello! I am ClinicFlow AI Coordinator. Ask about today's visits, no-show risks, or click “AI SMS Reminder”.",
    aiThinking: "Preparing response...",
    aiPlaceholder: "Ask the AI coordinator...",
    aiSend: "Send",
    chips: [
      "Summarize high-risk visits",
      "Who needs an SMS reminder now?",
      "How can we increase protected revenue?",
    ],
    factorAdvance: (d: number) => `${d} days in advance`,
    factorDays: (d: number) => `${d}-day window`,
    factorNoSms: "SMS unconfirmed",
    factorPastNoShow: (n: number) => `Past no-shows: ${n}`,
    factorStable: "Confirmed SMS • Steady history",
    defaultDept: "General Medicine",
    defaultDoctor: "Duty Physician",
    defaultWlNote: "Available for same-day slot",
  },
} as const;

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.24-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

function ClinicFlowLogo({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0 drop-shadow-xs"
      aria-label="ClinicFlow AI Logo"
    >
      <defs>
        <linearGradient
          id="cfLogoGrad"
          x1="4"
          y1="4"
          x2="36"
          y2="36"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#1B6B5C" />
          <stop offset="100%" stopColor="#0D362E" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="36" height="36" rx="12" fill="url(#cfLogoGrad)" />
      <rect
        x="11.5"
        y="11.5"
        width="17"
        height="17"
        rx="4.5"
        stroke="#99F6E4"
        strokeWidth="1.5"
      />
      <path
        d="M10 20.5H15L17.2 16L20.3 24.8L22.8 19.2H30"
        stroke="#FFFFFF"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="30" cy="19.2" r="2.1" fill="#6EE7B7" />
    </svg>
  );
}

function computeRiskScore(
  leadDays: number,
  smsConfirmed: boolean,
  pastNoShows: number
): { riskScore: number; riskLevel: RiskLevel } {
  let score = 10;
  if (leadDays >= 14) score += 30;
  else if (leadDays >= 7) score += 12;

  if (!smsConfirmed) score += 20;
  else score -= 12;

  if (pastNoShows > 0) score += pastNoShows * 22;

  const riskScore = Math.max(5, Math.min(96, Math.round(score)));
  const riskLevel: RiskLevel =
    riskScore >= 65 ? "HIGH" : riskScore >= 35 ? "MEDIUM" : "LOW";

  return { riskScore, riskLevel };
}

function getRiskFactors(
  v: Pick<Visit, "leadDays" | "smsConfirmed" | "pastNoShows">,
  lang: Lang
): string[] {
  const t = COPY[lang];
  const factors: string[] = [];

  if (v.leadDays >= 14) factors.push(t.factorAdvance(v.leadDays));
  else if (v.leadDays >= 7) factors.push(t.factorDays(v.leadDays));

  if (!v.smsConfirmed) factors.push(t.factorNoSms);
  if (v.pastNoShows > 0) factors.push(t.factorPastNoShow(v.pastNoShows));
  if (factors.length === 0) factors.push(t.factorStable);

  return factors;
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
    ...computeRiskScore(22, false, 2),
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
    ...computeRiskScore(3, true, 0),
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
    ...computeRiskScore(16, false, 1),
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
    ...computeRiskScore(6, true, 1),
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

export default function Page() {
  const [lang, setLang] = useState<Lang>("KA");
  const [theme, setTheme] = useState<ThemeMode>("LIGHT");
  const [role, setRole] = useState<PortalRole>("STAFF");

  const [userEmail, setUserEmail] = useState<string>("");
  const [authProvider, setAuthProvider] = useState<"GOOGLE" | "EMAIL">("EMAIL");
  const [googleEmailInput, setGoogleEmailInput] = useState<string>(
    "doctor.google@gmail.com"
  );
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

  // Staff: გასახსნელი პლიუს ფორმა — ახალი პაციენტი განრიგში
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

  // Staff: გასახსნელი პლიუს ფორმა — ახალი კანდიდატი Waitlist-ში
  const [waitlistFormOpen, setWaitlistFormOpen] = useState<boolean>(false);
  const [wlPatient, setWlPatient] = useState<string>("");
  const [wlPhone, setWlPhone] = useState<string>("+995 599 00 00 00");
  const [wlDepartment, setWlDepartment] = useState<string>("კარდიოლოგია");
  const [wlFee, setWlFee] = useState<number>(95);
  const [wlMatch, setWlMatch] = useState<number>(92);
  const [wlNote, setWlNote] = useState<string>("მზადაა სწრაფი ვიზიტისთვის");
  const [wlBanner, setWlBanner] = useState<string>("");

  // Patient: პაციენტის სივრცის სტეიტები
  const [selectedPatient, setSelectedPatient] = useState<string>("ნინო ბერიძე");
  const [bookTime, setBookTime] = useState<string>("16:30");
  const [bookDepartment, setBookDepartment] = useState<string>("კარდიოლოგია");
  const [bookDoctor, setBookDoctor] = useState<string>("დრ. ლევან მაისურაძე");
  const [bookPhone, setBookPhone] = useState<string>("+995 599 14 28 90");
  const [patientNotice, setPatientNotice] = useState<string>("");

  // დამალული Gemini აგენტი
  const [aiOpen, setAiOpen] = useState<boolean>(false);
  const [chatInput, setChatInput] = useState<string>("");
  const [messages, setMessages] = useState<MessageItem[]>([
    {
      id: "m-0",
      role: "assistant",
      text: COPY.KA.aiGreeting,
      source: "GEMINI_AI",
    },
  ]);
  const [loadingAi, setLoadingAi] = useState<boolean>(false);

  const t = COPY[lang];
  const isDark = theme === "DARK";

  useEffect(() => {
    const savedEmail = window.localStorage.getItem("clinicflow_email");
    const savedProvider = window.localStorage.getItem("clinicflow_provider");
    const savedLang = window.localStorage.getItem("clinicflow_lang");
    const savedTheme = window.localStorage.getItem("clinicflow_theme");
    const savedRole = window.localStorage.getItem("clinicflow_role");

    if (savedEmail) setUserEmail(savedEmail);
    if (savedProvider === "GOOGLE" || savedProvider === "EMAIL") {
      setAuthProvider(savedProvider);
    }
    if (savedLang === "KA" || savedLang === "EN") setLang(savedLang);
    if (savedTheme === "LIGHT" || savedTheme === "DARK") setTheme(savedTheme);
    if (savedRole === "STAFF" || savedRole === "PATIENT") setRole(savedRole);
    setReady(true);
  }, []);

  function toggleLang(next: Lang) {
    setLang(next);
    window.localStorage.setItem("clinicflow_lang", next);
  }

  function toggleTheme(next: ThemeMode) {
    setTheme(next);
    window.localStorage.setItem("clinicflow_theme", next);
  }

  function switchRole(next: PortalRole) {
    setRole(next);
    setPatientNotice("");
    window.localStorage.setItem("clinicflow_role", next);
  }

  function signInWithGoogle() {
    const gEmail = googleEmailInput.trim().toLowerCase() || "doctor.google@gmail.com";
    if (!gEmail.includes("@") || !gEmail.includes(".")) {
      setAuthError(t.invalidEmail);
      return;
    }
    setAuthError("");
    setAuthProvider("GOOGLE");
    window.localStorage.setItem("clinicflow_email", gEmail);
    window.localStorage.setItem("clinicflow_provider", "GOOGLE");
    setUserEmail(gEmail);
  }

  function signInWithEmail(e: React.FormEvent) {
    e.preventDefault();
    const email = emailInput.trim().toLowerCase();
    if (!email.includes("@") || !email.includes(".")) {
      setAuthError(t.invalidEmail);
      return;
    }
    if (passwordInput.trim().length < 4) {
      setAuthError(t.shortPassword);
      return;
    }
    setAuthError("");
    setAuthProvider("EMAIL");
    window.localStorage.setItem("clinicflow_email", email);
    window.localStorage.setItem("clinicflow_provider", "EMAIL");
    setUserEmail(email);
  }

  function quickDemoLogin() {
    const demo = "coordinator@clinicflow.ge";
    setAuthError("");
    setAuthProvider("EMAIL");
    window.localStorage.setItem("clinicflow_email", demo);
    window.localStorage.setItem("clinicflow_provider", "EMAIL");
    setUserEmail(demo);
  }

  function signOut() {
    window.localStorage.removeItem("clinicflow_email");
    window.localStorage.removeItem("clinicflow_provider");
    setUserEmail("");
    setEmailInput("");
    setPasswordInput("");
  }

  const patientProfiles = useMemo(() => {
    const names = Array.from(new Set(visits.map((v) => v.patient)));
    return names.length > 0 ? names : [selectedPatient];
  }, [visits, selectedPatient]);

  const myVisits = useMemo(
    () => visits.filter((v) => v.patient === selectedPatient),
    [visits, selectedPatient]
  );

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

    const cleanDays = Math.max(0, Number(leadDays) || 0);
    const cleanNoShows = Math.max(0, Number(pastNoShows) || 0);
    const risk = computeRiskScore(cleanDays, smsConfirmed, cleanNoShows);

    const created: Visit = {
      id: `v-${Date.now()}`,
      time: time.trim() || "16:00",
      patient: cleanName,
      phone: phone.trim() || "+995 599 00 00 00",
      department: department.trim() || t.defaultDept,
      doctor: doctor.trim() || t.defaultDoctor,
      fee: Number(fee) > 0 ? Number(fee) : 80,
      leadDays: cleanDays,
      smsConfirmed,
      pastNoShows: cleanNoShows,
      ...risk,
      status: smsConfirmed ? "CONFIRMED" : "SCHEDULED",
    };

    setVisits((prev) => [...prev, created]);
    setSelectedPatient(created.patient);
    setLogs((prev) => [
      lang === "KA"
        ? `${created.time} — დაემატა ${created.patient} (${created.department}, რისკი ${created.riskScore}%).`
        : `${created.time} — Added ${created.patient} (${created.department}, risk ${created.riskScore}%).`,
      ...prev,
    ]);
    setAddedBanner(`${t.addedPrefix}: ${created.patient} (${created.riskScore}%)`);
    setPatientName("");
  }

  function bookFromPatientPortal(e: React.FormEvent) {
    e.preventDefault();
    const cleanPatient = selectedPatient.trim();
    if (!cleanPatient) return;

    const risk = computeRiskScore(1, true, 0);
    const created: Visit = {
      id: `pt-${Date.now()}`,
      time: bookTime.trim() || "16:30",
      patient: cleanPatient,
      phone: bookPhone.trim() || "+995 599 00 00 00",
      department: bookDepartment.trim() || t.defaultDept,
      doctor: bookDoctor.trim() || t.defaultDoctor,
      fee: 85,
      leadDays: 1,
      smsConfirmed: true,
      pastNoShows: 0,
      ...risk,
      status: "CONFIRMED",
    };

    setVisits((prev) => [...prev, created]);
    setLogs((prev) => [
      lang === "KA"
        ? `[პაციენტი] ${created.time} — ${created.patient}-მა დაჯავშნა ვიზიტი (${created.department}).`
        : `[Patient] ${created.time} — ${created.patient} booked a visit (${created.department}).`,
      ...prev,
    ]);
    setPatientNotice(t.bookedNotice);
  }

  function addWaitlistCandidate(e: React.FormEvent) {
    e.preventDefault();
    const cleanName = wlPatient.trim();
    if (!cleanName) return;

    const matchScore = Math.max(1, Math.min(100, Number(wlMatch) || 90));
    const entry: WaitlistEntry = {
      id: `w-${Date.now()}`,
      patient: cleanName,
      phone: wlPhone.trim() || "+995 599 00 00 00",
      department: wlDepartment.trim() || t.defaultDept,
      fee: Number(wlFee) > 0 ? Number(wlFee) : 80,
      match: matchScore,
      note: wlNote.trim() || t.defaultWlNote,
    };

    setWaitlist((prev) => [entry, ...prev]);
    setLogs((prev) => [
      lang === "KA"
        ? `Waitlist — დაემატა ${entry.patient} (${entry.department}, ${entry.match}%).`
        : `Waitlist — Added ${entry.patient} (${entry.department}, ${entry.match}%).`,
      ...prev,
    ]);
    setWlBanner(`${t.addedPrefix}: ${entry.patient} (${entry.match}%)`);
    setWlPatient("");
  }

  function confirmVisit(id: string, sourceTag = "Staff") {
    setVisits((prev) =>
      prev.map((v) => {
        if (v.id !== id) return v;
        const updated = computeRiskScore(v.leadDays, true, v.pastNoShows);
        return { ...v, smsConfirmed: true, status: "CONFIRMED", ...updated };
      })
    );
    const target = visits.find((v) => v.id === id);
    if (target) {
      setLogs((prev) => [
        lang === "KA"
          ? `[${sourceTag}] ${target.time} — ${target.patient}-ის ვიზიტი დადასტურდა.`
          : `[${sourceTag}] ${target.time} — Confirmed ${target.patient}'s visit.`,
        ...prev,
      ]);
    }
    if (sourceTag === "Patient") setPatientNotice(t.confirmedNotice);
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
        lang === "KA"
          ? `${target.time} — ${target.patient} ჩანაცვლდა Waitlist-იდან (${candidate.patient}, +${candidate.fee} ₾).`
          : `${target.time} — Replaced ${target.patient} from Waitlist (${candidate.patient}, +${candidate.fee} ₾).`,
        ...prev,
      ]);
    } else {
      setLogs((prev) => [
        lang === "KA"
          ? `${target.time} — ${target.patient}-ის ვიზიტი გაუქმდა (Waitlist ცარიელია).`
          : `${target.time} — Cancelled ${target.patient} (Waitlist empty).`,
        ...prev,
      ]);
    }
  }

  function cancelFromPatient(id: string) {
    const target = visits.find((v) => v.id === id);
    if (!target || target.status === "CANCELLED") return;

    setVisits((prev) =>
      prev.map((v) => (v.id === id ? { ...v, status: "CANCELLED" } : v))
    );
    setLogs((prev) => [
      lang === "KA"
        ? `[პაციენტი] ${target.time} — ${target.patient}-მა გააუქმა საკუთარი ვიზიტი.`
        : `[Patient] ${target.time} — ${target.patient} cancelled their visit.`,
      ...prev,
    ]);
    setPatientNotice(t.cancelledNotice);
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
          lang,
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
          text:
            data.reply ||
            (lang === "KA"
              ? `გამარჯობა ${visit.patient}, შეგახსენებთ ${visit.time} საათზე ვიზიტს (${visit.department}).`
              : `Hello ${visit.patient}, reminder for your ${visit.time} visit (${visit.department}).`),
          source: data.source || "FALLBACK_AGENT",
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `sms-fb-${Date.now()}`,
          role: "assistant",
          text:
            lang === "KA"
              ? `გამარჯობა ${visit.patient}, შეგახსენებთ ${visit.time} საათზე ვიზიტს (${visit.department}). გთხოვთ დაადასტუროთ.`
              : `Hello ${visit.patient}, reminder for your ${visit.time} visit (${visit.department}). Please confirm.`,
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
          lang,
          role,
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
          text:
            data.reply ||
            (lang === "KA"
              ? `აქტიური ვიზიტი: ${activeVisits.length} (${totalScheduledGel} ₾), მაღალი რისკი: ${highRiskVisits.length}, Waitlist: ${waitlist.length}, დაცული შემოსავალი: ${protectedRevenue} ₾.`
              : `Active visits: ${activeVisits.length} (${totalScheduledGel} ₾), high risk: ${highRiskVisits.length}, Waitlist: ${waitlist.length}, protected revenue: ${protectedRevenue} ₾.`),
          source: data.source || "FALLBACK_AGENT",
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-fb-${Date.now()}`,
          role: "assistant",
          text:
            lang === "KA"
              ? `აქტიური ვიზიტი: ${activeVisits.length} (${totalScheduledGel} ₾), მაღალი რისკი: ${highRiskVisits.length}, Waitlist: ${waitlist.length}, დაცული შემოსავალი: ${protectedRevenue} ₾.`
              : `Active visits: ${activeVisits.length} (${totalScheduledGel} ₾), high risk: ${highRiskVisits.length}, Waitlist: ${waitlist.length}, protected revenue: ${protectedRevenue} ₾.`,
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
        const tm = cols[0] || `${15 + i}:00`;
        const pt =
          cols[1] || `${lang === "KA" ? "პაციენტი" : "Patient"} ${i + 1}`;
        const dep = cols[2] || t.defaultDept;
        const fm = Number(cols[3]) || 80;
        const days = Number(cols[4]) || 5;
        const confirmed = cols[5]?.toLowerCase() === "true" || cols[5] === "1";
        const noShows = Number(cols[6]) || 0;
        const risk = computeRiskScore(days, confirmed, noShows);
        return {
          id: `csv-${Date.now()}-${i}`,
          time: tm,
          patient: pt,
          phone: "+995 599 10 20 30",
          department: dep,
          doctor: t.defaultDoctor,
          fee: fm,
          leadDays: days,
          smsConfirmed: confirmed,
          pastNoShows: noShows,
          ...risk,
          status: confirmed ? "CONFIRMED" : "SCHEDULED",
        };
      });
      setVisits(parsed);
      setLogs((prev) => [
        lang === "KA"
          ? `CSV-დან ჩაიტვირთა ${parsed.length} ვიზიტი.`
          : `Imported ${parsed.length} visits from CSV.`,
        ...prev,
      ]);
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
    a.download = "clinicflow-schedule.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const pageBg = isDark
    ? "bg-[#0C1412] text-[#EBF2F0]"
    : "bg-[#F7F6F2] text-[#172220]";
  const cardBg = isDark
    ? "bg-[#13201D] border-[#233833] text-[#EBF2F0]"
    : "bg-white border-[#E2E6E4] text-[#172220]";
  const subCardBg = isDark
    ? "bg-[#0E1816] border-[#21342F]"
    : "bg-[#FAF9F6] border-[#E5E9E7]";
  const mutedText = isDark ? "text-[#93A8A2]" : "text-[#5C6B67]";
  const bodyText = isDark ? "text-[#C5D5D0]" : "text-[#465552]";
  const inputStyle = isDark
    ? "border-[#28403A] bg-[#0C1412] text-[#EBF2F0] placeholder-[#6E857F] focus:border-[#37A68F]"
    : "border-[#D4DBD8] bg-white text-[#172220] placeholder-[#7B8B87] focus:border-[#14453D]";
  const plusBoxStyle = isDark
    ? "border-[#27463F] bg-[#10221E]"
    : "border-[#BBD8D1] bg-[#F3F8F6]";

  if (!ready) return <div className={`min-h-screen ${pageBg}`} />;

  if (!userEmail) {
    return (
      <div
        className={`min-h-screen ${pageBg} flex items-center justify-center p-6`}
      >
        <div
          className={`w-full max-w-2xl space-y-6 rounded-3xl border p-8 shadow-sm ${cardBg}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1 rounded-xl border border-[#28403A] p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => switchRole("STAFF")}
                className={`rounded-lg px-2.5 py-1 ${
                  role === "STAFF" ? "bg-[#14453D] text-white" : mutedText
                }`}
              >
                {t.roleStaff}
              </button>
              <button
                type="button"
                onClick={() => switchRole("PATIENT")}
                className={`rounded-lg px-2.5 py-1 ${
                  role === "PATIENT" ? "bg-[#14453D] text-white" : mutedText
                }`}
              >
                {t.rolePatient}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex gap-1 rounded-xl border border-[#28403A] p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => toggleLang("KA")}
                  className={`rounded-lg px-2.5 py-1 ${
                    lang === "KA" ? "bg-[#14453D] text-white" : mutedText
                  }`}
                >
                  ქარ
                </button>
                <button
                  type="button"
                  onClick={() => toggleLang("EN")}
                  className={`rounded-lg px-2.5 py-1 ${
                    lang === "EN" ? "bg-[#14453D] text-white" : mutedText
                  }`}
                >
                  ENG
                </button>
              </div>

              <div className="flex gap-1 rounded-xl border border-[#28403A] p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => toggleTheme("LIGHT")}
                  className={`rounded-lg px-2.5 py-1 ${
                    theme === "LIGHT" ? "bg-[#14453D] text-white" : mutedText
                  }`}
                >
                  Light
                </button>
                <button
                  type="button"
                  onClick={() => toggleTheme("DARK")}
                  className={`rounded-lg px-2.5 py-1 ${
                    theme === "DARK" ? "bg-[#14453D] text-white" : mutedText
                  }`}
                >
                  Dark
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-[#14453D] p-6 text-white">
            <div className="flex items-center gap-3">
              <ClinicFlowLogo size={42} />
              <div>
                <div className="inline-block rounded-full bg-white/15 px-3 py-0.5 text-[11px] font-semibold tracking-wider uppercase text-emerald-100">
                  {t.authBadge} • {role === "STAFF" ? t.roleStaff : t.rolePatient}
                </div>
                <div className="mt-0.5 text-xs font-semibold text-emerald-100/90">
                  Smart No-Show & Slot Recovery
                </div>
              </div>
            </div>
            <h1 className="mt-3.5 text-2xl font-bold leading-snug">
              {t.authTitle}
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-emerald-50/85">
              {t.authSubtitle}
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-bold">{t.loginHeading}</h2>
              <p className={`mt-1 text-xs ${mutedText}`}>{t.loginHint}</p>
            </div>

            {/* Google ავთენტიფიკაციის ბლოკი */}
            <div className={`space-y-2.5 rounded-2xl border p-3.5 ${subCardBg}`}>
              <label className={`block text-[11px] font-semibold ${bodyText}`}>
                {t.googleAccountLabel}
              </label>
              <input
                type="email"
                value={googleEmailInput}
                onChange={(e) => setGoogleEmailInput(e.target.value)}
                placeholder="name@gmail.com"
                className={`w-full rounded-xl border px-3 py-2 text-xs focus:outline-none ${inputStyle}`}
              />
              <button
                type="button"
                onClick={signInWithGoogle}
                className={`flex w-full items-center justify-center gap-2.5 rounded-xl border px-4 py-2.5 text-xs font-bold transition ${
                  isDark
                    ? "border-[#2F4B44] bg-[#13201D] text-[#EBF2F0] hover:bg-[#192B27]"
                    : "border-[#D4DBD8] bg-white text-[#172220] hover:bg-[#F3F6F5]"
                }`}
              >
                <GoogleIcon />
                <span>{t.googleSignIn}</span>
              </button>
            </div>

            <div className="flex items-center gap-3 text-[11px] uppercase tracking-wider">
              <span
                className={`h-px flex-1 ${
                  isDark ? "bg-[#233833]" : "bg-[#E2E6E4]"
                }`}
              />
              <span className={mutedText}>{t.orDivider}</span>
              <span
                className={`h-px flex-1 ${
                  isDark ? "bg-[#233833]" : "bg-[#E2E6E4]"
                }`}
              />
            </div>

            <form onSubmit={signInWithEmail} className="space-y-3.5">
              <div>
                <label
                  className={`mb-1 block text-xs font-semibold ${bodyText}`}
                >
                  {t.emailLabel}
                </label>
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="name@clinic.ge"
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none ${inputStyle}`}
                />
              </div>

              <div>
                <label
                  className={`mb-1 block text-xs font-semibold ${bodyText}`}
                >
                  {t.passwordLabel}
                </label>
                <input
                  type="password"
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="••••••••"
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none ${inputStyle}`}
                />
              </div>

              {authError && (
                <div className="rounded-xl border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-500">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                className="w-full rounded-xl bg-[#14453D] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1A5A4F]"
              >
                {t.signIn}
              </button>
            </form>

            <button
              type="button"
              onClick={quickDemoLogin}
              className={`w-full rounded-xl border px-4 py-2 text-xs font-semibold ${
                isDark
                  ? "border-[#28403A] bg-[#0E1816] text-[#68D3B8] hover:bg-[#162622]"
                  : "border-[#D4DBD8] bg-[#F3F6F5] text-[#14453D] hover:bg-[#E7EFEA]"
              }`}
            >
              {t.demoLogin}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen transition-colors ${pageBg}`}>
      <header
        className={`sticky top-0 z-10 border-b backdrop-blur-xs ${
          isDark
            ? "border-[#233833] bg-[#13201D]/95"
            : "border-[#E2E6E4] bg-white/95"
        }`}
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-6 py-3.5">
          <div className="flex items-center gap-3">
            <ClinicFlowLogo size={38} />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold">{t.appTitle}</h1>
                {authProvider === "GOOGLE" && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#28403A] px-2 py-0.5 text-[10px] font-semibold">
                    <GoogleIcon />
                    Google
                  </span>
                )}
              </div>
              <p className={`text-xs ${mutedText}`}>{userEmail}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* სივრცის გადამრთველი: თანამშრომელი | პაციენტი */}
            <div
              className={`flex rounded-xl border p-0.5 text-[11px] font-bold ${
                isDark
                  ? "border-[#28403A] bg-[#0C1412]"
                  : "border-[#D4DBD8] bg-[#FAF9F6]"
              }`}
            >
              <button
                type="button"
                onClick={() => switchRole("STAFF")}
                className={`rounded-lg px-2.5 py-1 ${
                  role === "STAFF" ? "bg-[#14453D] text-white" : mutedText
                }`}
              >
                {t.roleStaff}
              </button>
              <button
                type="button"
                onClick={() => switchRole("PATIENT")}
                className={`rounded-lg px-2.5 py-1 ${
                  role === "PATIENT" ? "bg-[#14453D] text-white" : mutedText
                }`}
              >
                {t.rolePatient}
              </button>
            </div>

            {/* ენის გადამრთველი */}
            <div
              className={`flex rounded-xl border p-0.5 text-[11px] font-bold ${
                isDark
                  ? "border-[#28403A] bg-[#0C1412]"
                  : "border-[#D4DBD8] bg-[#FAF9F6]"
              }`}
            >
              <button
                type="button"
                onClick={() => toggleLang("KA")}
                className={`rounded-lg px-2.5 py-1 ${
                  lang === "KA" ? "bg-[#14453D] text-white" : mutedText
                }`}
              >
                ქარ
              </button>
              <button
                type="button"
                onClick={() => toggleLang("EN")}
                className={`rounded-lg px-2.5 py-1 ${
                  lang === "EN" ? "bg-[#14453D] text-white" : mutedText
                }`}
              >
                ENG
              </button>
            </div>

            {/* Light / Dark გადამრთველი */}
            <div
              className={`flex rounded-xl border p-0.5 text-[11px] font-bold ${
                isDark
                  ? "border-[#28403A] bg-[#0C1412]"
                  : "border-[#D4DBD8] bg-[#FAF9F6]"
              }`}
            >
              <button
                type="button"
                onClick={() => toggleTheme("LIGHT")}
                className={`rounded-lg px-2.5 py-1 ${
                  theme === "LIGHT" ? "bg-[#14453D] text-white" : mutedText
                }`}
              >
                Light
              </button>
              <button
                type="button"
                onClick={() => toggleTheme("DARK")}
                className={`rounded-lg px-2.5 py-1 ${
                  theme === "DARK" ? "bg-[#14453D] text-white" : mutedText
                }`}
              >
                Dark
              </button>
            </div>

            {role === "STAFF" && (
              <>
                <label
                  className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                    isDark
                      ? "border-[#28403A] bg-[#0E1816] text-[#C5D5D0] hover:bg-[#172824]"
                      : "border-[#D4DBD8] bg-[#FAF9F6] text-[#2E3D3A] hover:bg-[#EFF3F1]"
                  }`}
                >
                  {t.csvImport}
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
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                    isDark
                      ? "border-[#28403A] bg-[#0E1816] text-[#C5D5D0] hover:bg-[#172824]"
                      : "border-[#D4DBD8] bg-[#FAF9F6] text-[#2E3D3A] hover:bg-[#EFF3F1]"
                  }`}
                >
                  {t.csvExport}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={signOut}
              className="rounded-xl border border-rose-400/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-500 hover:bg-rose-500/20"
            >
              {t.signOut}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 p-6">
        {role === "STAFF" ? (
          <>
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className={`rounded-2xl border p-4 ${cardBg}`}>
                <div className={`text-xs font-medium ${mutedText}`}>
                  {t.kpiScheduled}
                </div>
                <div className="mt-1.5 text-2xl font-bold">
                  {totalScheduledGel} ₾
                </div>
                <div className={`mt-1 text-[11px] ${mutedText}`}>
                  {t.kpiActiveVisits(activeVisits.length)}
                </div>
              </div>

              <div
                className={`rounded-2xl border p-4 ${
                  isDark
                    ? "border-rose-500/35 bg-[#13201D]"
                    : "border-rose-200 bg-white"
                }`}
              >
                <div className="text-xs font-medium text-rose-500">
                  {t.kpiHighRisk}
                </div>
                <div className="mt-1.5 text-2xl font-bold text-rose-500">
                  {highRiskGel} ₾
                </div>
                <div className="mt-1 text-[11px] text-rose-400">
                  {t.kpiHighCount(highRiskVisits.length)}
                </div>
              </div>

              <div
                className={`rounded-2xl border p-4 ${
                  isDark
                    ? "border-[#275247] bg-[#102621]"
                    : "border-[#BBD8D1] bg-[#EDF6F3]"
                }`}
              >
                <div
                  className={`text-xs font-semibold ${
                    isDark ? "text-[#62D2B7]" : "text-[#14453D]"
                  }`}
                >
                  {t.kpiProtected}
                </div>
                <div
                  className={`mt-1.5 text-2xl font-bold ${
                    isDark ? "text-[#7CE0C7]" : "text-[#14453D]"
                  }`}
                >
                  {protectedRevenue} ₾
                </div>
                <div
                  className={`mt-1 text-[11px] ${
                    isDark ? "text-[#8DC4B7]" : "text-[#226459]"
                  }`}
                >
                  {t.kpiProtectedSub}
                </div>
              </div>

              <div className={`rounded-2xl border p-4 ${cardBg}`}>
                <div className={`text-xs font-medium ${mutedText}`}>
                  {t.kpiWaitlist}
                </div>
                <div className="mt-1.5 text-2xl font-bold">
                  {t.kpiWaitlistCount(waitlist.length)}
                </div>
                <div className={`mt-1 text-[11px] ${mutedText}`}>
                  {t.kpiWaitlistSub}
                </div>
              </div>
            </section>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
              <section
                className={`space-y-4 rounded-2xl border p-5 lg:col-span-7 ${cardBg}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-bold">{t.scheduleTitle}</h2>
                  <div
                    className={`flex gap-1 rounded-xl p-1 text-[11px] ${
                      isDark ? "bg-[#0C1412]" : "bg-[#F2F4F3]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setFilter("ALL")}
                      className={`rounded-lg px-2.5 py-1 font-semibold ${
                        filter === "ALL"
                          ? isDark
                            ? "bg-[#1A2F2A] text-[#68D3B8]"
                            : "bg-white text-[#14453D]"
                          : mutedText
                      }`}
                    >
                      {t.filterAll}
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilter("HIGH")}
                      className={`rounded-lg px-2.5 py-1 font-semibold ${
                        filter === "HIGH"
                          ? isDark
                            ? "bg-[#2E181B] text-rose-400"
                            : "bg-white text-rose-700"
                          : mutedText
                      }`}
                    >
                      {t.filterHigh}
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilter("CONFIRMED")}
                      className={`rounded-lg px-2.5 py-1 font-semibold ${
                        filter === "CONFIRMED"
                          ? isDark
                            ? "bg-[#1A2F2A] text-[#68D3B8]"
                            : "bg-white text-[#14453D]"
                          : mutedText
                      }`}
                    >
                      {t.filterConfirmed}
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  {visibleVisits.map((v) => {
                    const factors = getRiskFactors(v, lang);
                    return (
                      <div
                        key={v.id}
                        className={`space-y-2.5 rounded-xl border p-3.5 ${subCardBg}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="rounded-md bg-[#14453D] px-2 py-0.5 font-mono text-xs font-semibold text-white">
                                {v.time}
                              </span>
                              <span className="text-sm font-bold">
                                {v.patient}
                              </span>
                            </div>
                            <div className={`mt-1 text-xs ${bodyText}`}>
                              {v.department} • {v.doctor} •{" "}
                              <span className="font-semibold">{v.fee} ₾</span>
                            </div>
                            <div className={`text-[11px] ${mutedText}`}>
                              {v.phone} •{" "}
                              {v.status === "CONFIRMED"
                                ? t.statusConfirmed
                                : v.status === "CANCELLED"
                                  ? t.statusCancelled
                                  : t.statusScheduled}
                            </div>
                          </div>

                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              v.riskLevel === "HIGH"
                                ? "bg-rose-500/15 text-rose-500"
                                : v.riskLevel === "MEDIUM"
                                  ? "bg-amber-500/15 text-amber-500"
                                  : "bg-emerald-500/15 text-emerald-500"
                            }`}
                          >
                            {v.riskScore}% ({v.riskLevel})
                          </span>
                        </div>

                        <div
                          className={`h-1.5 w-full overflow-hidden rounded-full ${
                            isDark ? "bg-[#20332E]" : "bg-[#E3E7E5]"
                          }`}
                        >
                          <div
                            className={`h-full ${
                              v.riskLevel === "HIGH"
                                ? "bg-rose-500"
                                : v.riskLevel === "MEDIUM"
                                  ? "bg-amber-500"
                                  : "bg-emerald-500"
                            }`}
                            style={{ width: `${v.riskScore}%` }}
                          />
                        </div>

                        <div className="flex flex-wrap gap-1">
                          {factors.map((f, i) => (
                            <span
                              key={i}
                              className={`rounded border px-2 py-0.5 text-[10px] ${
                                isDark
                                  ? "border-[#233833] bg-[#13201D] text-[#B6C8C3]"
                                  : "border-[#E5E9E7] bg-white text-[#465552]"
                              }`}
                            >
                              {f}
                            </span>
                          ))}
                        </div>

                        {v.status === "CANCELLED" ? (
                          <div className="rounded-lg bg-rose-500/15 px-2.5 py-1.5 text-xs font-semibold text-rose-500">
                            {t.statusCancelled}
                            {v.replacedBy
                              ? ` • ${t.replacedBy(v.replacedBy)}`
                              : ""}
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {v.status !== "CONFIRMED" && (
                              <button
                                type="button"
                                onClick={() => confirmVisit(v.id, "Staff")}
                                className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                                  isDark
                                    ? "bg-[#193831] text-[#68D3B8] hover:bg-[#21473E]"
                                    : "bg-[#E6F2EE] text-[#14453D] hover:bg-[#D4E9E2]"
                                }`}
                              >
                                {t.btnConfirm}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => cancelAndReplace(v.id)}
                              className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                                isDark
                                  ? "border-[#28403A] bg-[#13201D] text-[#C5D5D0] hover:bg-[#1B2C28]"
                                  : "border-[#D4DBD8] bg-white text-[#2E3D3A] hover:bg-[#F2F4F3]"
                              }`}
                            >
                              {t.btnCancelReplace}
                            </button>
                            <button
                              type="button"
                              onClick={() => requestSms(v)}
                              className="rounded-lg bg-[#14453D] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#1A5A4F]"
                            >
                              {t.btnAiSms}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div
                  className={`rounded-2xl border p-3.5 text-xs ${plusBoxStyle}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setAddFormOpen((prev) => !prev)}
                      className={`flex items-center gap-2 font-bold ${
                        isDark ? "text-[#68D3B8]" : "text-[#14453D]"
                      }`}
                    >
                      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#14453D] text-sm font-bold text-white">
                        {addFormOpen ? "−" : "+"}
                      </span>
                      <span>{t.addPatientTitle}</span>
                    </button>

                    {addedBanner && (
                      <span
                        className={`font-semibold ${
                          isDark ? "text-[#68D3B8]" : "text-[#14453D]"
                        }`}
                      >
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
                          placeholder={t.namePlaceholder}
                          className={`rounded-lg border px-2.5 py-1.5 ${inputStyle}`}
                        />
                        <input
                          type="text"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder={t.phonePlaceholder}
                          className={`rounded-lg border px-2.5 py-1.5 ${inputStyle}`}
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={time}
                          onChange={(e) => setTime(e.target.value)}
                          placeholder={t.timePlaceholder}
                          className={`rounded-lg border px-2.5 py-1.5 ${inputStyle}`}
                        />
                        <input
                          type="text"
                          value={department}
                          onChange={(e) => setDepartment(e.target.value)}
                          placeholder={t.deptPlaceholder}
                          className={`rounded-lg border px-2.5 py-1.5 ${inputStyle}`}
                        />
                        <input
                          type="number"
                          value={fee}
                          onChange={(e) => setFee(Number(e.target.value))}
                          placeholder={t.feePlaceholder}
                          className={`rounded-lg border px-2.5 py-1.5 ${inputStyle}`}
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={doctor}
                          onChange={(e) => setDoctor(e.target.value)}
                          placeholder={t.doctorPlaceholder}
                          className={`rounded-lg border px-2.5 py-1.5 ${inputStyle}`}
                        />
                        <input
                          type="number"
                          min={0}
                          value={leadDays}
                          onChange={(e) => setLeadDays(Number(e.target.value))}
                          placeholder={t.daysPlaceholder}
                          className={`rounded-lg border px-2.5 py-1.5 ${inputStyle}`}
                        />
                        <input
                          type="number"
                          min={0}
                          value={pastNoShows}
                          onChange={(e) =>
                            setPastNoShows(Number(e.target.value))
                          }
                          placeholder={t.noShowsPlaceholder}
                          className={`rounded-lg border px-2.5 py-1.5 ${inputStyle}`}
                        />
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <label
                          className={`flex items-center gap-1.5 ${bodyText}`}
                        >
                          <input
                            type="checkbox"
                            checked={smsConfirmed}
                            onChange={(e) => setSmsConfirmed(e.target.checked)}
                            className="accent-[#14453D]"
                          />
                          {t.smsConfirmedLabel}
                        </label>

                        <button
                          type="submit"
                          className="rounded-xl bg-[#14453D] px-3.5 py-1.5 font-semibold text-white hover:bg-[#1A5A4F]"
                        >
                          {t.addBtn}
                        </button>
                      </div>
                    </form>
                  )}
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => setOpenLogs((p) => !p)}
                    className={`text-xs font-semibold underline ${
                      isDark ? "text-[#68D3B8]" : "text-[#14453D]"
                    }`}
                  >
                    {openLogs ? t.hideLogs : t.showLogs(logs.length)}
                  </button>
                  {openLogs && (
                    <ul
                      className={`mt-2 space-y-1 rounded-xl border p-3 text-xs ${subCardBg} ${bodyText}`}
                    >
                      {logs.length === 0 ? (
                        <li>{t.emptyLogs}</li>
                      ) : (
                        logs.map((item, idx) => <li key={idx}>• {item}</li>)
                      )}
                    </ul>
                  )}
                </div>
              </section>

              <section
                className={`space-y-3.5 rounded-2xl border p-5 lg:col-span-5 ${cardBg}`}
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold">
                    {t.waitlistTitle(waitlist.length)}
                  </h2>
                  <span className={`text-[11px] ${mutedText}`}>
                    {t.waitlistBadge}
                  </span>
                </div>
                <p className={`text-xs ${mutedText}`}>{t.waitlistDesc}</p>

                <div className="space-y-3">
                  {waitlist.map((w) => (
                    <div
                      key={w.id}
                      className={`space-y-1.5 rounded-xl border p-3.5 ${subCardBg}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold">{w.patient}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            isDark
                              ? "bg-[#193831] text-[#68D3B8]"
                              : "bg-[#E6F2EE] text-[#14453D]"
                          }`}
                        >
                          {w.match}%
                        </span>
                      </div>
                      <div className={`text-xs ${bodyText}`}>
                        {w.department} • {w.fee} ₾
                      </div>
                      <div className={`text-[11px] ${mutedText}`}>{w.phone}</div>
                      <div
                        className={`rounded-lg border px-2.5 py-1 text-[11px] ${
                          isDark
                            ? "border-[#233833] bg-[#13201D] text-[#B6C8C3]"
                            : "border-[#E5E9E7] bg-white text-[#465552]"
                        }`}
                      >
                        {w.note}
                      </div>
                    </div>
                  ))}
                </div>

                <div
                  className={`rounded-2xl border p-3.5 text-xs ${plusBoxStyle}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setWaitlistFormOpen((prev) => !prev)}
                      className={`flex items-center gap-2 font-bold ${
                        isDark ? "text-[#68D3B8]" : "text-[#14453D]"
                      }`}
                    >
                      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#14453D] text-sm font-bold text-white">
                        {waitlistFormOpen ? "−" : "+"}
                      </span>
                      <span>{t.addCandidateTitle}</span>
                    </button>

                    {wlBanner && (
                      <span
                        className={`font-semibold ${
                          isDark ? "text-[#68D3B8]" : "text-[#14453D]"
                        }`}
                      >
                        {wlBanner}
                      </span>
                    )}
                  </div>

                  {waitlistFormOpen && (
                    <form
                      onSubmit={addWaitlistCandidate}
                      className="mt-3 space-y-2.5"
                    >
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <input
                          type="text"
                          required
                          value={wlPatient}
                          onChange={(e) => setWlPatient(e.target.value)}
                          placeholder={t.namePlaceholder}
                          className={`rounded-lg border px-2.5 py-1.5 ${inputStyle}`}
                        />
                        <input
                          type="text"
                          value={wlPhone}
                          onChange={(e) => setWlPhone(e.target.value)}
                          placeholder={t.phonePlaceholder}
                          className={`rounded-lg border px-2.5 py-1.5 ${inputStyle}`}
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={wlDepartment}
                          onChange={(e) => setWlDepartment(e.target.value)}
                          placeholder={t.deptPlaceholder}
                          className={`rounded-lg border px-2.5 py-1.5 ${inputStyle}`}
                        />
                        <input
                          type="number"
                          value={wlFee}
                          onChange={(e) => setWlFee(Number(e.target.value))}
                          placeholder={t.feePlaceholder}
                          className={`rounded-lg border px-2.5 py-1.5 ${inputStyle}`}
                        />
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={wlMatch}
                          onChange={(e) => setWlMatch(Number(e.target.value))}
                          placeholder={t.matchPlaceholder}
                          className={`rounded-lg border px-2.5 py-1.5 ${inputStyle}`}
                        />
                      </div>

                      <input
                        type="text"
                        value={wlNote}
                        onChange={(e) => setWlNote(e.target.value)}
                        placeholder={t.notePlaceholder}
                        className={`w-full rounded-lg border px-2.5 py-1.5 ${inputStyle}`}
                      />

                      <div className="flex justify-end pt-1">
                        <button
                          type="submit"
                          className="rounded-xl bg-[#14453D] px-3.5 py-1.5 font-semibold text-white hover:bg-[#1A5A4F]"
                        >
                          {t.addBtn}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </section>
            </div>
          </>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            <section
              className={`space-y-4 rounded-2xl border p-5 lg:col-span-7 ${cardBg}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold">
                    {t.patientPortalTitle}
                  </h2>
                  <p className={`text-xs ${mutedText}`}>{t.patientPortalSub}</p>
                </div>

                <div className="flex items-center gap-2">
                  <label className={`text-xs font-semibold ${bodyText}`}>
                    {t.selectPatientLabel}:
                  </label>
                  <select
                    value={selectedPatient}
                    onChange={(e) => {
                      setSelectedPatient(e.target.value);
                      setPatientNotice("");
                    }}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold focus:outline-none ${inputStyle}`}
                  >
                    {patientProfiles.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {patientNotice && (
                <div
                  className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${plusBoxStyle} ${
                    isDark ? "text-[#68D3B8]" : "text-[#14453D]"
                  }`}
                >
                  {patientNotice}
                </div>
              )}

              <h3 className="text-sm font-bold">{t.myVisitsTitle}</h3>

              <div className="space-y-3">
                {myVisits.length === 0 ? (
                  <div
                    className={`rounded-xl border p-4 text-xs ${subCardBg} ${mutedText}`}
                  >
                    {t.noMyVisits}
                  </div>
                ) : (
                  myVisits.map((v) => (
                    <div
                      key={v.id}
                      className={`space-y-2.5 rounded-xl border p-4 ${subCardBg}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="rounded-md bg-[#14453D] px-2 py-0.5 font-mono text-xs font-semibold text-white">
                              {v.time}
                            </span>
                            <span className="text-sm font-bold">
                              {v.department}
                            </span>
                          </div>
                          <div className={`mt-1 text-xs ${bodyText}`}>
                            {v.doctor} • {v.fee} ₾ • {v.phone}
                          </div>
                        </div>

                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            v.status === "CONFIRMED"
                              ? "bg-emerald-500/15 text-emerald-500"
                              : v.status === "CANCELLED"
                                ? "bg-rose-500/15 text-rose-500"
                                : "bg-amber-500/15 text-amber-500"
                          }`}
                        >
                          {v.status === "CONFIRMED"
                            ? t.statusConfirmed
                            : v.status === "CANCELLED"
                              ? t.statusCancelled
                              : t.statusScheduled}
                        </span>
                      </div>

                      {v.status !== "CANCELLED" && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {v.status !== "CONFIRMED" && (
                            <button
                              type="button"
                              onClick={() => confirmVisit(v.id, "Patient")}
                              className="rounded-xl bg-[#14453D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1A5A4F]"
                            >
                              {t.btnConfirm}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => cancelFromPatient(v.id)}
                            className="rounded-xl border border-rose-400/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-500 hover:bg-rose-500/20"
                          >
                            {t.btnCancelPatient}
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </section>

            <section
              className={`space-y-4 rounded-2xl border p-5 lg:col-span-5 ${cardBg}`}
            >
              <h2 className="text-sm font-bold">{t.bookVisitTitle}</h2>
              <form
                onSubmit={bookFromPatientPortal}
                className="space-y-3 text-xs"
              >
                <div>
                  <label className={`mb-1 block font-semibold ${bodyText}`}>
                    {t.timePlaceholder}
                  </label>
                  <input
                    type="text"
                    value={bookTime}
                    onChange={(e) => setBookTime(e.target.value)}
                    placeholder="16:30"
                    className={`w-full rounded-xl border px-3 py-2 ${inputStyle}`}
                  />
                </div>

                <div>
                  <label className={`mb-1 block font-semibold ${bodyText}`}>
                    {t.deptPlaceholder}
                  </label>
                  <input
                    type="text"
                    value={bookDepartment}
                    onChange={(e) => setBookDepartment(e.target.value)}
                    placeholder={t.deptPlaceholder}
                    className={`w-full rounded-xl border px-3 py-2 ${inputStyle}`}
                  />
                </div>

                <div>
                  <label className={`mb-1 block font-semibold ${bodyText}`}>
                    {t.doctorPlaceholder}
                  </label>
                  <input
                    type="text"
                    value={bookDoctor}
                    onChange={(e) => setBookDoctor(e.target.value)}
                    placeholder={t.doctorPlaceholder}
                    className={`w-full rounded-xl border px-3 py-2 ${inputStyle}`}
                  />
                </div>

                <div>
                  <label className={`mb-1 block font-semibold ${bodyText}`}>
                    {t.phonePlaceholder}
                  </label>
                  <input
                    type="text"
                    value={bookPhone}
                    onChange={(e) => setBookPhone(e.target.value)}
                    placeholder={t.phonePlaceholder}
                    className={`w-full rounded-xl border px-3 py-2 ${inputStyle}`}
                  />
                </div>

                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#14453D] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1A5A4F]"
                >
                  {t.bookVisitBtn}
                </button>
              </form>
            </section>
          </div>
        )}
      </main>

      {/* დამალული Gemini აგენტი — პატარა AI ლოგოს ნიშნით კუთხეში */}
      <div className="fixed bottom-5 right-5 z-30 flex flex-col items-end gap-3">
        {aiOpen && (
          <section
            className={`w-[340px] sm:w-[380px] rounded-2xl border p-4 shadow-xl ${cardBg}`}
          >
            <div
              className={`flex items-center justify-between border-b pb-2.5 ${
                isDark ? "border-[#233833]" : "border-[#E5E9E7]"
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#14453D] text-xs font-bold text-white">
                  AI
                </span>
                <div>
                  <h2 className="text-xs font-bold">{t.aiTitle}</h2>
                  <p className={`text-[10px] ${mutedText}`}>Gemini Agent</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAiOpen(false)}
                aria-label="Close"
                className={`rounded-lg px-2 py-1 text-xs font-bold ${mutedText}`}
              >
                ×
              </button>
            </div>

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {t.chips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => void sendQuestion(chip)}
                  className={`rounded-full border px-2.5 py-1 text-[10px] font-medium ${
                    isDark
                      ? "border-[#28403A] bg-[#0E1816] text-[#C5D5D0] hover:border-[#68D3B8]"
                      : "border-[#D4DBD8] bg-[#FAF9F6] text-[#2E3D3A] hover:border-[#14453D]"
                  }`}
                >
                  {chip}
                </button>
              ))}
            </div>

            <div
              className={`mt-2.5 max-h-[260px] space-y-2 overflow-y-auto rounded-xl border p-2.5 ${subCardBg}`}
            >
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-xl p-2.5 text-xs leading-relaxed ${
                    m.role === "user"
                      ? "ml-5 bg-[#14453D] text-white"
                      : isDark
                        ? "mr-2 border border-[#233833] bg-[#13201D] text-[#EBF2F0]"
                        : "mr-2 border border-[#E5E9E7] bg-white text-[#172220]"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{m.text}</p>
                  {m.role === "assistant" && m.source && (
                    <div
                      className={`mt-1 font-mono text-[9px] uppercase ${mutedText}`}
                    >
                      {m.source}
                    </div>
                  )}
                </div>
              ))}
              {loadingAi && (
                <div
                  className={`text-xs font-medium ${
                    isDark ? "text-[#68D3B8]" : "text-[#14453D]"
                  }`}
                >
                  {t.aiThinking}
                </div>
              )}
            </div>

            <form onSubmit={handleChatSubmit} className="mt-3 flex gap-1.5">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder={t.aiPlaceholder}
                className={`flex-1 rounded-xl border px-3 py-1.5 text-xs focus:outline-none ${inputStyle}`}
              />
              <button
                type="submit"
                disabled={loadingAi}
                className="rounded-xl bg-[#14453D] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1A5A4F] disabled:opacity-50"
              >
                {t.aiSend}
              </button>
            </form>
          </section>
        )}

        <button
          type="button"
          onClick={() => setAiOpen((prev) => !prev)}
          aria-label="Toggle Gemini Coordinator"
          className="flex h-12 w-12 items-center justify-center rounded-full border border-[#0E332D] bg-[#14453D] text-xs font-extrabold tracking-wide text-white shadow-lg transition hover:scale-105 hover:bg-[#1A5A4F]"
        >
          AI
        </button>
      </div>
    </div>
  );
}
