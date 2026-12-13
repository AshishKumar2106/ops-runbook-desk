# Imported rows show duplicates
## Confirm the duplicate signature
Symptoms: repeated lot rows, duplicate import records, double CSV rows, same lot and depot appears twice.
Expected evidence: import job ID, original sheet name, duplicate key, affected row count.
## Inspect without altering source records
Compare lot number and depot together; a lot number alone may be shared across depots.
Check for extra spaces, inconsistent casing, zero padding or accidental repeated header rows.
Compare the rejected-row log and the import preview. Do not delete source rows without the data owner's approval.
## Prepare a clean retry
Save a working copy and list only the rows verified as duplicate.
Run an import preview, then record accepted and rejected counts before any approved production import.
