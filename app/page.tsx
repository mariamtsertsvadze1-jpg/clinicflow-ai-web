interface ExternalAgentPayload {
  mode: "SMS" | "CHAT";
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
  appointmentsCount: number;
  waitlistCount: number;
  highRiskCount: number;
  protectedRevenueGel: number;
}

interface AgentUiResponse {
  reply: string;
  source: string;
  model?: string;
}

export async function callClinicAgent(
  payload: ExternalAgentPayload
): Promise<AgentUiResponse> {
  const externalUrl = process.env.NEXT_PUBLIC_AGENT_URL?.trim();

  if (externalUrl) {
    try {
      const res = await fetch(externalUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data = await res.json();
        const replyText =
          typeof data?.reply === "string"
            ? data.reply.trim()
            : typeof data?.response === "string"
              ? data.response.trim()
              : typeof data?.text === "string"
                ? data.text.trim()
                : "";

        if (replyText) {
          return {
            reply: replyText,
            source: data?.source || "EXTERNAL_AGENT",
            model: data?.model,
          };
        }
      }
    } catch (err) {
      console.error("External agent call failed, falling back:", err);
    }
  }

  // სარეზერვო გამოძახება არსებულ /api/agent მარშრუტზე
  const fallbackRes = await fetch("/api/agent", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (fallbackRes.ok) {
    const fallbackData = await fallbackRes.json();
    if (fallbackData?.reply) {
      return {
        reply: fallbackData.reply,
        source: fallbackData.source || "FALLBACK_AGENT",
        model: fallbackData.model,
      };
    }
  }

  return {
    reply:
      payload.mode === "SMS"
        ? `გამარჯობა ${payload.appointment?.patientName || "პაციენტო"}, გთხოვთ დაადასტუროთ ვიზიტი (${payload.appointment?.timeSlot || "დღეს"}).`
        : `დაგეგმილია ${payload.appointmentsCount} ვიზიტი, მაღალი რისკის: ${payload.highRiskCount}, Waitlist-ში: ${payload.waitlistCount}, დაცული შემოსავალი: ${payload.protectedRevenueGel} ₾.`,
    source: "FALLBACK_AGENT",
  };
}
