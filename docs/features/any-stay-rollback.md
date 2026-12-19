# Any stay rollback preparation

Prepared 19 December 2026. **No rollback has been applied.**

The rollback scope is the Any stay option, combined availability calendar and matching-stay comparison. Preserve the previously approved stay colours, published-rule minimum-night correction and minimum-stay tooltip.

A verified [current-state checkpoint](assets/any-stay-2026-12-19/rollback/current-checkpoint.tar.gz) contains the relevant implementation files and earlier feature files. Its [manifest](assets/any-stay-2026-12-19/rollback/manifest.json) records the branch, Git revision, file categories and SHA-256 checksums. It excludes credentials, environment files, private source material and unrelated user changes.

This is a recovery snapshot of the **current** implementation, not an exact pre-Any baseline or an automatically applicable inverse patch. Earlier approved features and unrelated uncommitted work share this working tree. A branch reset or whole-file restore would remove more than Any stay and must not be used.

## Committed rollback boundary

Implementation commit `a50750d` contains the complete tested booking change: Any stay, stay colours, published minimum-night correction and minimum-stay guidance. Documentation and evidence are committed separately. No unrelated workspace changes are included.

To undo the entire implementation after it has been merged, start from a clean task branch and run:

```sh
git revert a50750d
```

This also removes the colour and minimum-night improvements. To remove **only Any stay** while retaining those improvements, use the selective procedure below; the shared widget does not have a separately tested pre-Any commit. Do not reset a shared branch or force-push. Resolve any later overlapping changes and repeat verification before merging a rollback PR.

## When an Any stay-only rollback is explicitly requested

1. Save a fresh checkpoint and compare the manifest hashes to identify any subsequent edits. Preserve those edits separately before changing overlapping files.
2. Selectively remove Any stay from the shared widget and restore the preceding date-first/specific-stay selection behaviour. Retain the single-stay published minimum calculations, colour identities and minimum-night tooltip. Shared pricing and availability refactors may remain where they preserve the previous behaviour.
3. Remove the Any stay endpoint, comparison-only modules and tests when no longer referenced. Remove its package command and CI step while preserving the existing minimum-stay commands and other workflow steps. Keep feature records and verification evidence as history.
4. Reconcile only the comparison-specific URL/session handling and test expectations. Do not overwrite whole shared files with their Git HEAD versions: HEAD predates the colour and minimum-night work too.
5. Run the existing minimum-stay pricing/API tests, booking lifecycle checks, build and Astro checks. Inspect the rebuilt specific-stay calendar and restored date-first path with Chrome DevTools at phone/tablet/desktop widths, and run the relevant browser regressions and Lighthouse checks.

The manifest is the starting inventory, not permission to delete or overwrite files that have changed since this checkpoint. The implementation commit is the safe boundary for a complete rollback; the checkpoint supports a selective Any stay-only rollback.
