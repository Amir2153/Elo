# Elo · Parceiros de sustento e oração

App (PWA) para acompanhar parceiros de sustento e oração: contatos, igrejas com sociedades internas, tarefas, calendário, histórico, campanhas, ofertas, análise por CSV, progresso e mapa (OpenStreetMap) com roteiro de visitas.

## Privacidade (leia primeiro)
- Este repositório contém **só o código**. Nenhum dado de parceiro vai para o GitHub.
- Os dados ficam **no aparelho** (IndexedDB), sempre criptografados: senha → PBKDF2-SHA256 (600 mil voltas) → AES-256-GCM.
- A senha (20+ caracteres, com letras, números e símbolos) não é guardada em lugar nenhum. **Sem a senha não há recuperação**; só o backup, que usa a mesma senha.
- Não há servidor, conta, rastreamento nem IA no app. Conexões externas: tiles do OpenStreetMap (mapa) e Nominatim (botão "Localizar pelo endereço").
- O repositório pode ser público. Nunca suba arquivos `.elo` (o `.gitignore` já bloqueia).

## Publicar no GitHub Pages
1. No GitHub: **New repository** (nome sugerido: `elo`), público, sem README.
2. No computador: **Add file → Upload files** e arraste **o conteúdo desta pasta** (index.html, sw.js, css, js, vendor, fonts, icons, manifest.webmanifest, README.md, .gitignore). Commit.
3. **Settings → Pages → Build and deployment → Deploy from a branch → main / (root) → Save.**
4. Em ~1 minuto o app abre em `https://SEU-USUARIO.github.io/elo/`.

## Instalar no celular (Android/Chrome, interface em inglês)
Abra o endereço → menu **⋮ → Add to Home screen → Install**. Depois da primeira abertura (menos de 1 MB) o app funciona **offline**; só o mapa e a busca de endereço usam internet, e os pedaços de mapa já vistos ficam guardados.

## Sincronizar celular ↔ computador
Em **Configurações → Segurança e backup**: **Salvar no Google Drive** envia o backup criptografado para a pasta escolhida (no celular, pelo aplicativo Drive, com o nome terminando em `.elo.txt`, que restaura igual); **Baixar backup** gera `elo-backup-AAAA-MM-DD.elo`. Envie para si mesmo (Drive, e-mail, Telegram) e no outro aparelho use **Restaurar de um backup**. O arquivo mais recente substitui os dados do aparelho; não há mesclagem. Use um aparelho por vez para alterar dados e faça backup ao terminar.
Aparelho novo: na tela inicial, **Já tenho um backup (.elo)**.

## Atualizar o app
Suba os arquivos novos e aumente `VERSION` em `sw.js` (ex.: `elo-v2`). O celular pega a versão nova na próxima abertura com internet (feche e abra o app duas vezes).

## Segurança (Configurações → Segurança)
- **Prazo sem senha:** conta da entrada e vale mesmo com o app fechado. Nesse tempo a chave fica no aparelho, em formato não exportável; “Bloquear” apaga na hora.
- **Biometria:** usa a digital, o rosto ou o bloqueio de tela (WebAuthn) para abrir o cofre neste aparelho. Com PRF, a chave do cofre fica cifrada pela biometria; sem PRF, fica no aparelho, não exportável, e o app só a usa depois da confirmação. A senha continua valendo.
- **Autenticador (Google Authenticator):** QR code, código de 6 dígitos a cada entrada, sem reuso do mesmo código. É uma segunda barreira de acesso ao app; quem protege os dados é a senha.
- **Código de recuperação:** gerado no aparelho (o Elo não tem servidor e não envia e-mails). O botão abre um rascunho para o seu e-mail; guarde também no Bitwarden. Usá-lo cria nova senha e desliga o autenticador.

## Como funciona o contato regular
Aba Parceria do contato: escolha o intervalo e toque em **Balancear** (dias mais vazios, só nos dias de contato) ou **Agendar nas datas exatas**. O app mantém cerca de 90 dias à frente sozinho, sem mudar o ritmo. Aniversários criam "Ligar para dar parabéns" (qualquer dia); ofertas criam "Agradecer".

## Estrutura
`index.html` · `js/app.js` (telas e regras) · `js/vault.js` (criptografia e armazenamento) · `sw.js` (offline) · `vendor/leaflet` (mapa, BSD-2) · `fonts/Nunito` (OFL)

## Sincronia entre dois aparelhos (Julio e Raquel)
- Instale o relé gratuito seguindo `relay-LEIA-ME.md` (Cloudflare Worker + D1, uns 10 minutos).
- No primeiro aparelho: Configurações → Sincronia → cole o endereço do relé → Criar e gerar código.
- No segundo: Configurações → Sincronia → cole o código de pareamento → Entrar. Cada aparelho mantém a sua própria senha, biometria e Authenticator.
- Tudo é criptografado no aparelho antes de sair (AES-256-GCM). O relé só guarda blocos ilegíveis. O código de pareamento é a chave: envie por canal seguro e apague depois.
- Em Configurações → Sincronia escolha “Quem usa este aparelho”. No histórico há o campo **Quem conversou** (Julio ou Raquel).
- Só um aparelho gera as tarefas automáticas (contato regular e aniversários), para não duplicar. É o que criou a sincronia.
- Se os dois mudarem o mesmo registro ao mesmo tempo, vale a alteração mais recente. Apagar também vale nos dois.
