# Database (MySQL)

## Start MySQL

From this folder:

```bash
docker compose up -d
```

Wait until healthy:

```bash
docker compose ps
```

## Connection

| Setting  | Value      |
|----------|------------|
| Host     | localhost  |
| Port     | 3306       |
| Database | dyte_app   |
| User     | dyte       |
| Password | dyte       |

Use the same `DATABASE_URL` in [../BE/.env](../BE/.env).

## Stop

```bash
docker compose down
```

Data persists in the `mysql_data` volume.
