import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { renderAsync } from "npm:@react-email/components@0.0.22";
import { WelcomeEmail } from "../_shared/email-templates/welcome.tsx";
import { onboardingLinkExpiry } from "../_shared/onboarding-link.ts";

function escapeHtml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
    if (!RESEND_API_KEY) {
      return new Response(JSON.stringify({ error: "RESEND_API_KEY not configured" }), {
        status: 500,
        headers: corsHeaders,
      });
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: corsHeaders,
      });
    }

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Verify caller is operator
    const supabaseUser = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );
    const { data: claims, error: claimsErr } = await supabaseUser.auth.getUser();
    if (claimsErr || !claims.user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: corsHeaders,
      });
    }

    const { data: roleCheck } = await supabaseAdmin
      .from("user_roles")
      .select("id")
      .eq("user_id", claims.user.id)
      .eq("role", "operator")
      .maybeSingle();

    if (!roleCheck) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: corsHeaders,
      });
    }

    const { tenant_ids, recovery_links } = await req.json();
    if (!Array.isArray(tenant_ids) || tenant_ids.length === 0) {
      return new Response(
        JSON.stringify({ error: "tenant_ids array required" }),
        { status: 400, headers: corsHeaders }
      );
    }

    // Get welcome template
    const { data: template } = await supabaseAdmin
      .from("email_templates")
      .select("subject, body")
      .eq("slug", "welcome")
      .maybeSingle();

    if (!template) {
      return new Response(
        JSON.stringify({ error: "Welcome email template not found (slug: welcome)" }),
        { status: 404, headers: corsHeaders }
      );
    }

    // Get tenants
    const { data: tenants, error: tenantsErr } = await supabaseAdmin
      .from("tenants")
      .select("id, company_name, contact_first_name, contact_last_name, contact_email, user_id")
      .in("id", tenant_ids);
    // Links must target the e-mail of the login account, not a (possibly different) contact e-mail.
    for (const t of (tenants ?? []) as any[]) {
      if (!t.user_id) continue;
      const { data: prof } = await supabaseAdmin.from("profiles").select("email").eq("id", t.user_id).maybeSingle();
      if (prof?.email) t.contact_email = prof.email;
    }

    if (tenantsErr) {
      return new Response(
        JSON.stringify({ error: `Could not load tenants: ${tenantsErr.message}` }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const results: { id: string; status: string; error?: string }[] = [];

    const foundIds = new Set((tenants ?? []).map((t) => t.id));
    for (const id of tenant_ids) {
      if (!foundIds.has(id)) {
        results.push({ id, status: "skipped", error: "tenant not found" });
      }
    }

    for (const tenant of tenants ?? []) {
      if (!tenant.contact_email) {
        results.push({ id: tenant.id, status: "skipped", error: "no contact_email" });
        continue;
      }

      const fullName = [tenant.contact_first_name, tenant.contact_last_name]
        .filter(Boolean)
        .join(" ")
        .trim();
      const name = escapeHtml(fullName || tenant.company_name);
      const companyNameEscaped = escapeHtml(tenant.company_name);
      const subject = template.subject
        .replace(/\{\{company_name\}\}/g, companyNameEscaped)
        .replace(/\{\{name\}\}/g, name);
      const bodyRaw = template.body
        .replace(/\{\{company_name\}\}/g, companyNameEscaped)
        .replace(/\{\{name\}\}/g, name);

      // Convert newlines to <p> tags for proper formatting
      const bodyHtml = bodyRaw
        .replace(/\\n/g, '\n')
        .split(/\n+/)
        .filter((p: string) => p.trim())
        .map((p: string) => `<p style="font-size:14px;color:hsl(215.4,16.3%,46.9%);line-height:1.6;margin:0 0 12px">${p.trim()}</p>`)
        .join("");

      // Use provided recovery link, otherwise create a custom onboarding link.
      // Mail scanners prefetch links, so raw one-time auth links get consumed before
      // the tenant clicks — the onboarding token is only consumed from inside the app.
      let recoveryLink: string | null = recovery_links?.[tenant.id] || null;
      if (!recoveryLink) {
        const expiresAt = onboardingLinkExpiry();
        const { data: tokenRow, error: tokenError } = await supabaseAdmin
          .from("onboarding_tokens")
          .insert({ email: tenant.contact_email, expires_at: expiresAt })
          .select("token")
          .single();
        if (tokenError || !tokenRow?.token) {
          console.error("Failed to create onboarding token:", tokenError);
        } else {
          recoveryLink = `https://post.flexum.dk/set-password?onboarding_token=${tokenRow.token}`;
        }
      }
      const loginUrl = "https://post.flexum.dk/login";


      try {
        // Render branded React Email template
        const html = await renderAsync(
          WelcomeEmail({
            name,
            subject,
            bodyHtml,
            loginUrl,
            recoveryLink,
          })
        );

        const plainText = bodyRaw.replace(/<[^>]*>/g, "");

        // Send directly via Resend API
        const resendRes = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${RESEND_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: "Flexum Coworking <kontakt@flexum.dk>",
            to: [tenant.contact_email],
            subject,
            html,
            text: plainText,
          }),
        });

        const resendBody = await resendRes.json();

        if (!resendRes.ok) {
          throw new Error(`Resend API error ${resendRes.status}: ${JSON.stringify(resendBody)}`);
        }

        // Log successful send
        await supabaseAdmin.from("email_send_log").insert({
          message_id: resendBody.id || crypto.randomUUID(),
          template_name: "welcome",
          recipient_email: tenant.contact_email,
          status: "sent",
          metadata: { tenant_id: tenant.id, provider: "resend" },
        });

        // Update welcome_email_sent_at immediately
        await supabaseAdmin
          .from("tenants")
          .update({ welcome_email_sent_at: new Date().toISOString() })
          .eq("id", tenant.id);

        results.push({ id: tenant.id, status: "sent" });
      } catch (e) {
        // Log failure
        await supabaseAdmin.from("email_send_log").insert({
          template_name: "welcome",
          recipient_email: tenant.contact_email,
          status: "failed",
          error_message: String(e),
          metadata: { tenant_id: tenant.id, provider: "resend" },
        });

        results.push({ id: tenant.id, status: "failed", error: String(e) });
      }
    }

    return new Response(JSON.stringify({ results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500,
      headers: corsHeaders,
    });
  }
});
