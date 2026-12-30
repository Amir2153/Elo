# Andamento do Elo

Atualizado em 30/12/2026.

- **Versão atual:** 17.6, que equivale à 4.3 (`elo-v38` em `sw.js`), publicada em 25/12/2026.
- **Próxima versão:** 4.4. Construção ainda **não autorizada**.

## Pronto
Entregue na 17.6:
1. Quadros de Tarefas com cor e números no centro
2. Ajuste do logo da igreja: arrastar e zoom
3. Histórico com título, busca e ordenação
4. Endereço completo colado se separa nos campos
5. Campo: Religião e Transfundo com o mesmo menu
6. "Repetir" em Assuntos para retomar
7. Bloquear no canto inferior esquerdo, no computador

Testes automáticos passaram, em computador e celular simulado, com dados fictícios. Falta testar em celular real, entre dois aparelhos reais e com o servidor real de sincronia.

Organização: pasta do PC ligada ao repositório do GitHub em 30/12/2026, com o histórico completo.

## Falta
Pedidos para a 4.4:
1. **Ordenar tarefas** no Início e em Agenda > Tarefas: A a Z, data, estado e status de parceria.
2. **Excluir atividade com repetição:** perguntar "Só esta", "Esta e as seguintes" ou "Todas". Já existe nas séries criadas em "Repetir"; falta no contato regular. Conferir aniversários.
3. **Concluir com um toque** em Agenda > Tarefas: salva, fecha e volta à lista. Tarefa concluída mostra só "Editar".

Sugestões do Claude, sem resposta do dono do app:
- Pedir ao navegador armazenamento persistente e, se a leitura dos dados falhar, mostrar "Tentar de novo".
- Ordenação: tocar de novo inverte, cada aparelho lembra a escolha, e o Início ganha "Ver todas".
- Repetição: "Pausar até uma data" no contato regular, manter as concluídas no Histórico e botão Desfazer.
- Concluir: aviso com Desfazer e o mesmo comportamento no Início e na ficha.

Perguntas em aberto:
- A a Z pelo nome do parceiro ou pelo título da tarefa?
- Ao concluir com um toque, pular a janela de data, hora e relato?

Para depois:
- Código por e-mail após 3 senhas erradas
- Revalidação pelo autenticador

## Decidido
- **Numeração:** a 17.6 vale como 4.3. Seguem 4.4, 4.5 até 4.9, e depois 5. Não usar 17.7.
- **Lotes:** os pedidos se acumulam aqui e viram uma versão só quando o dono do app autorizar.
- **Dados:** ficam só nos aparelhos, criptografados. No GitHub vai só o código.
