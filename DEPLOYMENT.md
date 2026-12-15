# Deployment

## MongoDB

Use a dedicated Atlas database on a transaction-compatible deployment and restrict its network access to the app and maintenance job. Configure `MONGODB_URI` and `MONGODB_DB`, run `npm run db:seed`, and keep backup and restore procedures for order, wallet, mission, and account data.

For a local Windows replica set, from the project directory run the following in separate PowerShell windows, using the MongoDB Server and Mongo Shell executables on your path.

```powershell
New-Item -ItemType Directory -Force .local/mongo
mongod.exe --dbpath .local/mongo --bind_ip 127.0.0.1 --port 27028 --replSet agentvault-rs
```

```powershell
mongosh.exe --quiet --port 27028 --eval 'rs.initiate()'
```

The default local URI in `.env.example` points at this replica set.

## Web application

For Namecheap cPanel, build the precompiled ZIP on your computer and follow the guide included in the archive. See [Namecheap setup](NAMECHEAP-DEPLOY.md).

1. Use Node.js 24.11 or newer in the 24.x series. Install with `npm ci`, build with `npm run build`, and serve with `npm start`.
2. Set `NEXTAUTH_URL` to the public HTTPS origin. Use a dedicated random `AUTH_SECRET` and configure SMTP to deliver verification and reset links.
3. Configure reverse proxy limits, overwrite any ingress header declared as `TRUSTED_CLIENT_IP_HEADER`, and keep secrets in the hosting secret store.
4. Provision a designated administrator through the seed command. Visit the account and admin routes and run a test email and demo after deploying.
5. Configure a scheduled `npm run payments:reconcile` job with the same database and sandbox merchant settings when testing TransactWorld. Use the [integration guide](TRANSACTWORLD_INTEGRATION.md) and [compliance review](COMPLIANCE_REVIEW.md) before enabling any live orders.

For Vercel, import the repository as a Next.js app, select a Node.js 24.x runtime, and configure the production `NEXTAUTH_URL`, project secrets, and Atlas connection in Vercel. A short-lived request handler or function should not host the continuous reconciliation process. Run the documented reconciliation command from a scheduled job with access to the same Atlas database and approved gateway configuration.

The callback routes accept external TransactWorld form POSTs and need public HTTPS reachability for merchant testing. A browser visiting localhost can exercise normal game and account flows.
