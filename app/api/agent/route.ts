import { NextRequest, NextResponse } from "next/server";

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

async function listCleanTextModels(apiKey: string): Promise<string[]> {
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`,
      { cache: "no-store" }
    );
    if (!res.ok) return [];

    const data = await res.json();
    const models: Array<{ name?: string; supportedGenerationMethods?: string[] }> =
      Array.isArray(data?.models) ? data.models : [];

    const candidates: string[] = [];

    for (const m of models) {
      const shortName = (m.name || "").replace(/^models\//, "");
      const methods = m.supportedGenerationMethods || [];

      if (!shortName) continue;
      if (methods.length > 0 && !methods.includes("generateContent")) continue;

      const blocked =
        shortName.includes("image") ||
        shortName.includes("audio") ||
        shortName.includes("tts") ||
        shortName.includes("embedding") ||
        shortName.includes("imagen") ||
        shortName.includes("veo") ||
        shortName.includes("aqa") ||
        shortName.includes("live") ||
        shortName.includes("native");

      if (shortName.startsWith("gemini-") && !blocked) {
        candidates.push(shortName);
      }
    }

    const priority = [
      "gemini-2.5-flash-lite",
      "gemini-2.5-flash",
      "gemini-2.0-flash-lite",
      "gemini-2.0-flash",
      "gemini-1.5-flash",
    ];

    const sorted: string[] = [];
    for (const p of priority) {
      if (candidates.includes(p)) sorted.push(p);
    }
    for (const c of candidates) {
      if (!sorted.includes(c)) sorted.push(c);
    }

    return sorted.slice(0, 3);
  } catch (err) {
    console.error("Failed to list models via REST:", err);
    return [];
  }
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

  const systemInstruction =
    body.mode === "SMS"
      ? "შენ ხარ კლინიკის AI კოორდინატორი. დაწერე მოკლე, თავაზიანი და მკაფიო SMS შეხსენება ქართულად (მაქსიმუმ 2 წინადადება), რომელიც პაციენტს სთხოვს ვიზიტის დადასტურებას ან დროულ გაფრთხილებას გაუქმების შემთხვევაში."
      : "შენ ხარ ClinicFlow AI კლინიკის ოპერაციული ასისტენტი. უპასუხე ქართულად, მოკლედ, პრაქტიკულად და ციფრებზე დაყრდნობით (No-Show რისკი, Waitlist-ით ჩანაცვლება, დაცული შემოსავალი ლარებში).";

  const userContent =
    body.mode === "SMS"
      ? `მოამზადე SMS შეხსენება პაციენტისთვის: ${JSON.stringify(body.appointment || {})}`
      : `კონტექსტი: ვიზიტები=${body.appointmentsCount ?? 0}, მაღალი რისკი=${body.highRiskCount ?? 0}, Waitlist=${body.waitlistCount ?? 0}, დაცული შემოსავალი=${body.protectedRevenueGel ?? 0} ₾. მომხმარებლის კითხვა: ${body.prompt || "შეაჯამე დღევანდელი მდგომარეობა"}`;

  const models = await listCleanTextModels(apiKey);

  for (const model of models) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: systemInstruction }],
            },
            contents: [
              {
                role: "user",
                parts: [{ text: userContent }],
              },
            ],
            generationConfig: {
              temperature: 0.4,
            },
          }),
        }
      );

      if (!response.ok) {
        const errText = await response.text();
        console.error(`REST Gemini error (${model}) [${response.status}]:`, errText);
        continue;
      }

      const data = await response.json();
      const text: string | undefined =
        data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

      if (text) {
        return NextResponse.json({
          reply: text,
          source: "GEMINI_AI",
          model,
        });
      }
    } catch (error) {
      console.error(`REST fetch error (${model}):`, error);
    }
  }

  return NextResponse.json(buildFallbackResponse(body));
}
