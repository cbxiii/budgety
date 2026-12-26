# Continuous integration

`.github/workflows/ci.yml` checks pull requests, pushes to `main`, and manual runs. Its `release gate` job fails when a required quality, migration, dependency, or secret scan fails. Unit, database, Playwright, and accessibility suites run when their corresponding npm scripts are added.

The quality job installs from `web/package-lock.json`, audits dependency advisories, checks formatting/lint/types/build, applies migrations twice to a fresh PostgreSQL service, runs the fictional seed twice, smoke-checks the resulting database, runs ledger integration tests against the disposable service, and validates OpenAPI schemas and examples. Gitleaks scans the checked-out source tree with output redacted. The synthetic local and CI database passwords are explicitly marked as non-secret fixtures. Actions are pinned to reviewed commit SHAs.

The required status check is **CI / release gate**. Configure `main` branch protection to require pull requests and this status check before merging. If `main` branch protection already has a required check list, include the release gate without removing existing checks. A failed job makes the release gate fail; branch protection enforces that result at merge time.

## Upgrades and deployments

The required GitHub Actions context is `release gate` under CI. Main requires an up-to-date passing PR. The database upgrade job populates the base revision, verifies the proposed migrations, and deliberately introduces a temporary column to confirm drift detection. For manual CI runs give the full previous base SHA. Once merged, a passing main push starts [the release workflow](releases.md). The owner approves sensitive migrations separately.
