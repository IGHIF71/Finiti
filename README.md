# finiti

## Deployment
Import this repository in Netlify using main. The build command and publish directory are set in netlify.toml; the build copies only approved website assets to dist. Enable form detection and redeploy. Test the waitlist submission and confirmation redirect.

## Before public launch
Finalize the privacy notice with operator identity, contact, retention and deletion/consent withdrawal procedures. Configure notifications and unsubscribe handling. Confirm actual app differentiators and review desktop/mobile rendering. Do not collect real registrations until privacy procedures are finalized.

## Privacy policy readiness
The public policy page is a prelaunch draft. Confirm the legal operator, privacy email, actual Google Cloud log retention, Netlify waitlist retention and exports, and consent/unsubscribe/deletion request process before accepting public registrations. Verify app-specific controls and the planned retention schedule against live systems before enabling app registration. Implement a real in-app account deletion flow and an external request page, with identity verification and processor deletion; do not treat the policy page as an implemented deletion mechanism. Obtain jurisdiction-specific legal review, validate applicable sensitive-data consent, tracking/SDKs, and safety disclosure requirements, and update the published policy and app-store disclosures accordingly.

## Compatibility explorer
`explore.html` uses the static aggregate dataset `data/demographics.json`. It covers the United States, all 50 states and D.C. Census data (2024 ACS 1-year B12002) measures adult age, sex and marital status jointly. Religion (Pew 2023–24 RLS, CC0 state table plus published national shares) is a separate marginal; modeled results multiply the Census subgroup by the area religion share, explicitly assuming independence. No actual dating profiles or individual records are represented. Filtering runs in a Netlify function. Only selected criteria are submitted to calculate rounded aggregate results; the application does not store them or add tracking. The source dataset is excluded from the deployed static directory. It is still available in the public GitHub repository and original public sources; repeated aggregate queries may reveal data. Run `python scripts/build_demographics.py data/demographics.json` to regenerate the data. National faith-specific figures are sourced in the explorer and specified in the script; review them before any update. The website does not predict actual dating availability.

## Discover filter catalog
`discover.html` describes the app's free filter options and dealbreaker availability based on the supplied app filter screen. City browsing has a weekly free allowance and optional rewarded ads. Do not conflate the catalog with the public demographic explorer; unsupported public-data categories are not estimated. Confirm the advertising provider, SDK, data practices and required disclosures before app launch.
