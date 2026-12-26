# Setup-attachment created_by INSERT evidence

Fail closed when a `setup_attachments` INSERT omits `created_by`, so
onboarding-import metadata stays attributable at the database boundary.

Additive BEFORE INSERT tip only. Column stays nullable for account-deletion
anonymization (`ON DELETE SET NULL`). Does not rewrite
`save_restaurant_setup`.

Ready re-cut of draft #1316. Migration:
`20261208180000_setup_attachment_created_by_evidence.sql`.
