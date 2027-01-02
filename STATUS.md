# Andamento do Elo

Atualizado em 02/01/2027.

- **Versão atual:** 4.7 (`elo-v42` em `sw.js`), de 02/01/2027. A anterior é a 4.6, do mesmo dia.
- **Próxima versão:** 4.8, quando o dono do app pedir.

## Pronto
Entregue na 4.7:
1. **Salvar no Google Drive**, em Segurança e no aviso de backup. No celular, abre a lista de compartilhar: o aplicativo Drive pergunta a conta e a pasta. No computador, abre a janela de salvar, para escolher a pasta do Google Drive para computador, e confere o arquivo gravado. Cancelar não conta mais como backup feito.
2. **Prazo sem senha** ("Pedir a senha de novo depois de"): conta da entrada e vale ao sair, voltar, trocar de app ou fechar tudo. Vencido durante o uso, espera uma pausa de até 5 minutos. "Bloquear" encerra na hora.
3. **Biometria sem PRF:** no Android, a chave é criada no próprio aparelho, sem passar pelo Bitwarden. Se o aparelho não gerar chave (PRF), a biometria funciona mesmo assim, com proteção um pouco menor, avisada na tela.
4. **Histórico:** caixas "Criar tarefa" e "Criar pedido de oração". Com as duas, a tarefa vem primeiro e o app pergunta se usa a informação dela no pedido.
5. **Frequência no pedido de oração** (todos os dias, toda semana, 15 dias, todo mês; vazio = rodízio): o pedido entra em "Para hoje" e no sorteio quando passa esse tempo desde a última oração por ele.

Detalhes para quem for mexer no código:
- `sess` no IndexedDB guarda `{k: CryptoKey não exportável, t0, min}`. `bootMode` chama `Vault.resume`; qualquer falha cai na tela de senha. Com o app fechado, a sessão vencida só é apagada na próxima abertura.
- `slots.bio.k` = biometria sem PRF; `slots.bio.ct` = com PRF (a de antes, que continua valendo).
- O Chrome não compartilha `.elo`, por isso o nome `.elo.txt`. Envio direto pela API do Google exigiria um ID de cliente criado pelo dono do app no Google Cloud.
- `p.fq` guarda a frequência, em dias. A 4.6 ignora o campo.

Testes automáticos passaram no Chrome, em tamanho de computador e de celular, com dados fictícios e biometria simulada; os dados da 4.6 abrem sem mudança. Falta testar em celular real (biometria, aplicativo Drive) e no iPhone (Safari).

Entregue na 4.6:
1. **Botão "Subir foto"** ao lado de "Tirar foto" e "Colar foto", na guia Fotos e nos formulários de novo e de edição: pessoas, igrejas, contatos e igrejas do Campo. "Tirar foto" abre a câmera; "Subir foto" abre a galeria ou os arquivos do aparelho. A foto nova entra junto das que já existem.
2. **Imagem que o aparelho não consegue abrir** agora mostra um aviso, em vez de não acontecer nada.

Os botões saem de `fotoBtns`, em `ext.js`. O logo da igreja e a foto em "Editar família" e "Cadastrar várias pessoas" já escolhiam do aparelho e não mudaram. Testes automáticos passaram no Chrome, em tamanho de computador e de celular, com dados fictícios. Falta testar em celular real e no iPhone (Safari).

Entregue na 4.5:
1. **Pessoa só é ligada por toque:** ao digitar um nome, a lista mostra quem já existe (com igreja, cônjuge e pais). Só liga quem for tocado na lista; sem tocar, entra como cadastro novo, mesmo com nome igual. Vale para filhos, outros parentes, netos, cônjuge, pastor da igreja e "Cadastrar várias pessoas".
2. **Trocar o nome de quem já está ligado** pergunta se é correção do nome ou outra pessoa.
3. **Separar dois cadastros juntados por engano:** aviso na ficha quando alguém aparece como filho de duas famílias, e "Não é a mesma pessoa?" na guia Família. O cadastro atual guarda tudo; o novo recebe só a ligação com a família escolhida. Nada é separado sozinho.

Detalhes para quem for mexer no código:
- A regra está em `fsWho` e no comentário acima de `FS_N`. `famFind` e `spFind`, que ligavam por nome igual, não existem mais.
- Nome antigo sem ligação e não alterado fica como está ao salvar: não liga nem duplica.
- `k.kmp` guarda que a pessoa foi confirmada como uma só em duas famílias.
- CSV de reunião: a prévia continua perguntando. Cônjuge diferente do que está na ficha, se marcado, entra como pessoa nova.

Testes automáticos passaram no Chrome, em tamanho de computador e de celular, com dados fictícios; os dados da 4.4 abrem sem mudança. Falta testar em celular real, no iPhone (Safari) e entre dois aparelhos reais.

Entregue na 4.4:
1. **Proteger os dados:** pede armazenamento persistente ao navegador. Se a leitura do cofre falhar, mostra o erro com "Tentar de novo". Se o cofre sumir de um navegador que já teve um, avisa e oferece o backup, em vez de ir direto para a tela de criar cofre.
2. **Ordenar tarefas** no Início e em Agenda > Tarefas: A a Z (nome do parceiro), data, estado e status (ordem das fases da parceria). Tocar de novo inverte, cada aparelho lembra e o que não tem valor vai para o fim. O Início ganhou "Ver todas".
3. **Excluir atividade com repetição:** "Só esta", "Esta e as seguintes" ou "Todas" em tarefas, contato regular, aniversários, eventos e repetições antigas. As concluídas e o Histórico ficam.
4. **Concluir com um toque** em Agenda > Tarefas: salva o texto digitado, grava data e hora do momento e volta à lista no mesmo lugar. Tarefa concluída mostra só "Editar", com relato e data.

Testes automáticos passaram no Chrome, em tamanho de computador e de celular, com dados fictícios, inclusive a passagem da 17.6 para a 4.4 sem mudar os dados. Falta testar em celular real, no iPhone (Safari), entre dois aparelhos reais e com o servidor real de sincronia.

Detalhes da 4.4:
- `c.freq.skip` guarda as datas excluídas do contato regular; `c.bdx`, os lembretes de aniversário excluídos. Um aparelho ainda na 17.6 não conhece esses campos e pode recriar o que foi excluído.
- Mudar a data do aniversário na ficha religa o lembrete.

## Falta
Os pedidos pendentes ficam em `mudanças.md`.

Sugestões do Claude, sem resposta do dono do app:
- Repetição: "Pausar até uma data" no contato regular.
- Concluir: aviso com Desfazer, e o mesmo toque único no Início, na ficha e no Calendário (hoje abrem a janela de data e relato).
- No celular, abrir uma tarefa em Agenda > Tarefas já na altura dela (hoje a tela vai para o topo, acima dos quadros).

Para depois:
- Código por e-mail após 3 senhas erradas
- Revalidação pelo autenticador

## Decidido
- **Numeração:** a 17.6 vale como 4.3. Seguem 4.4, 4.5 até 4.9, e depois 5. Não usar 17.7.
- **Lotes:** os pedidos se acumulam em `mudanças.md` e viram uma versão só quando o dono do app pedir.
- **Publicação:** quando o dono do app pede uma atualização, ela vai até o ar sem nova confirmação, com os erros encontrados corrigidos antes.
- **Dados:** ficam só nos aparelhos, criptografados. No GitHub vai só o código.
