interface EnquiryEmailPayload {
  full_name: string;
  email: string;
  phone: string;
  project_type: string;
  project_location: string;
  expected_date?: string;
  budget_range?: string;
  description: string;
}

export async function sendEnquiryNotification(
  payload: EnquiryEmailPayload
): Promise<{ sent: boolean; reason?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  const toEmail = process.env.ENQUIRY_NOTIFICATION_EMAIL || process.env.ADMIN_EMAIL;
  const fromEmail = process.env.ENQUIRY_FROM_EMAIL || "onboarding@resend.dev";

  if (!apiKey || !toEmail) {
    return { sent: false, reason: "Email provider not configured" };
  }

  const lines = [
    `New Project Enquiry — ${payload.full_name}`,
    "",
    `Name: ${payload.full_name}`,
    `Email: ${payload.email}`,
    `Phone / WhatsApp: ${payload.phone}`,
    `Project Type: ${payload.project_type}`,
    `Location: ${payload.project_location}`,
    `Expected Date: ${payload.expected_date || "Not specified"}`,
    `Budget Range: ${payload.budget_range || "Not specified"}`,
    "",
    "Description:",
    payload.description,
  ];

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        reply_to: payload.email,
        subject: `New Portfolio Enquiry: ${payload.project_type} — ${payload.full_name}`,
        text: lines.join("\n"),
      }),
    });

    if (!response.ok) {
      return { sent: false, reason: `Resend HTTP ${response.status}` };
    }
    return { sent: true };
  } catch {
    return { sent: false, reason: "Email request failed" };
  }
}
