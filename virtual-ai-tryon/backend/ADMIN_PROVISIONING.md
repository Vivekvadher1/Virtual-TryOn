# Admin provisioning

Public registration always creates a `user`. Do not use `ADMIN_EMAIL` to grant a role during registration.

## Create or promote the initial administrator

Run this from the backend directory, using a trusted local shell or deployment console:

1. Set `MONGO_URI`.
2. Set `BOOTSTRAP_ADMIN_EMAIL` to the intended administrator email.
3. Set `BOOTSTRAP_ADMIN_NAME` when the account does not exist yet.
4. Set `BOOTSTRAP_ADMIN_PASSWORD` to the intended account password.
5. Run `npm run admin:bootstrap`.

For a new account, the password must be at least 12 characters. If the email already belongs to an account, the supplied password must match that account before the script promotes it. The script never resets an existing password. It is safe to run again with the same credentials.

Keep these variables out of source control and do not place secrets in a committed `.env` file. Remove the bootstrap password from the shell environment after provisioning.

## Role changes

Administrators can promote or demote users through the existing admin dashboard. The API protects the last administrator from demotion and serializes role changes using a MongoDB guard document within a transaction. This requires MongoDB transaction support (for example, Atlas or a replica set).

Do not merge or deploy this change until the backend has been tested against the actual MongoDB deployment and the initial administrator has been provisioned.
