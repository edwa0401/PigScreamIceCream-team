# Database Guide

These steps set up the **Pig Scream Ice Cream** database on your own computer. We'll use **PostgreSQL 18.7** and **pgAdmin 4** to see the data.

1. Install PostgreSQL and pgAdmin 4.
2. Run `schema.sql` to build the database.
3. Run `seed.sql` to add our 20 ice cream flavors.
4. Open pgAdmin 4 to view the tables and data.

> **Heads up:** Running `schema.sql` **deletes and rebuilds** the `pigs_scream_ice_cream` database. Only run it when you want to start fresh. Running `seed.sql` again **does not replace existing records**.

## Install PostgreSQL 18.7 — Windows

1. Go to the [PostgreSQL Windows download page](https://www.postgresql.org/download/windows/) and click **Download the installer**.

   ![PostgreSQL Windows installer link](images/psql-installer.webp)

2. On the EDB download page, find **18.7** and click the download icon under **Windows x86-64**.

   ![Select PostgreSQL version 18.7](images/psql-version.webp)

3. Open the downloaded `.exe` file.

   ![Downloaded PostgreSQL installer](images/psql-installer-executable.webp)

4. In the installer, select **PostgreSQL Server**, **pgAdmin 4**, and **Command Line Tools**. We don't need **Stack Builder**.
5. Keep the suggested install and data folders. Set a password for the **postgres** user and **remember it**. Don't put the password in GitHub.
6. Leave the port at **5432**. For **Locale**, select **Default locale**.
7. Finish the installation. If Stack Builder opens afterward, you can close it.

### Open pgAdmin 4 — Windows

1. **Run pgAdmin 4 from the Windows Start menu.**

![pgAdmin 4 starting screen](images/pgadmin4.webp)

2. On the left, expand **Servers**, then select **PostgreSQL 18** (if it's already listed).
3. Enter the **postgres password you created during installation** when asked. You should now be connected.

![pgAdmin 4 password prompt](images/pgadmin-password-prompt.webp)

If **PostgreSQL 18** isn't listed, right-click **Servers → Register → Server**. Name it `Local PostgreSQL`, then enter these values under **Connection**:

| Setting | Value |
|---|---|
| Host name/address | `localhost` |
| Port | `5432` |
| Maintenance database | `postgres` |
| Username | `postgres` |
| Password | The password from installation |

Click **Save**. If pgAdmin asks you to create a *master password*, that's for protecting saved connections; it's separate from your PostgreSQL password.

Open a **new terminal** and verify PostgreSQL is recognized:

```bash
psql --version
```

```
Expected output: `psql (PostgreSQL) 18.7`
```

If the command is unrecognized, you may need to add PostgreSQL to Windows PATH. Follow the instructions below.

### Add PostgreSQL to Windows PATH

1. Search Windows for **Environment Variables** and open **Edit the system environment variables**.
2. Click **Environment Variables**.
3. Under **System variables**, select `Path` and click **Edit**.
4. Click **New** and add:
   ```
   C:\Program Files\PostgreSQL\18\bin
   ```
5. Click **OK** on all windows to save.

Open a **new terminal** and verify PostgreSQL is recognized:

```bash
psql --version
```

```
Expected output: `psql (PostgreSQL) 18.7`
```

## Run our SQL files

Open a terminal **in the project's main folder**, `PigScreamIceCream/`. The files should be here:

```text
backend/
└── database/
    ├── schema.sql
    ├── db.sql (Santos' version, unedited; saved for reference/rebuild/upgrade in the future)
    ├── seed.sql
    ├── db-README.md
    └── images/
```

### 1. Build the database — `schema.sql`

**Windows (PowerShell):**

```powershell
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -h localhost -U postgres -d postgres -v ON_ERROR_STOP=1 -f backend/database/schema.sql
```

Enter your PostgreSQL password when prompted. This command **deletes and recreates** our project database.

**Bash Terminal:**

```bash
psql -U postgres -d postgres -v ON_ERROR_STOP=1 -f backend/database/schema.sql
```

### 2. Add our starting flavors — `seed.sql`

**Windows (PowerShell):**

```powershell
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -h localhost -U postgres -d postgres -v ON_ERROR_STOP=1 -f backend/database/seed.sql
```

**Bash Terminal:**

```bash
psql -U postgres -d postgres -v ON_ERROR_STOP=1 -f backend/database/seed.sql
```

When it's finished, the script should show **12 categories** and **20 flavors**.

## See the data in pgAdmin 4

Open pgAdmin 4 (or refresh the tree if it's already open). Expand:

`Servers → PostgreSQL 18 → Databases → pigs_scream_ice_cream → Schemas → public → Tables`

Right-click **flavors → View/Edit Data → All Rows**. You should see the 20 flavors, each starting with **1,000 scoops**.

That's it. We use `psql` for this initial setup; **FastAPI and SQLAlchemy will connect to the database afterward**. They don't need to run these scripts.

*If we later want to rebuild the database, close any pgAdmin connections to it and rerun `schema.sql`, followed by `seed.sql`.*
