# Custom `jose` Session + `proxy.ts` (no Auth.js)

Auth is custom `bcryptjs` + `jose` JWT stored in `httpOnly` `sameSite=lax` `session` cookie, with `proxy.ts` (Next 16 replacement for `middleware.ts`) doing optimistic redirect for `/dashboard/:path*` and DAL `verifySession()` doing authoritative checks in every Server Action/Route Handler. Auth.js v5 would add adapter + larger bundle for credentials-only public signup; custom `jose` keeps public signup `email+name+password` minimal and isolated per-user without extra tables.
