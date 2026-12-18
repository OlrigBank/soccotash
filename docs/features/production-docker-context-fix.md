# Production Docker build context

The Render service builds with `site` as its Docker context. The new booking
regression tests reference shared helpers in the repository-level `scripts` and
`tests` directories. Those helpers exist in a full checkout, but are outside the
production context. Copying site tests into `/app` caused Astro's Docker build
check to fail with three missing-module errors.

`site/.dockerignore` now excludes the test directory from the production build.
Application source and scripts are still checked inside Docker. The existing CI
job continues to type-check all 423 files from the full checkout and now also
builds the production Docker image from the same site-only context as Render.
This preserves test type-checking while adding the previously missing packaging
check. The three pre-existing Astro hints are unrelated to the build failure.

Verification used a clean checkout based on development `1a256fb`:

- Actual `site/Dockerfile` / Node 22.23.4 production image built successfully.
- Docker Astro check: 285 files, zero errors, zero warnings, three existing hints.
- Full checkout Astro check: 423 files, zero errors, zero warnings, three hints.
- The image's normal entrypoint migrated a new disposable local database through
  migration 069, then served `/api/health/` and `/book/` with HTTP 200.
- No production data was changed and no deployment was performed.

This changes build packaging and CI only; application source, markup, routes and
payment behaviour are unchanged. The production container and temporary database
were used solely for verification. Local evidence is in
`/tmp/soccotash-docker-context-build.log` and
`/tmp/soccotash-full-check-after-docker-fix.log`.
