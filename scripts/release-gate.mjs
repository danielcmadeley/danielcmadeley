export function assertReleaseReady() {
  throw new Error(
    "Release blocked: approve three case studies and one article, confirm public contact details and domain, then complete docs/release-checklist.md before enabling public builds. npm run build creates a noindex review build.",
  );
}
