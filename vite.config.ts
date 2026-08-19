import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  
  return {
    plugins: [
      react(),
      {
        name: 'local-email-proxy',
        configureServer(server) {
          server.middlewares.use(async (req, res, next) => {
            if (req.url === '/api/send-email' && req.method === 'POST') {
              let body = '';
              req.on('data', chunk => {
                body += chunk;
              });
              req.on('end', async () => {
                try {
                  const { emailType, recipientName, recipientEmail, details } = JSON.parse(body);
                  
                  const RESEND_API_KEY = env.VITE_RESEND_API_KEY;

                  if (!RESEND_API_KEY) {
                    throw new Error("VITE_RESEND_API_KEY is not defined in the environment.");
                  }

                  let subject = "";
                  let htmlContent = "";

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

                  // Call Resend API
                  const resendRes = await fetch("https://api.resend.com/emails", {
                    method: "POST",
                    headers: {
                      "Authorization": `Bearer ${RESEND_API_KEY}`,
                      "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                      from: "onboarding@resend.dev",
                      to: [recipientEmail],
                      subject: subject,
                      html: htmlContent,
                    }),
                  });

                  const responseBody = await resendRes.json();
                  res.writeHead(resendRes.status, { 'Content-Type': 'application/json' });
                  res.end(JSON.stringify(responseBody));
                } catch (error: any) {
                  res.writeHead(500, { 'Content-Type': 'application/json' });
                  res.end(JSON.stringify({ error: error.message }));
                }
              });
            } else {
              next();
            }
          });
        }
      }
    ],
  };
})


