# TaskVIDIA API

- Backend API at `http://localhost:3001`
- Swagger docs at `http://localhost:3001/docs`
- Frontend at `http://localhost:3000`
- PostgreSQL at `localhost:5432`
- Redis at `localhost:6379`

## 1. What you need first

Install dependencies:

- node js 24 or higher
- pnpm
- docker with compose

Check them:

node -v
pnpm -v
docker compose version

Then in terminal, change dir to the backend repo:

cd ~/.../TaskVIDIA/task-vidia-api 

something like the above

## 2. Install backend packages
- run : 

pnpm i

- make an .env file similar to .env.example
- start postgres and redis using docker : 

docker compose up -d --wait

Ive made it to where the first time this runs docker creates a fresh database and automatically seeds it with demo data

## 3. Potential issues faced and checking:

- Problem I ran into and you might run into is sometimes the ports are already occupied so for that:
First check that both containers are healthy:

docker compose ps

If Docker says port 5432 or 6379 is already in use stop the local services that own those ports

linux:
sudo systemctl stop postgresql redis-server

windows:
Stop-Service postgresql-x64-16, Redis

Then run : docker compose up -d --wait

This command counts the demo rows in the new database:

docker compose exec -T postgres psql -U postgres -d taskvidia -c "select 'users=' || count(*) from users union all select 'projects=' || count(*) from projects union all select 'tasks=' || count(*) from tasks;"

Expected result:

users=4
projects=3
tasks=8


## 4. Prepare Prisma and confirm migrations

pnpm db:generate
pnpm exec prisma migrate deploy

(db:generate is a custom script i made for ease)

## 5. Start the backend

pnpm start:dev

Swagger is available at: http://localhost:3001/docs

## 6. Start the frontend

Open a second terminal navigate to the frontend repo, make the env file and run:

pnpm i
pnpm run dev

Open : http://localhost:3000

## 7. Log in with a seeded account

All of the seeded users use the same password:

Password123!

which is hashed and stored in db

Use any of these emails:

maya@studio.co
noah@studio.co
olivia@studio.co
ethan@studio.co

## 8. Stop, restart and delete the database

-To stop Docker services but keep the database and all changes:

docker compose down

-And start them again later:

docker compose up -d --wait

This keeps your data. The seed does not run again because the database volume still exists.

-To delete the database completely and seed again from scratch:

docker compose down --volumes
docker compose up -d --wait
pnpm exec prisma migrate deploy

The --volumes flag deletes all data from the db

## 10. JWT related:

Ive set the token lifespan to 3600 seconds, there isnt any refresh token feature for now so you will have to login again.

## 11. Redis rate limiting

- POST /auth/login: 5 attempts per minute per IP/email.
- POST /auth/register: 5 attempts per 10 minutes per IP.