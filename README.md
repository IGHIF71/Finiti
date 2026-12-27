# finiti

## Deployment
Import this repository in Netlify using main. The build command and publish directory are set in netlify.toml; the build copies only approved website assets to dist. Enable form detection and redeploy. Test the waitlist submission and confirmation redirect.

## Before public launch
Finalize the privacy notice with operator identity, contact, retention and deletion/consent withdrawal procedures. Configure notifications and unsubscribe handling. Confirm actual app differentiators and review desktop/mobile rendering. Do not collect real registrations until privacy procedures are finalized.

## Privacy policy readiness
The public policy page is a prelaunch draft. Confirm the legal operator, privacy email, actual Google Cloud log retention, Netlify waitlist retention and exports, and consent/unsubscribe/deletion request process before accepting public registrations. Verify app-specific controls and the planned retention schedule against live systems before enabling app registration. Implement a real in-app account deletion flow and an external request page, with identity verification and processor deletion; do not treat the policy page as an implemented deletion mechanism. Obtain jurisdiction-specific legal review, validate applicable sensitive-data consent, tracking/SDKs, and safety disclosure requirements, and update the published policy and app-store disclosures accordingly.

## Compatibility explorer
`explore.html` uses the static aggregate dataset `data/demographics.json`. It covers the United States, all 50 states and D.C. Census data (2024 ACS 1-year B12002) measures adult age, sex and marital status jointly. Religion (Pew 2023–24 RLS, CC0 state table plus published national shares) is a separate marginal; modeled results multiply the Census subgroup by the area religion share, explicitly assuming independence. No actual dating profiles or individual records are represented. Filtering runs in a Netlify function. Only selected criteria are submitted to calculate rounded aggregate results; the application does not store them or add tracking. The source dataset is excluded from the deployed static directory. It is still available in the public GitHub repository and original public sources; repeated aggregate queries may reveal data. Run `python scripts/build_demographics.py data/demographics.json` to regenerate the data. National faith-specific figures are sourced in the explorer and specified in the script; review them before any update. The website does not predict actual dating availability.

### Expanded explorer (phases 1–2)
- 2024 PUMS weighted joint sample counts by Census sex, age, marital status, mutually exclusive race/Hispanic origin, education, enrolment, and own children in household (female-only). Under 30 sample records suppressed.
- 2020–2024 ACS B12002 city/town and ZCTA aggregates: 64,696 population-bearing geographies. City search is state-scoped; ZIP is a national ZCTA search. Local geographic estimates do not support other filters.
- 2024 CDC BRFSS weighted valid-response estimates for cigarette smoking, vaping, alcohol, exercise, cannabis use and sexual orientation. Tennessee absent; optional modules require at least 500 valid respondents and 85% coverage in a state; categories with fewer than 50 respondents omitted. National core shares exclude Tennessee. Cannabis use covers all methods, not specifically smoking.
- 2024 NHIS national sexual orientation (weighted valid responses), plus 2023–24 SAMHSA NSDUH Table 3 past-month cannabis use (any/none) for all 50 states, D.C. and U.S. BRFSS detailed cannabis frequency is retained where supported; the two surveys may report different rates.
- 2021–2023 NHANES measured height (national, by Census sex where sample permits) and Gallup 2024 national ideology. Williams Institute 2025 adult transgender state estimates (Tables 4–5: overall adult prevalence multiplied by reported identity proportions). These apply only with Any Census sex.
- Separate survey shares are marginal, not joint, and may not be representative of the selected demographic subgroup. Only illustrative products are returned, not matching singles.
- Source aggregates are bundled into the Netlify function via included_files, excluded from dist, and are still visible in the public repo. There is no download endpoint. Source processing scripts are in scripts/demographic-sources/ and use files downloaded from the linked public sources. Run node scripts/test-explorer.mjs to check core API behavior.

## Discover filter catalog
`discover.html` describes the app's free filter options and dealbreaker availability based on the supplied app filter screen. City browsing has a weekly free allowance and optional rewarded ads. Do not conflate the catalog with the public demographic explorer; unsupported public-data categories are not estimated. Confirm the advertising provider, SDK, data practices and required disclosures before app launch.
