# Andamento do Elo

Atualizado em 30/12/2026.

- **Versão atual:** 4.4 (`elo-v39` em `sw.js`), de 30/12/2026. A anterior, 17.6, equivale à 4.3.
- **Próxima versão:** 4.5, quando o dono do app pedir.

## Pronto
Entregue na 4.4:
1. **Proteger os dados:** pede armazenamento persistente ao navegador. Se a leitura do cofre falhar, mostra o erro com "Tentar de novo". Se o cofre sumir de um navegador que já teve um, avisa e oferece o backup, em vez de ir direto para a tela de criar cofre.
2. **Ordenar tarefas** no Início e em Agenda > Tarefas: A a Z (nome do parceiro), data, estado e status (ordem das fases da parceria). Tocar de novo inverte, cada aparelho lembra e o que não tem valor vai para o fim. O Início ganhou "Ver todas".
3. **Excluir atividade com repetição:** "Só esta", "Esta e as seguintes" ou "Todas" em tarefas, contato regular, aniversários, eventos e repetições antigas. As concluídas e o Histórico ficam.
4. **Concluir com um toque** em Agenda > Tarefas: salva o texto digitado, grava data e hora do momento e volta à lista no mesmo lugar. Tarefa concluída mostra só "Editar", com relato e data.

Testes automáticos passaram no Chrome, em tamanho de computador e de celular, com dados fictícios, inclusive a passagem da 17.6 para a 4.4 sem mudar os dados. Falta testar em celular real, no iPhone (Safari), entre dois aparelhos reais e com o servidor real de sincronia.

Detalhes para quem for mexer no código:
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
