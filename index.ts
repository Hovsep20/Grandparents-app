import express from 'express'
const app = express()
app.get('/api/health', (_request, response) => response.json({ status: 'ok', simulated: true }))
app.listen(Number(process.env.PORT ?? 8787), '127.0.0.1')
