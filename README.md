# A Lenda das Três Máscaras

Aventura pixel art top-down em HTML5 Canvas. Sem dependências: só `node server.js`.

## Arquivos
- `index.html`, `style.css`, `game.js`, `favicon.svg`: o jogo
- `server.js`: servidor estático (só `http`, `fs` e `path`)
- `package.json`: `npm start` roda o servidor

## Rodar local
```
npm start
```
Abra http://localhost:3000

## Login com Google e save na nuvem (Supabase)
O jogo funciona sem isso (save local). Para ativar a nuvem:

1. Crie um projeto em https://supabase.com
2. No **SQL Editor**, rode:
```sql
create table if not exists saves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz default now()
);
alter table saves enable row level security;
create policy "ler o proprio save" on saves for select using (auth.uid() = user_id);
create policy "criar o proprio save" on saves for insert with check (auth.uid() = user_id);
create policy "atualizar o proprio save" on saves for update using (auth.uid() = user_id);
```
3. Em **Authentication > Providers**, ative **Google** (com Client ID/Secret do Google Cloud).
4. Em **Authentication > URL Configuration**, coloque a URL do seu site (ex.: `https://seu-jogo.onrender.com`) em *Site URL* e em *Redirect URLs*.
5. Em **Project Settings > API**, copie a *Project URL* e a *anon public key*.
6. **Cole no topo do `game.js`** (procure por `SUPABASE_URL`):
```js
const SUPABASE_URL='https://SEU-PROJETO.supabase.co';
const SUPABASE_ANON_KEY='SUA_ANON_KEY';
```
A anon key é pública por design; a segurança vem das políticas RLS acima.

## Publicar no Render
1. Suba esta pasta num repositório do GitHub.
2. No Render: **New > Web Service** e conecte o repositório.
3. Configure:
   - **Runtime:** Node
   - **Build Command:** `echo`
   - **Start Command:** `node server.js`
4. Deploy. O Render define a variável `PORT` sozinho.

## Controles
Setas/WASD, J ou Espaço = A, K = B, Enter = Start, Shift = Select, Q/E = trocar máscara (no menu: trocar aba), B ou Tab = Bestiário (livro), M = Mapa, O = Otamatone (RT no controle), V = visão, N = som. No controle: Y ou L2 = Bestiário. No celular há controles transparentes na tela e suporte a gamepad.
