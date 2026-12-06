import { Router } from "express";
import { enquirySchema } from "../../src/lib/validations/schemas.js";
import { getSupabaseAdmin } from "../lib/supabase.js";
import { checkRateLimit, hashIp } from "../lib/rateLimit.js";
import { sendEnquiryNotification } from "../lib/email.js";

export const enquiriesRouter = Router();

enquiriesRouter.post("/", async (req, res) => {
  try {
    const forwardedFor = req.headers["x-forwarded-for"];
    const rawIp =
      typeof forwardedFor === "string"
        ? forwardedFor.split(",")[0]?.trim()
        : req.ip;
    const ipHash = hashIp(rawIp || "unknown");

    const limit = checkRateLimit(`enquiry:${ipHash}`, 5, 15 * 60 * 1000);
    if (!limit.allowed) {
      res.setHeader("Retry-After", String(limit.retryAfterSeconds));
      res.status(429).json({
        error: "Too many enquiries sent recently. Please try again shortly.",
      });
      return;
    }

    const parsed = enquirySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? "Invalid enquiry input.",
      });
      return;
    }

    const data = parsed.data;

    // Honeypot spam protection
    if (data.website && data.website.trim().length > 0) {
      res.status(200).json({ ok: true });
      return;
    }

    const supabase = getSupabaseAdmin();
    if (!supabase) {
      res.status(503).json({
        error:
          "Enquiry service is not connected to Supabase yet. Configure SUPABASE_SERVICE_ROLE_KEY.",
      });
      return;
    }

    const { error: dbError } = await supabase.from("enquiries").insert({
      full_name: data.full_name,
      email: data.email,
      phone: data.phone,
      project_type: data.project_type,
      project_location: data.project_location,
      expected_date: data.expected_date || null,
      budget_range: data.budget_range || "",
      description: data.description,
      status: "new",
      private_notes: "",
      ip_hash: ipHash,
    });

    if (dbError) {
      res.status(500).json({
        error: "Unable to save your enquiry right now. Please try again.",
      });
      return;
    }

    await sendEnquiryNotification(data);

    res.status(201).json({
      ok: true,
      message: "Thank you. Your project enquiry has been received.",
    });
  } catch {
    res.status(400).json({ error: "Invalid request payload." });
  }
});
