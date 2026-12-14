# auth/repositories

Auth owns no collection: it reads and creates users through `UsersService` (exported by `features/users`).
Add a repository here if auth ever stores its own data (refresh tokens, sessions, audit log).
