# Contributing

## Branch Model
- `main` — production releases
- `develop` — integration branch
- Feature branches: `feat/<scope>`, `fix/<scope>`

## Conventional Commits
```
feat(langchain): add streaming payment tool
fix(express): handle missing proof header
```

## PR Checklist
- [ ] `npm test` passes
- [ ] `npm run lint` clean
- [ ] `npm run build` succeeds
- [ ] PR targets `develop`
