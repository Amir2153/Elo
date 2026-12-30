# Elo

PWA em português para acompanhar parceiros de sustento e oração: contatos, igrejas, tarefas, calendário, histórico, campanhas, ofertas, oração, mapa e importação de reuniões por CSV.

Antes de começar, leia o `STATUS.md`: o que está pronto, o que falta e o que foi decidido.

**O PC não é necessário:** dá para editar, testar e publicar pela nuvem. A pasta do PC é uma cópia deste repositório; antes de usá-la, rodar `git pull`.

## Tecnologias
- HTML, CSS e JavaScript puros: sem framework, sem npm e sem etapa de build. Todos os arquivos ficam na raiz.
- Dados só no aparelho, em IndexedDB, criptografados (PBKDF2 + AES-256-GCM).
- Leaflet e OpenStreetMap no mapa. Cloudflare Worker + D1 na sincronia, que é opcional.
- Publicação: GitHub Pages, branch `main`, em https://amir2153.github.io/Elo/

## Arquivos principais
- `index.html`: carrega os scripts, nesta ordem: `leaflet`, `qrcode`, `vault`, `app`, `ext`, `sync`
- `app.js`: telas e regras de base
- `ext.js`: telas e funções acrescentadas pelas atualizações, e o texto da versão
- `vault.js`: criptografia e armazenamento
- `sync.js`: sincronia entre aparelhos
- `sw.js`: uso offline e avisos
- `relay-worker.js`, `relay-schema.sql`: servidor de sincronia, instalado à mão na Cloudflare; publicar no GitHub não o atualiza

## Como rodar
Sirva a pasta em `localhost` com qualquer servidor estático (abrir o `index.html` com dois cliques não basta, por causa do service worker). Por exemplo, com Python instalado:

```
python -m http.server 8000
```

Abra http://localhost:8000 e teste só com dados fictícios.

## Regras
1. Só construir versão nova quando o dono do app pedir. Os pedidos se acumulam no `mudanças.md` e entram em um lote.
   **Mudanças e publicação:** anotar cada pedido em `mudanças.md`, sem construir, e informar a contagem. Quando o dono do app mandar subir a atualização, fazer tudo sem perguntar de novo: construir, testar, corrigir os erros, enviar ao GitHub, conferir no ar e corrigir o que falhar. Se um erro não tiver correção ou houver risco de perder dados, não publicar e avisar. No fim, listar na conversa as mudanças que subiram, tirá-las de `mudanças.md` e registrá-las no `STATUS.md`.
2. Mensagem que começa com "Pergunta": só responder, sem alterar nada.
3. Nenhuma atualização pode apagar ou alterar dados já digitados.
4. Push na `main` atualiza o site. O pedido de uma atualização já autoriza publicá-la: construir, testar, corrigir os erros e enviar, sem pedir outra confirmação. Se um erro não puder ser corrigido, não publicar e avisar. Fora de uma atualização pedida, só enviar com autorização do dono do app.
5. O repositório é público. Nunca incluir dados de parceiros, igrejas ou valores, backups `.elo`, CSVs de reunião, senhas ou chaves; nem em exemplos, testes ou mensagens de commit.
6. A cada versão, aumentar `VERSION` em `sw.js` e atualizar o texto da versão que aparece em Config > Sincronia.
7. Conferir em tela de computador e de celular antes de entregar.
8. Entrega: um zip sem pastas, só com os arquivos alterados. O app completo, só quando o dono do app pedir.
9. A cada versão, conferir se algo muda no formato do CSV e nas instruções do projeto Parceiros.
10. Um chat por tarefa. Ao terminar, atualizar o `STATUS.md`.
