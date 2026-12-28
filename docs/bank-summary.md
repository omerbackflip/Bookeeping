# Bank summary configuration

Table 5 defines payment categories. Table 9 defines bank accounts separately for each company:

| Field in table 9 | Meaning |
| --- | --- |
| `table_code` | Unique configuration row code |
| `description` | Bank/account display name |
| `textValue` | Exact company name, matching the book's `company` |
| `numeric` | Bank account's `cust_id` |

Manage these rows through Table List → חשבונות בנק לפי חברה. Only accounts configured for the selected company are included. The bank selector includes accounts with no records. Missing configuration produces a message instead of including non-bank accounts.

The summary loads all years, filters by company and the configured account IDs, then matches table 5 categories by exact reference or distinctive description wording. Account filtering is enforced before either matching method. Details and exports include bank/account name and `cust_id`. Selecting another company closes the previous summary.

## Initial setup and deployment

Deploy the frontend changes and populate the configuration in each environment. Database configuration does not travel with the frontend build.

Preview the setup:

```powershell
node scripts/setup-bank-accounts.cjs --api-base http://localhost:3001/api
```

Apply the seven approved account mappings and the catalog entry:

```powershell
node scripts/setup-bank-accounts.cjs --apply --api-base http://localhost:3001/api
```

For production, substitute its API URL. The script uses the shared generic API, checks that table 9 is available or already has this configuration, and adds missing rows without duplicating existing ones. Existing conflicting mappings cause the script to stop before writing.

The initial accounts are ביצועים: 41, 72, 42; יזמות: 41, 163, 160, 42. They are setup data, not a runtime fallback: subsequent configuration edits control which accounts are included.
