import { createServer } from 'node:http';
import { createClient } from '@supabase/supabase-js';
import { handlePlayerOperation } from './playerService.mjs';

const port = Number(process.env.PORT || 3001);
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const allowedOrigin = process.env.PLAYERS_CORS_ORIGIN || '*';

if (!supabaseUrl || !supabaseKey) {
  throw new Error('SUPABASE_URL/VITE_SUPABASE_URL 및 SUPABASE_ANON_KEY/VITE_SUPABASE_PUBLISHABLE_KEY 환경 변수가 필요합니다.');
}

const server = createServer(async (request, response) => {
  response.setHeader('Access-Control-Allow-Origin', allowedOrigin);
  response.setHeader('Access-Control-Allow-Headers', 'authorization, content-type');
  response.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  if (request.method === 'OPTIONS') {
    response.writeHead(204).end();
    return;
  }
  if (request.method !== 'POST' || request.url !== '/api/players') {
    response.writeHead(404).end();
    return;
  }

  try {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    const payload = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    const authorization = request.headers.authorization;
    const accessToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
    const client = createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: authorization ? { headers: { Authorization: authorization } } : undefined,
    });
    const result = await handlePlayerOperation(client, payload.operation, payload.args, accessToken);
    response.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
    response.end(JSON.stringify({ data: result }));
  } catch (error) {
    const status = error.status || 400;
    response.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
    response.end(JSON.stringify({ error: error.message || '요청을 처리하지 못했습니다.' }));
  }
});

server.listen(port, () => console.log(`Player API listening on http://localhost:${port}`));
