// Deno Supabase Edge Function to integrate Resend API securely
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface EmailPayload {
  emailType: "welcome" | "reminder" | "insurance" | "summary";
  recipientName: string;
  recipientEmail: string;
  details?: {
    vehicleName?: string;
    mileage?: number;
    dueDate?: string;
    totalCost?: number;
  };
}

serve(async (req) => {
  // Handle CORS
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    if (!RESEND_API_KEY) {
      throw new Error("Missing RESEND_API_KEY environment variable.");
    }

    const { emailType, recipientName, recipientEmail, details } = (await req.json()) as EmailPayload;

    if (!recipientEmail) {
      return new Response(JSON.stringify({ error: "Missing recipientEmail field." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let subject = "";
    let htmlContent = "";

    // Generate templates
    if (emailType === "welcome") {
      subject = "Welcome to AutoCare AI – Drive Smarter";
      htmlContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 12px;">
          <h2 style="color: #6366f1;">Welcome to AutoCare AI, ${recipientName}!</h2>
          <p>We're thrilled to help you keep your vehicles in peak shape. Here's what you can do next:</p>
          <ul>
            <li><strong>Register your garage:</strong> Add your model year, starting mileage, and registration details.</li>
            <li><strong>Log fuel stops:</strong> Calculate exact kilometers per liter changes dynamically.</li>
            <li><strong>Scan warnings & invoices:</strong> Snap dashboard checks or parts logs for AI summaries.</li>
          </ul>
          <p>Drive safely,</p>
          <p><strong>The AutoCare AI Team</strong></p>
        </div>
      `;
    } else if (emailType === "reminder") {
      subject = `Service Reminder: ${details?.vehicleName || 'Vehicle'} oil change due`;
      htmlContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 12px;">
          <h2 style="color: #f59e0b;">Upcoming Service Due</h2>
          <p>Hi ${recipientName},</p>
          <p>This is an automated alert that your vehicle <strong>${details?.vehicleName || 'Toyota RAV4'}</strong> is approaching its service interval milestone:</p>
          <ul>
            <li><strong>Current Mileage:</strong> ${details?.mileage?.toLocaleString() || 'N/A'} km</li>
            <li><strong>Due Date:</strong> ${details?.dueDate || 'N/A'}</li>
          </ul>
          <p>Please log in to your dashboard to record the service invoice or consult our AI diagnostic helper.</p>
          <p>Best regards,</p>
          <p>AutoCare AI Assistant</p>
        </div>
      `;
    } else if (emailType === "insurance") {
      subject = `Policy Alert: Insurance renewal due on ${details?.dueDate || 'N/A'}`;
      htmlContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 12px;">
          <h2 style="color: #3b82f6;">Insurance Expiration Alert</h2>
          <p>Hi ${recipientName},</p>
          <p>Your vehicle policy for <strong>${details?.vehicleName || 'Toyota RAV4'}</strong> is scheduled to expire on <strong>${details?.dueDate || 'N/A'}</strong>.</p>
          <p>Avoid premium lapse penalties by reviewing and updating your Allstate records inside the garage profile.</p>
          <p>Drive safe,</p>
          <p>AutoCare AI Reminders</p>
        </div>
      `;
    } else if (emailType === "summary") {
      subject = "Monthly Maintenance Cost Summary";
      htmlContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 12px;">
          <h2 style="color: #8b5cf6;">Monthly Telemetry Summary</h2>
          <p>Hi ${recipientName},</p>
          <p>Here is your cost and tracking breakdown for last month:</p>
          <ul>
            <li><strong>Vehicle:</strong> ${details?.vehicleName || 'Toyota RAV4'}</li>
            <li><strong>Monthly Expenses:</strong> $${details?.totalCost || '0.00'}</li>
            <li><strong>Logged Milestones:</strong> Odometer reads ${details?.mileage?.toLocaleString() || 'N/A'} km</li>
          </ul>
          <p>Consult your dashboard charts for a full category pie graph analysis.</p>
          <p>Best regards,</p>
          <p>AutoCare AI Analytics</p>
        </div>
      `;
    }

    // Call Resend API via Deno fetch
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "AutoCare AI Alerts <alerts@autocareai.dev>",
        to: [recipientEmail],
        subject: subject,
        html: htmlContent,
      }),
    });

    const responseBody = await res.json();
    return new Response(JSON.stringify(responseBody), {
      status: res.status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
