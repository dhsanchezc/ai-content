# Project Agent Notes

## Purpose

Build a clean NestJS + MongoDB CRUD API to manage AI-generated social media content.
Future work includes AI generation and scheduling integrations.

## Conventions

- Keep feature code under `src/<feature>/`.
- Keep Mongoose schemas in `src/<feature>/schemas/`.
- Prefer simple schemas first, add complexity only when needed.
- Use enums for small fixed sets (e.g. `status`).
- No tests for now (spec files removed).

## MongoDB

- Configure connection in `src/app.module.ts` using `MongooseModule.forRoot(...)`.
- Use a single connection string via `MONGODB_URI`.
- Use `docker-compose.yml` for local development only.

## Common Nest CLI Commands

```bash
# Generate a module (feature container)
nest generate module users

# Generate a controller (handles routes)
nest generate controller users

# Generate a service (business logic layer)
nest generate service users

# Generate a full CRUD resource (module + controller + service + DTOs)
nest generate resource users

# Generate a guard (authentication / authorization)
nest generate guard auth
```

## Roadmap

- Implement CRUD for `ai-content`.
- Add validation DTOs.
- Add scheduling behavior.
- Integrate AI content generation (provider TBD).
