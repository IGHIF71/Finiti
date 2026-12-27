# Rebuilding the public demographic aggregates
The files in data/ are derived aggregates, not individual survey records. Run from the repository root. Requires Python 3, pandas, NumPy, and pdftotext. The output directory is .demographic-work, not the public dist folder.

1. Create .demographic-work. Run download.py to obtain the published ACS PUMS, ACS 5-year B12002, CDC BRFSS ASCII, and NHANES XPT files.
2. Save ACS 2024 5-year B12002 group metadata from https://api.census.gov/data/2024/acs/acs5/groups/B12002.json as labels.json; download the 2024 ACS 5-year summary file geography reference (pipe-delimited, fields NAME and GEO_ID) as geo.txt. Save the 2024 BRFSS ASCII file layout from https://www.cdc.gov/brfss/annual_data/2024/llcp_varlayout_table_2024.html as layout.html.
3. Run pums_process.py, local_process.py, and survey_process.py. Copy pums_shards and local_shards into data/. The BRFSS and NHANES shares and Gallup ideology are written to survey.json.
4. Obtain the Williams Institute August 2025 report at https://williamsinstitute.law.ucla.edu/wp-content/uploads/Trans-Pop-Update-Aug-2025.pdf and use pdftotext -layout to save trans.txt in .demographic-work. Run gender_process.py to finish survey.json, then copy it to data/.
5. Run node scripts/test-explorer.mjs. Verify source definitions and survey coverage if updating the source years.
