# RISQ

**RISQ** is a full-stack geospatial risk-assessment platform that calculates the threat probability of positions based on their proximity to both allied and adversary forces. It combines a machine-learning pipeline, a real-time Go API server, YubiKey-based authentication, and an Angular map/dashboard UI — all orchestrated with Docker Compose.

---

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Tech Stack](#tech-stack)
- [Services](#services)
  - [Web UI](#web-ui)
  - [Go API Server](#go-api-server)
  - [AI / ML Service](#ai--ml-service)
  - [Database](#database)
  - [Yubico Authentication Server](#yubico-authentication-server)
  - [Nginx Reverse Proxy](#nginx-reverse-proxy)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Running the Application](#running-the-application)
  - [Stopping the Application](#stopping-the-application)
- [API Endpoints](#api-endpoints)
- [Database Schema](#database-schema)
- [How the AI Model Works](#how-the-ai-model-works)
- [Authentication Flow](#authentication-flow)
- [YubiKey Setup](#yubikey-setup)
  - [1. Program the YubiKey](#1-program-the-yubikey)
  - [2. Update `build/yubico/keys.txt`](#2-update-buildyubicokeystxt)
  - [3. Update `database/03_user_inserts.sql`](#3-update-database03_user_insertssql)
- [Project Structure](#project-structure)

---

## Architecture Overview

```
┌──────────┐  HTTPS   ┌───────────┐  HTTP   ┌────────────┐
│  Browser │ ───────▶ │   Nginx   │ ──────▶ │  Go Server │
└──────────┘          │ (TLS/SSL) │         │  :9002     │
                      └───────────┘         └─────┬──────┘
                            │                     │
                            │  /auth/*             │  SQL
                            ▼                     ▼
                      ┌───────────┐         ┌───────────┐
                      │  Yubico   │         │ PostgreSQL│
                      │  Server   │         │  :5432    │
                      └───────────┘         └─────┬─────┘
                                                  │
                                                  │  SQL
                                                  ▼
                                            ┌───────────┐
                                            │  AI / ML  │
                                            │  (Python) │
                                            └───────────┘
```

All services communicate over an internal Docker bridge network. The Nginx reverse proxy terminates TLS and routes traffic to the appropriate backend service.

---

## Tech Stack

| Layer          | Technology                                           |
| -------------- | ---------------------------------------------------- |
| **Frontend**   | Angular 17, Tailwind CSS 4, DaisyUI 5, MapTiler SDK  |
| **Backend**    | Go (Gorilla Mux, Gorilla WebSocket, golang-jwt)      |
| **AI / ML**    | Python 3, scikit-learn, pandas                        |
| **Database**   | PostgreSQL                                            |
| **Auth**       | YubiKey OTP via self-hosted Yubico validation server  |
| **Proxy**      | Nginx (TLS termination, rate limiting)                |
| **Infra**      | Docker & Docker Compose                               |

---

## Services

### Web UI

An **Angular 17** single-page application served via Nginx with server-side rendering support. Key pages include:

| Route   | Component         | Description                                      |
| ------- | ----------------- | ------------------------------------------------ |
| `/`     | Homepage          | Landing page                                     |
| `/map`  | DataMapComponent  | Interactive geospatial map (MapTiler SDK)         |
| `/data` | DataTableComponent| Tabular view of friendly & adversary positions    |

Styled with **Tailwind CSS** and **DaisyUI**. Real-time data updates are delivered over WebSocket connections.

### Go API Server

A RESTful + WebSocket API built with **Gorilla Mux**. Responsibilities:

- CRUD operations for friendly and adversary position data.
- WebSocket endpoints that push live data updates every 10 seconds.
- JWT-based authentication middleware protecting all data endpoints.
- YubiKey OTP verification by proxying to the internal Yubico server.

Runs on port **9002** inside the container.

### AI / ML Service

A standalone **Python** service that:

1. Generates **50,000 rows** of synthetic training data simulating combat scenarios.
2. Trains a **Linear Regression** model using scikit-learn on features including manpower, distances to the 5 nearest friendlies, and distances to the 5 nearest adversaries.
3. Polls the database every **5 seconds** for changes and recalculates attack-probability scores using the **Haversine formula** for geospatial distance calculations.
4. Writes updated risk scores back to the `friendly_data` table.

### Database

**PostgreSQL** with SSL enabled. Three core tables:

- `friendly_data` — friendly positions with risk scores, manpower, and coordinates.
- `adversary_data` — adversary positions with manpower and coordinates.
- `users` — user accounts linked to YubiKey security key identifiers.

Seed data places units in the **Salisbury Plain** area (UK).

### Yubico Authentication Server

A self-hosted **Yubico OTP validation server** that verifies YubiKey one-time passwords. The Go server communicates with it internally to authenticate user key presses before issuing JWTs.

### Nginx Reverse Proxy

Handles:

- **TLS termination** (TLS 1.2 / 1.3) with self-signed certificates.
- **Reverse proxying** — routes `/api/*` to the Go server, `/auth/*` to the Yubico server, and `/ws/*` for WebSocket upgrades.
- **Rate limiting** on API and WebSocket endpoints.
- **HTTP → HTTPS** redirection.

---

## Getting Started

### Prerequisites

- [Docker](https://docs.docker.com/get-docker/) & [Docker Compose](https://docs.docker.com/compose/install/)
- `make` (included on most Unix systems)

### Running the Application

```bash
make up
```

This builds all Docker images and starts the services in detached mode. Once running, access the application at:

```
https://localhost
```

> **Note:** The application uses self-signed TLS certificates — your browser will show a security warning on first visit.

### Stopping the Application

```bash
# Stop and remove containers
make down

# Stop containers without removing them
make stop
```

---

## API Endpoints

All data endpoints require a valid JWT token (passed via `Authorization: Bearer <token>` header or `?token=` query parameter for WebSocket connections).

| Method   | Path              | Description                          |
| -------- | ----------------- | ------------------------------------ |
| `GET`    | `/hello`          | Health check                         |
| `GET`    | `/friendly`       | Get all friendly positions           |
| `POST`   | `/friendly`       | Create a new friendly position       |
| `DELETE` | `/friendly`       | Delete a friendly position           |
| `GET`    | `/friendly/ws`    | WebSocket — live friendly data       |
| `GET`    | `/adversary`      | Get all adversary positions          |
| `POST`   | `/adversary`      | Create a new adversary position      |
| `DELETE` | `/adversary`      | Delete an adversary position         |
| `GET`    | `/adversary/ws`   | WebSocket — live adversary data      |
| `POST`   | `/auth/user`      | Authenticate with username + YubiKey |
| `POST`   | `/auth/token`     | Validate an existing JWT             |

---

## Database Schema

```sql
CREATE TABLE friendly_data (
    id        SERIAL PRIMARY KEY,
    score     NUMERIC,           -- AI-calculated attack probability (0–1)
    manpower  INTEGER,
    latitude  DECIMAL,
    longitude DECIMAL
);

CREATE TABLE adversary_data (
    id        SERIAL PRIMARY KEY,
    manpower  INTEGER,
    latitude  DECIMAL,
    longitude DECIMAL
);

CREATE TABLE users (
    username              TEXT PRIMARY KEY NOT NULL,
    security_key_user_id  INTEGER NOT NULL,
    security_key_public_id CHAR(12) NOT NULL
);
```

---

## How the AI Model Works

1. **Synthetic Data Generation** — 50,000 rows are generated with randomised manpower values, distances to 5 nearest friendlies and adversaries, and a simulated binary "attacked" outcome based on a threat/support heuristic.
2. **Model Training** — A `LinearRegression` model from scikit-learn is trained on standardised features (80/20 train/test split).
3. **Prediction** — For each friendly position, the model predicts a raw score which is passed through a **sigmoid function** to produce a probability between 0 and 1.
4. **Adjustment** — The probability is adjusted by a multiplier derived from the ratio of total nearby friendly manpower to total nearby adversary manpower (clamped between 0.5× and 1.5×).
5. **Continuous Update** — The service polls the database every 5 seconds; when changes are detected, all scores are recalculated.

---

## Authentication Flow

1. User enters their **username** and presses their **YubiKey** to generate a one-time password (OTP).
2. The frontend sends the username + OTP to `POST /auth/user`.
3. The Go server validates the username exists in the database and confirms the key's public ID matches the registered user.
4. The OTP is forwarded to the internal **Yubico validation server** for cryptographic verification.
5. On success, a **JWT** (24-hour expiry, HS256) is issued and returned to the client.
6. All subsequent API requests include the JWT for authorization.

---

## YubiKey Setup

Before running the application, each YubiKey that will be used for authentication must be programmed and registered. This involves three steps: programming the key with the **YubiKey Personalisation Tool**, adding it to the Yubico server's key file, and inserting the user into the database.

### 1. Program the YubiKey

1. Download and open the [YubiKey Personalisation Tool](https://www.yubico.com/support/download/yubikey-personalization-tools/).
2. Insert your YubiKey into a USB port.
3. Navigate to the **Yubico OTP** tab and select **Advanced**.
4. Configure the following fields:
   - **Public Identity** — Click **Generate**. This produces a 12-character modhex string (e.g. `vvufjkjebhnj`). Note this value down.
   - **Private Identity** — Click **Generate**. This produces a 12-character hex string (e.g. `3a19604c5485`). Note this value down.
   - **Secret Key** — Click **Generate**. This produces a 32-character hex string (e.g. `5d6cc1dcd89ce938d1defd6d77626f38`). Note this value down.
5. Click **Write Configuration** to program the YubiKey.

### 2. Update `build/yubico/keys.txt`

Add a new line to [build/yubico/keys.txt](build/yubico/keys.txt) for each programmed key. The format is:

```
# ykksm 1
# serialnr,identity,internaluid,aeskey,lockpw,created,accessed[,progflags]
<serial>,<public_identity>,<private_identity>,<secret_key>,<lockpw>,<created_timestamp>,
# the end
```

| Field               | Description                                      | Example                            |
| ------------------- | ------------------------------------------------ | ---------------------------------- |
| `serial`            | Sequential ID number (1, 2, 3, …)               | `1`                                |
| `identity`          | Public Identity from the Personalisation Tool     | `vvufjkjebhnj`                     |
| `internaluid`       | Private Identity from the Personalisation Tool    | `3a19604c5485`                     |
| `aeskey`            | Secret Key from the Personalisation Tool          | `5d6cc1dcd89ce938d1defd6d77626f38` |
| `lockpw`            | Lock password (hex) — can be any 12-char hex value| `e90658ffeee8`                     |
| `created`           | ISO 8601 timestamp                                | `2025-11-25T09:26:25`              |

**Example** with two keys:

```
# ykksm 1
# serialnr,identity,internaluid,aeskey,lockpw,created,accessed[,progflags]
1,vvufjkjebhnj,3a19604c5485,5d6cc1dcd89ce938d1defd6d77626f38,e90658ffeee8,2025-11-25T09:26:25,
2,ccbbddnnllhh,7b28a05d6491,a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6,f01234abcdef,2025-12-01T14:00:00,
# the end
```

### 3. Update `database/03_user_inserts.sql`

For each key, add a corresponding user record to [database/03_user_inserts.sql](database/03_user_inserts.sql). A template is provided in [database/03_user_inserts.sql.template](database/03_user_inserts.sql.template).

```sql
INSERT INTO
    users (username, security_key_user_id, security_key_public_id)
VALUES
    ('alice', 1, 'vvufjkjebhnj'),
    ('bob',   2, 'ccbbddnnlllhh');
```

| Column                   | Description                                                        |
| ------------------------ | ------------------------------------------------------------------ |
| `username`               | A unique display name for the user                                 |
| `security_key_user_id`   | The serial number from `keys.txt` (must match)                     |
| `security_key_public_id` | The 12-character Public Identity from the Personalisation Tool     |

> **Important:** The `security_key_user_id` must match the serial number in `keys.txt`, and the `security_key_public_id` must match the `identity` field. The Go server validates both of these against the database before forwarding the OTP to the Yubico server for verification.

### Summary

After completing these steps, rebuild and restart the containers:

```bash
make down && make up
```

The Yubico container will automatically encrypt and import the keys from `keys.txt` during build. Users can then authenticate by entering their username and pressing their YubiKey.

---

## Project Structure

```
risq/
├── Makefile                    # Top-level make targets (up / down / stop)
├── readme.md
├── build/
│   ├── docker-compose.yml      # Service orchestration
│   ├── Makefile                # Build-specific targets
│   ├── ai/                     # AI service Dockerfile & requirements
│   ├── certs/                  # TLS certificates
│   ├── database/               # PostgreSQL Dockerfile & config
│   ├── nginx/                  # Nginx configuration
│   ├── server/                 # Go server Dockerfile
│   ├── web/                    # Angular UI Dockerfile
│   └── yubico/                 # Yubico OTP server Dockerfile & config
├── database/
│   ├── 01_schema.sql           # Table definitions
│   ├── 02_inserts.sql          # Seed data
│   └── 03_user_inserts.sql     # User seed data
├── python/
│   ├── ai.py                   # ML model training & prediction
│   ├── app.py                  # Entry point — polling loop
│   ├── db.py                   # PostgreSQL connection & queries
│   └── distances.py            # Haversine distance calculations
├── server/
│   ├── main.go                 # Go entry point
│   ├── database/               # Database access layer
│   ├── http/                   # Router & logging
│   ├── server/                 # Handlers, JWT, WebSockets, middleware
│   ├── structs/                # Shared data structures
│   └── vendor/                 # Vendored Go dependencies
└── web/
    ├── package.json            # Angular dependencies
    ├── angular.json            # Angular workspace config
    ├── server.ts               # SSR entry point
    └── src/
        ├── app/
        │   ├── components/     # Angular components (auth, map, table, homepage)
        │   ├── interfaces/     # TypeScript interfaces
        │   └── services/       # Auth & data services
        └── assets/             # Static data, fonts, icons
```
