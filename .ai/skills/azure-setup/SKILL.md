---
name: Azure Setup
description: Azure environment and team-account runbook for the Systems of Intelligence hackathon repo. Use when provisioning or verifying Azure (hack-rg, Azure Admin group, hack-user01..05), handing credentials to teammates, or debugging bootstrap, role-assignment and tenant errors in this repo.
---

# Azure Setup (Systems of Intelligence)

One shared Azure subscription, provisioned from this repo's Procedures 1 and 2.
This skill records what was done, how to repeat it, how to give teammates access,
and the failure modes already hit once. It contains **no secrets**.

## 1. Ground rules

- This GitHub repo is **public**. Never commit passwords, tenant/subscription IDs,
  tokens (`sr-...`), `ANTHROPIC_API_KEY`, or Durable credentials.
- Initial passwords live in the **macOS Keychain**, not on disk:
  - service `hackathon-azure`, account = full UPN
  - retrieve one: `security find-generic-password -s hackathon-azure -a <upn> -w`
- Machine-local IDs and per-user status live in **`.azure/local-context.md`**
  (already gitignored via `.gitignore` line `.azure/`).
- The original trial-owner account (`ppiyush13@...`) is for billing and admin only.
  Teammates use `hack-user0N` accounts.

## 2. What exists (names only, verify before trusting)

| Item | Name |
|---|---|
| Resource group | `hack-rg`, region `westus3` |
| Security group | `Azure Admin` (Assigned membership) |
| Group members | `hack-user01` .. `hack-user05` @ the tenant's `onmicrosoft.com` domain |
| Roles on `hack-rg` | `Owner`, `Container Apps SandboxGroup Data Owner` |
| Scope | Roles are on `hack-rg` only, **not** the subscription |

Verify:

```bash
az account show --query '{user:user.name,tenant:tenantId,sub:id,state:state}' -o json
az group show -n hack-rg --query '{name:name,location:location,state:properties.provisioningState}' -o json
az ad group list --filter "displayName eq 'Azure Admin'" --query "[].{id:id,name:displayName}" -o json
az role assignment list --scope "/subscriptions/<sub>/resourceGroups/hack-rg" \
  --query "[].{role:roleDefinitionName,principal:principalName}" -o table
```

## 3. Why the five accounts exist

One subscription, one credit pool, five people. Five **member** users (not guests)
share it so that:

- nobody shares the trial-owner password;
- each person has their own MFA and audit trail;
- `Azure Admin` grants Owner only inside `hack-rg`, never on the subscription;
- Azure Container Apps Sandboxes require tenant-local member accounts.

Unused accounts are harmless; disable them after the event.

## 4. Giving credentials to a teammate

Do this per person, ideally at check-in. Never post credentials in Discord or commit them.

1. Pull that person's initial password:
   `security find-generic-password -s hackathon-azure -a "hack-user0N@<domain>.onmicrosoft.com" -w`
2. Hand over privately: full UPN, initial password, tenant ID, subscription ID.
3. Teammate signs in at <https://portal.azure.com> in a private window using the
   `onmicrosoft.com` account (not their personal Microsoft account).
4. They change the password at first sign-in and register MFA.
5. Confirm access: `hack-rg` > Access control (IAM) > Check access. They should
   inherit Owner and SandboxGroup Data Owner through `Azure Admin`.
6. Optional dry run: sign in to <https://sandboxes.azure.com> and create a sandbox in `hack-rg`.

Rules: one account per person, never all five to one person, never re-send another
person's password, and if an initial password is lost, the admin resets it rather
than reusing someone else's account.

## 5. Re-running the bootstrap

This Mac has Bash 3.2 as `bash`; the script requires Bash 4+. A current Bash is
already installed, so call it explicitly. Do **not** install another Bash.

```bash
cd ~/projects/systems-of-intelligence

# values: az account show --query tenantId/id
/opt/homebrew/bin/bash scripts/bootstrap-team.sh <tenant-id> <subscription-id> westus3

# after a partial run, once the created identities are verified:
/opt/homebrew/bin/bash scripts/bootstrap-team.sh <tenant-id> <subscription-id> westus3 --reuse-existing
```

Requirements already present: `az`, `jq`, `openssl`, Bash 5 at `/opt/homebrew/bin/bash`.
The script requests resource-provider registration but does not wait for it.

## 6. Failure modes already seen

| Symptom | Cause | Fix |
|---|---|---|
| `AADSTS90002 invalid_tenant` / "Tenant not found" | Wrong tenant GUID (one character off) | Get the tenant from `az account show` or the Entra Overview page; do not retype by hand |
| `PrincipalNotFound ... does not exist in the directory` on role assignment | Entra replication lag right after creating the group | Wait 1-2 minutes, rerun with `--reuse-existing`; the CLI accepts `--assignee-principal-type Group` as an alternative |
| Script exits: `Bash 4+ is required` | macOS `/bin/bash` is 3.2 | Run with `/opt/homebrew/bin/bash` |
| Deploy fails on `Microsoft.Network` / `Microsoft.Insights` | Providers were still registering | `az provider register -n Microsoft.Network` (and `.Insights`), then retry |
| `az login` shows a different alias (gmail vs hotmail) | Aliases of the same Microsoft identity | Confirm `tenantId` matches; the alias does not matter |

## 7. After the event

```bash
az group delete -n hack-rg --yes --no-wait     # removes resources and scoped role assignments
az ad group delete --group "Azure Admin"       # then delete hack-user01..05
security delete-generic-password -s hackathon-azure -a <upn>   # per account
```

Keep the trial-owner account for billing cleanup. Remove the `hackathon-azure`
Keychain items once the accounts are deleted or the passwords are rotated.

## 8. Known context

- Event: Systems of Intelligence / Swarm Engineering Hackathon, Microsoft Silicon Valley, 2026-12-12.
- Team repo: <https://github.com/ppiyush13/systems-of-intelligence> (public).
- Bootstrap source: `scripts/bootstrap-team.sh` and `scripts/bootstrap-team.ps1` in this repo.
- Credit split is per team, not per person: $500 Anthropic, $500 Durable, $200 Azure.

## 9. Change log

- 2026-12-11: initial provisioning (tenant fix, replication retry), 5 users + group + `hack-rg`
  verified; credentials moved to macOS Keychain and the plaintext folder deleted.

## 10. Container path (prepared 2026-12-11)

| Item | Value |
|---|---|
| Registry | `srihack7d3210.azurecr.io` (ACR Basic) |
| Image | `spacerace-ground:latest` |
| Container Apps env | `spacerace-env` |
| Default domain | `livelymeadow-0ea59549.westus3.azurecontainerapps.io` |
| App | `spacerace-ground` (min 0, max 1, no ingress) |
| Role | `AcrPush` for `Azure Admin` on the registry |

Builds: push to `main` (or run `image.yml`) triggers `.github/workflows/image.yml`,
which builds `linux/amd64` and pushes to ACR using repo secrets
`ACR_LOGIN_SERVER`, `ACR_USERNAME`, `ACR_PASSWORD`. ACR admin user is enabled;
disable it after the event.

Gotchas:
- `az acr build` fails with `TasksOperationsNotAllowed` on the free trial.
- Local Docker is not viable here: Colima in x86_64 mode panics
  (`Page expected to be: 4, but self identifies as 0`). Use GitHub Actions.
- The app is intentionally at min replicas 0 with placeholder env vars.

Event day, after the Discord drop:

```bash
az containerapp secret set -g hack-rg -n spacerace-ground \
  --secrets spacerace-token="<sr-token>"
az containerapp update -g hack-rg -n spacerace-ground \
  --set-env-vars SPACERACE_API_URL="<match-url>" \
                   SPACERACE_API_TOKEN=secretref:spacerace-token \
  --min-replicas 1 --max-replicas 1
az containerapp logs show -g hack-rg -n spacerace-ground --tail 30
```

Scale back to 0 when done. Delete `hack-rg` after the event.

### Live status surface

The app now exposes HTTPS on port 8080:

- `https://spacerace-ground.livelymeadow-0ea59549.westus3.azurecontainerapps.io/health`
- `.../status` returns packets, telemetry count, last seq/tick, cash, upstream.

`factory/scripts/azure-deploy.sh` sets the token secret, enables ingress, scales
to 1, and prints the URL. `factory/scripts/azure-stop.sh` scales to 0.

Storage is still `EmptyDir`, so a restart loses SQLite history. Next step is an
Azure Files mount if persistence is needed.

## 11. Storage decision

No managed DB. The event writes roughly 10-120 MB/day; SQLite handles it and
Postgres is blocked by trial region restrictions (B1ms: `SkuNotAvailable` in
westus3, `location restricted` in eastus). The app runs one replica, so one
writer.

- Local disk: `SPACERACE_DB=/data/state.db` (ephemeral; a restart loses history).
- Query without a DB client: `GET /recent?kind=telemetry_pulse&limit=50`.
- If persistence is ever needed, mount Azure Files and set SQLite
  `journal_mode=DELETE` (WAL does not work on network filesystems).

## 12. Local recorder (authoritative)

`factory/scripts/local-run.sh` starts a tmux session with:

- `ingest`: `caffeinate -dimsu node ground/ingestor/main.js --db runtime/local/state.db --status-port 8081`
- `backup`: `VACUUM INTO` a timestamped copy every 5 minutes, keep 48
- `control`: only when `LIVE=1`

```bash
SPACERACE_API_URL=... SPACERACE_API_TOKEN=... LIVE=1 factory/scripts/local-run.sh
tmux attach -t spacerace
factory/scripts/local-stop.sh
```

The cloud app stays read-only; only the local control loop posts actions.
Backups: `runtime/local/backups/state-*.db`.
