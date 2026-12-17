# EBE archive

This project is based on [sturdy-telegram](https://github.com/royashbrook/sturdy-telegram).

Please see that project for an overview.

# additional setup on app

app registration must have following permissions:

<img width="462" alt="image" src="https://user-images.githubusercontent.com/7390156/188228058-fcc81d34-694a-4623-818c-59272a75120c.png">

See [APP_REGISTRATION.md](APP_REGISTRATION.md) for step-by-step Azure CLI commands to create and configure the app registration, including redirect URIs, API permissions, and admin consent.

## Reader access

Use direct members of security groups for each approved index. Grant the Cosmos DB Built-in Data Reader role to the group at the container scope, for example `/dbs/ebe/colls/app_billing`. Keep the application sign-in assignment separate from data roles. Verify both when adding or removing access.

Choose an index in Preferences. Search opens with that index's fields if the current user can still read it. Otherwise it uses the first readable index without changing the saved choice. With no readable indexes, search is unavailable. Readers with multiple indexes can enable **Show on home page** in Preferences. Switching there restores each index's fields without changing the default. Results and search terms are kept in memory.

A Storage Blob Data Reader grant on the shared container covers every scan in it. Only assign it to readers approved for the entire container. Leave it off for search-only users.

## Local access tests

Run `npm ci` and `npm run simulate`. Open http://localhost:5174/ and choose an access profile. This preview uses synthetic data. Try changing indexes, revoking the current index before searching again, and toggling downloads.

With the simulator running, install Playwright locally if needed with `npm install --no-save --package-lock=false playwright` and `npx playwright install chromium`. Run `node --test test/access.test.mjs`.

For actual sign-in with the registered local redirect, run `npm run build` and `npm run preview -- --host localhost --port 8080 --strictPort`. This build uses live services.
