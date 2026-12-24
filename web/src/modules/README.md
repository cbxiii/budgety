# Domain modules

Place product behavior in feature modules under this directory, independent of React and HTTP. A module may use this structure as it grows:

```text
modules/<domain>/
  domain/          # types, invariants, and pure calculations
  application/     # use cases and orchestration
  infrastructure/  # repositories and external adapters
```

Route handlers validate and translate HTTP data, then call an application use case. UI components call server actions or API clients; they do not own financial rules. Modules must not import from another module's infrastructure layer. Shared contracts belong in `src/lib` only when they are truly cross-domain.

Create a domain module when its first behavior is implemented rather than adding empty placeholder trees. The initial persistence boundary lives in `src/lib/db.ts`; module repositories should depend on that boundary rather than constructing Prisma clients.
