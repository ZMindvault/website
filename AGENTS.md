# MindVault website: agent context

Read `README.md` first. Authoritative spec: SPEC-15 section 2.1 (Confluence 116981761);
launch gate G11 in SPEC-14 (116948993). Jira: MIN-100.

- Static site only. Only `dist/` is published. Node is a dev-only toolchain (D15-2).
- Zero third-party requests and no JavaScript in the published pages. Do not add CDNs,
  web fonts, analytics or embeds.
- Copy must be true for the iPhone app as built: on-device reading (Apple Vision, Google ML
  Kit for Hindi and Marathi), no AI service sees documents (ADR-005), optional zero-knowledge
  sync to servers in India (ADR-004), keys on the device (ADR-002). No certification claims
  (SOC 2, HIPAA and similar) unless an audit report exists.
- Privacy notice text comes from the app (`content/notices.json`); never edit it here.
- Run `make check` before every PR and paste the summary of `check-report.txt` into the PR.
