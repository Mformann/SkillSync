# SkillSync beta privacy operations

**Public contact** — Akyra Studios, Gota, Ahmedabad-382481, mann@akyrastudios.com. The beta owner assigns a named duty responder and a backup with independent mailbox and provider-console access before opening registration. Keep their names and escalation details in the private duty roster. Confirm any legally required grievance officer designation and publish the officer's authorised business details.

## Open registration

Install [the signup hook](../backend/scripts/before_beta_signup.sql) in the dedicated SkillSync Supabase project and select it under Authentication → Hooks → Before User Created. It checks the same versioned adult declaration as signup and the API. Coordinate the API, web build and hook version when releasing new terms. Test one missing declaration and one accepted declaration in a disposable project. Existing users declare eligibility at their next workspace visit. Data controls remain accessible. The declaration records the user’s statement and terms version. The beta owner should have counsel assess whether additional age assurance is needed for the intended audience. [Supabase hook documentation](https://supabase.com/docs/guides/auth/auth-hooks/before-user-created-hook)

## Process a closure request

1. Support opens a restricted case and replies to the address already verified on the Supabase identity. Ask for an explicit confirmation of permanent closure in that reply thread. Verify the original project and account UUID in the admin console. Handle lost-mailbox requests through account recovery. Do not collect passwords, access tokens or resume attachments.
2. Offer the in-app export. Record the original UUID and time, any required preservation and its basis. Resolve preservation obligations before erasing live records. Use the operator’s approved database connection for the same environment.
3. Remove the verified identity in the Supabase admin console. Record success or verify prior removal on retry. From the backend directory run `python -m scripts.close_beta_account revoke-links ORIGINAL_UUID`. It asks for typed confirmation. Check that an existing passport URL has stopped working. Restrict case access to any such link and exclude it from ordinary logs.
4. Previously issued access tokens can remain usable through their configured lifetime. Record the maximum valid access-token lifetime at removal, allow for clock tolerance and drain any in-flight work before final erasure. Confirm the original identity is absent, a refresh cannot create another session and an old session can no longer access SkillSync. Use a disposable identity for rehearsals. Never request the user's token. [Supabase user deletion and tokens](https://supabase.com/docs/guides/auth/managing-user-data)
5. Run `python -m scripts.close_beta_account purge ORIGINAL_UUID` to erase application records, including any created before the session expired. Both commands can be repeated. Resume an interrupted case at the last verified step using the original UUID, even if someone registers again with the same address. Verify the relevant app tables and shares, request processor deletion where applicable, and track exceptions and backup expiry. Reapply completed deletions before reopening a restored backup.
6. Send completion confirmation to the verified requester, identifying live deletion, any retained categories, reason and expected expiry. Minimise the closure record and set its own deletion date. A drafted email or a click on “Request account closure” does not complete the operation.

## Verify the providers for this deployment

| Service | Data and purpose | Operator evidence needed |
|---|---|---|
| Supabase Auth and Postgres | Identity, session management, extracted resumes and workspace data | Project region, current DPA and subprocessors, session lifetime, backup retention, restore and deletion procedure, incident contact |
| Render | API requests, temporary upload processing, application and infrastructure logs | Actual API region (blueprint specifies Oregon), proxy buffering, routing/access log settings and retention, restricted log export, escalation channel |
| Vercel | Web hosting, connection metadata and routed paths including public share links | Edge/request-log access, URL redaction or exclusion, retention, incident contact and DPA |
| Groq | Opt-in resume analysis or current interview coaching request | Organisation-specific retention and training settings, applicable terms/DPA and subprocessors, incident and deletion contact |
| Google Fonts | Browser IP and connection metadata on font requests | Check browser traffic at release and keep the notice aligned with the font delivery method |

Record each setting's verified value, date, evidence location, owner and review date in the restricted deployment register. Check feed permissions for each employer source. Do not publish guessed retention periods or processor assurances. Address free-plan logging or retrieval gaps before relying on that plan for required records.

## Respond to an incident

Start a timestamped case when an incident is noticed or reported. The primary responder coordinates containment and reporting. The backup takes over when the primary is unavailable. Use the internal duty roster to reach the operator and legal decision-maker. Preserve relevant evidence with restricted access. Application request logs use a generated request ID, route template and status. Inspect vendor logs separately for raw URLs or sensitive payloads.

For an entity covered by the CERT-In directions, classify the incident against the reportable categories immediately. Report qualifying incidents within six hours of noticing or being informed, with the information available, then supplement the report. Maintain the designated point of contact. Verify the required rolling 180-day ICT logs, location/jurisdiction obligations and retrievability with counsel and each hosting provider. An ordinary frontend analytics dashboard is insufficient evidence of retention. [CERT-In directions](https://www.cert-in.org.in/PDF/CERT-In_Directions_70B_28.04.2022.pdf) · [Reporting FAQs](https://www.cert-in.org.in/PDF/FAQs_on_CyberSecurityDirections_May2022.pdf)

For a tabletop exercise use a fictional discovery time of 10:00 IST. Record the initial report deadline of 16:00 IST for a qualifying incident. Have the backup locate the reporting channel, retrieve a redacted request record, and draft an initial report with known facts, containment and follow-up contact. Keep external notifications disabled for the exercise. Track DPDP notifications separately as their provisions commence. [DPDP Rules](https://egazette.gov.in/WriteReadData/2025/267650.pdf)
