# Caventra Technologies website

A clean, responsive static website with eleven services, Caventra Technologies
branding, service filters, mobile navigation, FAQs, Google Sheets
inquiry submission, and an optional local project-brief download.
No build process or dependencies required. Online submissions are temporarily
disabled; visitors can contact us through WhatsApp or LinkedIn.

The visual design uses a dark emerald hero, lime calls to action, category-colored
service cards, a navy process section, a lavender principles panel, warm FAQ
cards, and a bright contact section. Each service has an original inline SVG
icon, also used in the hero artwork. No icon library or external image requests
are required.

Scroll-entry reveals, floating cards, rotating orbits, and icon/button hover
effects respect the visitor's reduced-motion preference. The hero includes a
pause/resume control for animations. Content remains visible without JavaScript
or IntersectionObserver support.

The service-tag marquee pauses on hover or keyboard focus. Pausing animations
or enabling reduced motion turns it into a static, wrapping list; duplicated
scrolling content is hidden from screen readers. Without JavaScript the tags
are static. Contact and footer links open Vijay Raghul's LinkedIn profile in a
new tab without embedding LinkedIn scripts or fetching profile data.

A dedicated profile section highlights Vijay Raghul's public professional
profile without claiming unverified experience, certifications, or results.
LinkedIn blocked automated access, so add a factual biography after supplying
the profile text. WhatsApp links in the profile, contact section, and footer
use the owner-provided public number `+91 9110607052` via
`https://wa.me/919110607052`. Clicking opens WhatsApp; no message is sent
automatically and no third-party widget is embedded.

## Preview

The freelance section includes website building, resume building, and logo
designing with links to `https://topmate.io/vijay_raghul` (the owner's previous
page). The confirmed offer is a **free initial consultation only**, available
November 8, 2026 through May 8, 2027 in India time. Project work is quoted
separately, with scope and availability confirmed before work starts.
JavaScript hides the offer at midnight on May 9, 2027 (UTC+05:30), checking on
page load, page restore, and once a minute. Without JavaScript the explicit
dates remain visible. Remove the dated banner from the HTML after expiry.
Redeploy Apps Script when adding the three new service choices.

Open [index.html](./index.html) directly in your browser.

## Customize before publishing

- The brand mark in [caventra-logo.png](./caventra-logo.png) is cropped from the
  supplied gold logo featuring the selected tagline. It is also used as the
  favicon; replace it if the final logo changes.
- Add your real company email and booking link to the contact section.
- Review the services against your actual capabilities.
- Verify the Google Sheets endpoint and its permissions before accepting
  inquiries. Local downloads are separate and never submit data.

## Connect a new Google Sheet

1. Create a blank sheet at `https://sheets.google.com`. Keep it private; visitors
   do **not** need access to the sheet.
2. In the sheet, open **Extensions > Apps Script**. Paste the contents of
   [google-sheets/Code.gs](./google-sheets/Code.gs) into the script editor.
3. Open **Project Settings > Script Properties** and add `SPREADSHEET_ID`.
   Its value is the ID between `/d/` and `/edit` in your sheet URL. Do not put
   Google credentials, tokens, or the spreadsheet ID into the website.
4. Save and run `setupInquirySheet` from the Apps Script editor. Authorize the
   script with your Google account. It creates an `Inquiries` tab with:
   **Received at | Name | Email | Service | Project brief | Request ID**.
   Do not rename or reorder these headers.
5. Choose **Deploy > New deployment > Web app**:
   - **Execute as:** Me (the account with access to the sheet).
   - **Who has access:** Anyone, so unauthenticated website visitors can submit.
   - If your Workspace policy forbids anonymous web apps, use a server-side
     endpoint with a supported authentication flow instead.
6. Copy the deployed URL ending in `/exec`. In [index.html](./index.html), set:

   ```html
   <meta name="google-sheets-endpoint"
         content="https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec">
   ```

7. Once anonymous endpoint access is working, set the
   `google-sheets-enabled` meta tag in [index.html](./index.html) to `true`
   and publish the static site over HTTPS. Submit a test inquiry from that site
   and confirm both the success message and a matching row in `Inquiries`.
   Retry the unchanged form and confirm there is still only one row.
   A real deployment is required to verify permissions, redirects, and browser
   cross-origin response handling; local mocked tests do not verify Google.
8. When changing the script, update its deployment to a new version using
   **Deploy > Manage deployments**. Saving code alone does not update `/exec`.

The form posts JSON using a `text/plain` request to avoid a CORS preflight.
It reads the JSON confirmation; it never uses `no-cors` or treats an unreadable
response as success. If Google returns a login page or a cross-origin failure,
check the deployment's anonymous access and use browser network diagnostics.
Do not work around it by disabling browser security or claiming a save without
a confirmation. Use a same-origin server proxy if your Google configuration
does not permit readable responses.

### Data handling and limits

- Only valid submissions are stored, with a server timestamp and unique request
  ID. Failed validation is rejected, not logged as an inquiry.
- Locking protects concurrent writes. Unchanged retries reuse the same request
  ID during this page visit, avoiding duplicates after an uncertain connection.
  Editing fields or reloading starts a new submission.
- Server validation enforces field lengths, service choices, and email format.
  Spreadsheet-formula prefixes are escaped before saving.
- Backend failures return explicit errors; details remain in Apps Script
  execution logs. The website retains the form and never pretends it sent email.
- This is an anonymous write-only endpoint, not a full database or anti-spam
  system. It does not expose stored rows, but anyone with its URL can attempt
  submissions. Monitor quotas and spam, restrict sheet sharing, establish a
  retention policy, and add verified CAPTCHA/rate limiting via a server proxy
  before using it for high-volume traffic. Never add a private key to frontend
  code as an anti-spam measure.
- The form explains storage in Google Sheets. Avoid collecting secrets or
  sensitive personal data; add your company's full privacy notice before launch.
- The local download button saves a file only. It neither sends nor logs a row.

### Backend tests

Open [tests/google-sheets.html](./tests/google-sheets.html) directly in a browser.
It runs the actual Apps Script code against in-memory Google API stubs and
checks validation, storage failures, formula escaping, headers, and retry
deduplication. It does not call Google or modify a real sheet.

## Hosting

Upload [index.html](./index.html), [styles.css](./styles.css),
[script.js](./script.js), and [caventra-logo.png](./caventra-logo.png) to any static host.

Fonts load from Google Fonts with system fallbacks when offline. No analytics,
cookies, or third-party scripts are included. Core content and FAQs work without
JavaScript; filters, mobile menu, form submissions, and brief downloads require
JavaScript. Deploy only the static website files, not the backend or test files.
