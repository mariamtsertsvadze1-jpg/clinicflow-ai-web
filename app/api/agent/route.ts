import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

interface AgentRequestBody {
  mode?: "SMS" | "CHAT";
  prompt?: string;
  appointment?: {
    id?: string;
    patientName?: string;
    specialty?: string;
    timeSlot?: string;
    leadDays?: number;
    smsReceived?: boolean;
    previousNoShows?: number;
    riskScore?: number;
    riskLevel?: string;
    feeGel?: number;
  };
  appointmentsCount?: number;
  waitlistCount?: number;
  highRiskCount?: number;
  protectedRevenueGel?: number;
}

function buildFallbackResponse(body: AgentRequestBody): {
  reply: string;
  source: "FALLBACK_AGENT";
} {
  if (body.mode === "SMS") {
    const apt = body.appointment;
    const name = apt?.patientName || "პაციენტო";
    const specialty = apt?.specialty || "კონსულტაციაზე";
    const slot = apt?.timeSlot || "დღეს";
    const reply = `გამარჯობა ${name}, შეგახსენებთ თქვენს ვიზიტს (${specialty}, ${slot}). გთხოვთ, დაადასტუროთ დასწრება ან შეგვატყობინოთ ცვლილების შესახებ, რათა ადგილი სხვა პაციენტს გადავცეთ.`;
    return { reply, source: "FALLBACK_AGENT" };
  }

  const totalApt = body.appointmentsCount ?? 0;
  const waitlist = body.waitlistCount ?? 0;
  const highRisk = body.highRiskCount ?? 0;
  const protectedGel = body.protectedRevenueGel ?? 0;

  const reply = `სტატუსის შეჯამება: დაგეგმილია ${totalApt} ვიზიტი (მათ შორის მაღალი რისკის: ${highRisk}), Waitlist-შია ${waitlist} კანდიდატი, ხოლო დაცული შემოსავალი შეადგენს ${protectedGel} ₾-ს. რეკომენდაცია: გაუქმების ან მაღალი რისკის შემთხვევაში გამოიყენეთ Waitlist-ით სლოტის შევსება და გაგზავნეთ SMS შეხსენება.`;
  return { reply, source: "FALLBACK_AGENT" };
}

async function resolveTextModels(ai: GoogleGenAI): Promise<string[]> {
  const discovered: string[] = [];
  try {
    const pager = await ai.models.list();
    for await (const model of pager) {
      const name = model?.name || "";
      const shortName = name.replace(/^models\//, "");
      if (!shortName) continue;

      const isExcluded =
        shortName.includes("image") ||
        shortName.includes("embedding") ||
        shortName.includes("imagen") ||
        shortName.includes("veo") ||
        shortName.includes("audio") ||
        shortName.includes("tts") ||
        shortName.includes("aqa");

      if (shortName.includes("gemini") && !isExcluded) {
        discovered.push(shortName);
      }
    }
  } catch (err) {
    console.error("Failed to list available models:", err);
  }

  const preferredOrder = [
    "gemini-2.5-flash-lite",
    "gemini-2.5-flash",
    "gemini-3.1-flash-lite",
  ];

  const ordered: string[] = [];
  for (const preferred of preferredOrder) {
    if (discovered.includes(preferred)) {
      ordered.push(preferred);
    }
  }
  for (const item of discovered) {
    if (!ordered.includes(item)) {
      ordered.push(item);
    }
  }

  return ordered;
}

export async function POST(req: NextRequest) {
  let body: AgentRequestBody = {};
  try {
    body = (await req.json()) as AgentRequestBody;
  } catch {
    body = {};
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    return NextResponse.json(buildFallbackResponse(body));
  }

  const ai = new GoogleGenAI({ apiKey });

  const systemInstruction =
    body.mode === "SMS"
      ? "შენ ხარ კლინიკის AI კოორდინატორი. დაწერე მოკლე, თავაზიანი და მკაფიო SMS შეხსენება ქართულად (მაქსიმუმ 2 წინადადება), რომელიც პაციენტს სთხოვს ვიზიტის დადასტურებას ან დროულ გაფრთხილებას გაუქმების შემთხვევაში."
      : "შენ ხარ ClinicFlow AI კლინიკის ოპერაციული ასისტენტი. უპასუხე ქართულად, მოკლედ, პრაქტიკულად და ციფრებზე დაყრდნობით (No-Show რისკი, Waitlist-ით ჩანაცვლება, დაცული შემოსავალი ლარებში).";

  const userContent =
    body.mode === "SMS"
      ? `მოამზადე SMS შეხსენება პაციენტისთვის: ${JSON.stringify(body.appointment || {})}`
      : `კონტექსტი: ვიზიტები=${body.appointmentsCount ?? 0}, მაღალი რისკი=${body.highRiskCount ?? 0}, Waitlist=${body.waitlistCount ?? 0}, დაცული შემოსავალი=${body.protectedRevenueGel ?? 0} ₾. მომხმარებლის კითხვა: ${body.prompt || "შეაჯამე დღევანდელი მდგომარეობა"}`;

  const modelsToTry = await resolveTextModels(ai);

  for (const model of modelsToTry) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: userContent,
        config: {
          systemInstruction,
          temperature: 0.4,
        },
      });

      const text = response.text?.trim();
      if (text) {
        return NextResponse.json({
          reply: text,
          source: "GEMINI_AI",
          model,
        });
      }
    } catch (error) {
      console.error(`Gemini model error (${model}):`, error);
    }
  }

  return NextResponse.json(buildFallbackResponse(body));
}
