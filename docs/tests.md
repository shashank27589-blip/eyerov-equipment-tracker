Verification · 22 December 2026 · Windows, Docker Desktop and Chrome

Pass — Build and lint. Expected clean exit. Vite built the production bundle and ESLint returned no errors. Vite ignored dependency use-client directives.

Pass — Compose. Expected three healthy services. MongoDB, API and nginx all reported healthy.

Pass — API. Expected valid login and CRUD, rejected bad input and authentication. Node assertions confirmed 200/201, 400, 401 including expired JWT, and 404 after deletion.

Pass — Two Chrome contexts. Expected shared changes without refresh. Both displayed one updated camera, the second showed the expected totals and both removed the row. A reload retained the new item.

Pass — Recovery. Expected a missed status to appear after reconnect. The second window showed Disconnected, then Live and the new Offline status.

Pass — UI. Invalid login and blank name showed errors. Search and filters narrowed results. Logout survived reload. Desktop and 390px layouts were captured without mobile horizontal overflow. No unexpected errors were reported by the browser test.

Pass — Persistence. A temporary document matched exactly after API restart. After cleanup the same six original IDs remained despite automatic reseeding.

Not tested — Other browser engines, prolonged load, an eight-hour socket session and slow-loading visual states. Tests use local demo data.
