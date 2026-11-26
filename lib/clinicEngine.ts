export type RiskLevel = "LOW" | "MEDIUM" | "HIGH";

export interface AppointmentItem {
  id: string;
  patientName: string;
  phone: string;
  specialty: string;
  timeSlot: string;
  leadDays: number;
  smsReceived: boolean;
  previousNoShows: number;
  age: number;
  chronicCondition: boolean;
  feeGel: number;
  riskScore: number;
  riskLevel: RiskLevel;
  status: "CONFIRMED" | "AT_RISK" | "CANCELLED" | "FILLED_FROM_WAITLIST";
  replacedBy?: string;
}

export interface WaitlistCandidate {
  id: string;
  patientName: string;
  phone: string;
  preferredSpecialty: string;
  flexibility: "HIGH" | "MEDIUM";
  urgency: "HIGH" | "MEDIUM" | "LOW";
  age: number;
  feeGel: number;
  matchScore: number;
}

export interface SimulationLog {
  id: string;
  timestamp: string;
  type: "RISK_ALERT" | "CANCELLATION" | "WAITLIST_FILL" | "AI_MESSAGE" | "CSV_IMPORT";
  message: string;
}

export function calculateNoShowRisk(input: {
  leadDays: number;
  smsReceived: boolean;
  previousNoShows: number;
  age: number;
  chronicCondition?: boolean;
}): { riskScore: number; riskLevel: RiskLevel } {
  let score = 14;

  if (input.leadDays >= 21) score += 28;
  else if (input.leadDays >= 10) score += 18;
  else if (input.leadDays >= 4) score += 9;
  else score -= 4;

  if (!input.smsReceived) {
    score += input.leadDays >= 5 ? 16 : 8;
  } else {
    score -= 10;
  }

  score += Math.min(input.previousNoShows * 16, 40);

  if (input.age < 26) score += 8;
  else if (input.age >= 60) score -= 6;

  if (input.chronicCondition) {
    score -= 5;
  }

  const clamped = Math.max(5, Math.min(96, Math.round(score)));
  const riskLevel: RiskLevel =
    clamped >= 68 ? "HIGH" : clamped >= 40 ? "MEDIUM" : "LOW";

  return { riskScore: clamped, riskLevel };
}

export function computeWaitlistMatch(
  candidate: Omit<WaitlistCandidate, "matchScore">,
  slotSpecialty: string
): number {
  let match = 60;
  if (candidate.preferredSpecialty.toLowerCase() === slotSpecialty.toLowerCase()) {
    match += 20;
  } else {
    match += 5;
  }

  if (candidate.flexibility === "HIGH") match += 12;
  else match += 5;

  if (candidate.urgency === "HIGH") match += 8;
  else if (candidate.urgency === "MEDIUM") match += 4;

  return Math.min(99, match);
}

export const INITIAL_APPOINTMENTS: AppointmentItem[] = [
  {
    id: "APT-101",
    patientName: "ნინო ბერიძე",
    phone: "+995 599 12 34 56",
    specialty: "კარდიოლოგია",
    timeSlot: "10:00",
    leadDays: 22,
    smsReceived: false,
    previousNoShows: 2,
    age: 29,
    chronicCondition: false,
    feeGel: 95,
    status: "AT_RISK",
    ...calculateNoShowRisk({
      leadDays: 22,
      smsReceived: false,
      previousNoShows: 2,
      age: 29,
      chronicCondition: false,
    }),
  },
  {
    id: "APT-102",
    patientName: "გიორგი კაპანაძე",
    phone: "+995 577 45 89 10",
    specialty: "თერაპია",
    timeSlot: "11:00",
    leadDays: 3,
    smsReceived: true,
    previousNoShows: 0,
    age: 54,
    chronicCondition: true,
    feeGel: 70,
    status: "CONFIRMED",
    ...calculateNoShowRisk({
      leadDays: 3,
      smsReceived: true,
      previousNoShows: 0,
      age: 54,
      chronicCondition: true,
    }),
  },
  {
    id: "APT-103",
    patientName: "მარიამ ლომიძე",
    phone: "+995 555 88 21 33",
    specialty: "ენდოკრინოლოგია",
    timeSlot: "12:30",
    leadDays: 16,
    smsReceived: false,
    previousNoShows: 1,
    age: 24,
    chronicCondition: false,
    feeGel: 85,
    status: "AT_RISK",
    ...calculateNoShowRisk({
      leadDays: 16,
      smsReceived: false,
      previousNoShows: 1,
      age: 24,
      chronicCondition: false,
    }),
  },
  {
    id: "APT-104",
    patientName: "დავით მელაძე",
    phone: "+995 591 67 02 19",
    specialty: "ნევროლოგია",
    timeSlot: "14:00",
    leadDays: 6,
    smsReceived: true,
    previousNoShows: 1,
    age: 41,
    chronicCondition: true,
    feeGel: 90,
    status: "CONFIRMED",
    ...calculateNoShowRisk({
      leadDays: 6,
      smsReceived: true,
      previousNoShows: 1,
      age: 41,
      chronicCondition: true,
    }),
  },
  {
    id: "APT-105",
    patientName: "ელენე ჯაფარიძე",
    phone: "+995 598 30 44 71",
    specialty: "კარდიოლოგია",
    timeSlot: "15:30",
    leadDays: 2,
    smsReceived: true,
    previousNoShows: 0,
    age: 63,
    chronicCondition: true,
    feeGel: 95,
    status: "CONFIRMED",
    ...calculateNoShowRisk({
      leadDays: 2,
      smsReceived: true,
      previousNoShows: 0,
      age: 63,
      chronicCondition: true,
    }),
  },
];

export const INITIAL_WAITLIST: WaitlistCandidate[] = [
  {
    id: "WL-201",
    patientName: "თამარ გელაშვილი",
    phone: "+995 595 11 90 42",
    preferredSpecialty: "კარდიოლოგია",
    flexibility: "HIGH",
    urgency: "HIGH",
    age: 47,
    feeGel: 95,
    matchScore: 98,
  },
  {
    id: "WL-202",
    patientName: "ლუკა სანიკიძე",
    phone: "+995 571 23 56 89",
    preferredSpecialty: "ენდოკრინოლოგია",
    flexibility: "HIGH",
    urgency: "MEDIUM",
    age: 33,
    feeGel: 85,
    matchScore: 94,
  },
  {
    id: "WL-203",
    patientName: "ქეთევან წერეთელი",
    phone: "+995 568 74 12 05",
    preferredSpecialty: "თერაპია",
    flexibility: "MEDIUM",
    urgency: "HIGH",
    age: 58,
    feeGel: 70,
    matchScore: 88,
  },
];

export function parseKaggleCsvToAppointments(csvText: string): AppointmentItem[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) return [];

  const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
  const idx = (names: string[]) =>
    headers.findIndex((h) => names.some((n) => h.includes(n)));

  const ageIdx = idx(["age"]);
  const smsIdx = idx(["sms_received", "sms"]);
  const prevNoShowIdx = idx(["prev", "no_show_count", "history"]);
  const leadIdx = idx(["lead", "days", "waiting"]);
  const specialtyIdx = idx(["specialty", "neighbourhood", "department"]);
  const nameIdx = idx(["patient", "name", "id"]);

  const parsed: AppointmentItem[] = [];
  const sampleNames = [
    "ანა ხარებაშვილი",
    "სანდრო დოლიძე",
    "სოფიო მაისურაძე",
    "ირაკლი ბოლქვაძე",
    "ნატა კვარაცხელია",
  ];
  const specialties = ["კარდიოლოგია", "თერაპია", "ენდოკრინოლოგია", "ნევროლოგია"];
  const slots = ["09:30", "10:30", "11:30", "13:30", "15:00", "16:30"];

  const maxRows = Math.min(lines.length - 1, 8);
  for (let i = 1; i <= maxRows; i++) {
    const cols = lines[i].split(",").map((c) => c.trim());
    const age = ageIdx >= 0 ? Math.max(1, Math.min(100, Number(cols[ageIdx]) || 38)) : 38;
    const smsRaw = smsIdx >= 0 ? cols[smsIdx]?.toLowerCase() : "0";
    const smsReceived = smsRaw === "1" || smsRaw === "true" || smsRaw === "yes";
    const previousNoShows =
      prevNoShowIdx >= 0 ? Math.max(0, Math.min(6, Number(cols[prevNoShowIdx]) || 0)) : i % 3;
    const leadDays =
      leadIdx >= 0 ? Math.max(0, Math.min(60, Math.abs(Number(cols[leadIdx]) || i * 4))) : i * 4;

    const specialty =
      specialtyIdx >= 0 && cols[specialtyIdx]
        ? cols[specialtyIdx]
        : specialties[(i - 1) % specialties.length];

    const patientName =
      nameIdx >= 0 && cols[nameIdx]
        ? `პაციენტი #${cols[nameIdx]}`
        : sampleNames[(i - 1) % sampleNames.length];

    const risk = calculateNoShowRisk({
      leadDays,
      smsReceived,
      previousNoShows,
      age,
      chronicCondition: i % 2 === 0,
    });

    parsed.push({
      id: `CSV-${100 + i}`,
      patientName,
      phone: `+995 599 ${String(100000 + i * 7319).slice(0, 6)}`,
      specialty,
      timeSlot: slots[(i - 1) % slots.length],
      leadDays,
      smsReceived,
      previousNoShows,
      age,
      chronicCondition: i % 2 === 0,
      feeGel: 80 + ((i * 10) % 40),
      status: risk.riskLevel === "HIGH" ? "AT_RISK" : "CONFIRMED",
      ...risk,
    });
  }

  return parsed;
}