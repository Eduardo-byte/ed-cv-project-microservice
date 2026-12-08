# Local Supabase Development Guide

This project is pre-configured with **Supabase Local Development** support using the Supabase CLI and Docker.

---

## 🚀 Getting Started

### 1. Requirements
* Ensure you have [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed, open, and running on your system.

### 2. Start Supabase Services
In the root of your generated project, run the following command to spin up the local database, auth server, storage, and studio dashboard:
```bash
supabase start
```
> [!NOTE]
> Running this command automatically applies all SQL migrations located inside `/supabase/migrations/` (creating your `users` table and other schemas instantly).

---

## 🛠️ Commands Reference

* **Check status & credentials:**
  ```bash
  supabase status
  ```
  This will print your local API URLs, DB credentials, and `anon` / `service_role` keys to configure your frontend and backend `.env` files.

* **Apply a new migration:**
  Create a new SQL file inside `/supabase/migrations/` and run:
  ```bash
  supabase db reset
  ```

* **Stop services:**
  ```bash
  supabase stop
  ```
