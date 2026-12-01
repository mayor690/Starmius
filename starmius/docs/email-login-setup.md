# Setting up emailed sign-in codes (step by step)

Customers who choose "Sign in with an emailed code" receive a 6-digit one-time code by email. This guide gets that working on your live site.

## Do you need a domain email? Can you use Gmail?

Short answer: you need a domain, and a plain Gmail address will not work for this.

- **Sending to your customers** needs an email service (we use Resend). To send to anyone, the service must be allowed to send "from" a domain you own. You cannot verify `gmail.com`, because Google owns it.
- **Resend's free test sender** (`onboarding@resend.dev`) only delivers to the email you signed up with. It is for testing, not for customers.
- **Gmail's own SMTP** (an "app password") is a poor fit: it is capped at a few hundred messages a day, and messages sent as `@gmail.com` through other tools are often marked as spam. Our site also sends through an email service, not SMTP.
- **A domain is cheap**: about $10 to $15 a year for a `.com`. You can buy it at Cloudflare itself (Domain Registration), where DNS is already set up.
- **You can still read mail in Gmail.** Cloudflare Email Routing (free) forwards `hello@yourdomain.com` to your Gmail, so you do not need a mailbox plan.

Until the domain is ready, customers can sign in with **Google** (already set up) or continue as a guest. The email-code form stays hidden in production until the keys below are added.

## Steps

### 1. Get a domain
1. Cloudflare dashboard, **Domain Registration, Register Domains**. Pick a name such as `starmiusskincare.com`.
2. Pay. The domain appears in your Cloudflare account with DNS ready.

### 2. Put the shop on your domain (recommended)
1. **Workers & Pages**, open `starmius`, **Settings, Domains & Routes, Add, Custom domain**.
2. Enter `yourdomain.com` (and `www.yourdomain.com` if you like). Cloudflare creates the records.
3. In **Settings, Variables and secrets, Build**, set `NEXT_PUBLIC_SITE_URL` to `https://yourdomain.com` and redeploy.

### 3. Add the domain to Google sign-in
1. Google Cloud Console, **APIs & Services, Credentials**, open your OAuth Web client.
2. Under **Authorised JavaScript origins**, add `https://yourdomain.com` (and `https://www.yourdomain.com`). Keep the `workers.dev` address and `http://localhost:5173` for testing.
3. Save. Changes can take a few minutes. You do not need the client secret.

### 4. Set up Resend
1. Create a free account at https://resend.com.
2. **Domains, Add Domain.** Use a sending subdomain such as `mail.yourdomain.com`. It keeps your main domain's reputation separate.
3. Resend shows DNS records (an SPF record, DKIM records, and an MX record). On Cloudflare DNS, choose Resend's automatic setup if offered, or add each record yourself under **DNS, Records**. Set the proxy to **DNS only** (grey cloud) for these.
4. Click **Verify** in Resend. It usually turns green within minutes.
5. **API Keys, Create API Key.** Choose **Sending access** and limit it to your domain. Copy the key once.

### 5. Add the keys to the site (running variables, not build)
In Cloudflare, `starmius`, **Settings, Variables and secrets, Add**:

| Name | Type | Value |
| --- | --- | --- |
| `RESEND_API_KEY` | Secret | the key from step 4 |
| `EMAIL_FROM` | Text | `Starmius <login@mail.yourdomain.com>` |
| `AUTH_SECRET` | Secret | a long random value (generate with `openssl rand -base64 32`) |

`EMAIL_FROM` must use the domain you verified. Save and deploy.

### 6. Test it
1. Sign in to `/admin`, open **Settings, Team & system, Run system check**. "Emailed codes" should say the codes go through Resend, and the Google line should be green.
2. Open `/account` in a private window, choose "Email me a code", and use an address you control.
3. If the email does not arrive, look in spam. In Resend, **Logs** shows whether the message was sent or refused.

### 7. Optional: receive and reply with your domain
1. Cloudflare, your domain, **Email, Email Routing**. Create `hello@yourdomain.com` and forward it to your Gmail. Verify the destination.
2. In the dashboard, **Settings, Contact & social**, set the contact email to `hello@yourdomain.com`.

## Troubleshooting

| Problem | Likely cause |
| --- | --- |
| The email form is missing on the sign-in page | `RESEND_API_KEY` or `EMAIL_FROM` is not saved, or the site was not redeployed |
| "We could not send the email just now" | The domain is not verified in Resend, or `EMAIL_FROM` uses a different domain |
| Code emails land in spam | DKIM or SPF is not verified yet, or the sender looks new. Mark a few as "Not spam" and send from a subdomain |
| Google button missing | `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is not a build variable, or the site has not been rebuilt |
| Google says the origin is not allowed | The site address is missing under Authorised JavaScript origins |

## About "OTP or PIN"
The code is a 6-digit one-time code sent by email. It works for 10 minutes, once, with 5 tries. Text-message codes (SMS) need a paid provider and are not part of this setup.
