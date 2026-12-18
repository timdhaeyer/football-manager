---
name: privacy-and-security-review
description: Review Football Manager changes to network requests, Voetbal Vlaanderen, uploads, storage, sharing, DOM rendering of untrusted data, dependencies, or GitHub Actions for privacy and security regressions.
---

# Privacy and security review

1. Trace changed data from input to storage, rendering, network, or share/export. Check the browser network
   panel with the optional Voetbal Vlaanderen feature unused and then enabled. Expect only same-origin
   requests plus the public Voetbal Vlaanderen site and its crest image host when used. Check that requests
   contain no local squad or match data, and that blocking the integration leaves core flows usable. Reject
   analytics, telemetry, and remote assets outside that policy.
2. Verify squad imports and crest uploads are validated and processed locally. Check that invalid files
   leave existing data intact and that private data or images only leave the app through an explicit
   share/export. Use fictional data and check affected persistence, reset, and deletion paths.
3. Treat imported files, user text, URLs, and third-party responses as untrusted. Render text with
   `textContent` or DOM APIs, not HTML interpolation. Check URL destinations and protocols before use;
   reject unsafe HTML sinks and unnecessary dependencies. If a dependency is essential, review its
   provenance, license, and runtime footprint.
4. For Actions changes, trace each trigger to checkout, token permissions, and any deployment or upload.
   Keep fork PR checks on `pull_request` with a read-only effective token, no secrets, and no persisted
   checkout credentials. Grant only the job permissions needed; never run untrusted PR code with elevated
   credentials or use `pull_request_target` to bypass fork restrictions.
5. Compare the observed behavior with README's Privacy and Voetbal Vlaanderen sections. Update affected
   English and Dutch guides if user-facing behavior changes. Report the affected flow, data, and impact;
   use the private reporting route in `SECURITY.md` for vulnerabilities.
