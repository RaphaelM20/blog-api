# Blog API

A RESTful API for a blog platform built with Node.js, Express, and Prisma ORM.

## Features
- JWT authentication with Passport.js
- Full CRUD for posts, comments, and likes
- Protected routes for authors
- Published/draft post system

## Tech Stack
- Node.js + Express
- PostgreSQL with Prisma ORM
- Passport.js (Local + JWT strategies)
- bcryptjs, jsonwebtoken, cors

## Live API
https://blog-api-k2kp.onrender.com

## Setup
1. Clone the repo
2. `npm install`
3. Create `.env` with `DATABASE_URL` and `JWT_SECRET`
4. `npx prisma migrate dev`
5. `npm run dev`