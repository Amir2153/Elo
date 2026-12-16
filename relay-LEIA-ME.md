# Relé do Elo (Cloudflare, gratuito)

O relé guarda **blocos criptografados** que ele não consegue abrir. Quem entende o conteúdo são só os dois celulares, por causa da chave de pareamento.

## Instalar (uns 10 minutos, pelo computador, sem instalar nada)
1. Crie uma conta gratuita em https://dash.cloudflare.com (e-mail e senha; não precisa de cartão).
2. Menu **Storage & databases → D1 SQL database → Create database**. Nome: `elo`. Abra o banco, aba **Console**, cole o conteúdo de `relay-schema.sql` e execute.
3. Menu **Compute (Workers) → Workers & Pages → Create → Create Worker**. Nome: `elo-relay`. **Deploy**. Depois **Edit code**, apague tudo, cole o conteúdo de `relay-worker.js` e **Deploy**.
4. No Worker: **Settings → Bindings → Add → D1 database**. Variable name: `DB` (em maiúsculas). Database: `elo`. Salve e faça **Deploy** de novo.
5. Copie o endereço do Worker (algo como `https://elo-relay.SEU-USUARIO.workers.dev`). Abra-o no navegador: deve aparecer `Elo relay ok`.
6. No Elo: **Configurações → Sincronia → Criar sincronia** e cole esse endereço.

## Limites do plano gratuito
Sobram muito para dois celulares: 100 mil requisições por dia no Worker e 5 milhões de leituras por dia no D1.

## Domínio próprio
O Elo só aceita endereços `*.workers.dev`. Se usar outro domínio, acrescente-o em `connect-src` na linha `Content-Security-Policy` do `index.html`.
