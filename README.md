# Question Randomizer (MERN Starter)

## Setup

### 1) Install dependencies

```bash
npm install
npm run install:all
```

### 2) Configure environment variables

- Copy `env.example` to `server/.env` (or set these variables in your shell)
- Update `MONGODB_URI` to your MongoDB instance

Example:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/question_randomizer
PORT=5000
NODE_ENV=development
```

### 3) Run dev (client + server)

```bash
npm run dev
```

- Client: `http://localhost:5173`
- Server health: `http://localhost:5000/api/health`

## API

- `GET /api/questions` list
- `GET /api/questions/random` random question
- `POST /api/questions` create

## Production

```bash
npm run build
npm run start
```

In production, the Express server serves `client/dist` as a static site.


