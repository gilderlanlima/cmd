# Historico de Versoes

Este arquivo registra as versoes publicadas do projeto e os commits relacionados a cada release.

## 3.25.2

- `feat: variavel {primeiro_nome} nos disparos`

## 3.25.1

- `fix: horario de disparos e agendamentos gravado 3 horas antes`

## 3.25.0

- `feat: disparo para todos os contatos, sem criar lista`

Em Novo disparo, o campo Lista de Contato ganhou a opção "Todos os contatos": envia para todos os contatos ativos de WhatsApp, sem os grupos.

## 3.24.0

- `feat: alerta de urgente, busca nas conversas e catalogo no chat`

Marca URGENTE quando o cliente mostra pressa ou reclama. Tela para buscar palavras em todas as conversas, respeitando o que cada atendente pode ver. Catálogo de produtos com foto e preço, enviado pelo menu "+" da conversa.

## 3.23.0

- `feat: tela Midia, limite de armazenamento por empresa e midia de grupos sob demanda`

Nova tela Mídia para o administrador ver, baixar e apagar os arquivos. Cada empresa tem um limite (1 GB por padrão), com a barra de uso no menu superior. Opção de não baixar sozinho as mídias de grupos. Correção de segurança nas configurações da empresa.

## 3.22.0

- `feat: enviar chave Pix na conversa`

Botão Chave Pix no menu "+" envia o mesmo cartão do WhatsApp Business. O administrador cadastra a chave uma vez.

## 3.21.1

- `fix: contador de mensagens não lidas mostra a quantidade certa`

A cada mensagem o total acumulado era somado de novo, e o número crescia muito além das mensagens recebidas.

## 3.21.0

- `feat: espiar conversa sem marcar como lida`

Olhinho na lista de atendimentos abre a conversa somente para leitura: o contato não vê o azul, o atendimento não é aceito e as não lidas continuam.

## 3.20.2

- `fix: mensagens simultaneas do mesmo contato nao abrem dois atendimentos`

## 3.20.1

- `fix: mensagens voltam a chegar quando o WhatsApp envia status`

A conexao caia a cada 50 minutos com "Stream Errored (ack)" porque os pacotes de status nao eram confirmados, e as mensagens recebidas ficavam paradas na fila do WhatsApp.

## 3.20.0

- `feat: novo dashboard de atendimento`

Painel no menu com indicadores do periodo comparados ao anterior, movimento por dia e hora, filas, equipe, grupos, conexoes, satisfacao, filtros e exportacao em Excel.

## 3.19.1

- `fix: tela volta a atualizar sozinha e imagens chegam ao destinatario`

A conexao em tempo real era aberta sem o token e recusada pelo servidor. Anexos usavam o LID como telefone, nao eram entregues e criavam um contato duplicado.

## 3.19.0

- `feat: novo layout do painel do contato e da barra de digitacao`
- `feat: novo layout da janela de novo atendimento`

## 3.18.0

- `feat: novo layout da tela de atendimentos`

Barra unica com filas, lupa, filtros, abertos/resolvidos, novo atendimento e menu. Abas com contadores, itens mais limpos com acoes ao passar o mouse, grupos discretos e cabecalho do chat em uma linha.

## 3.17.6

- `style: lista de atendimentos em tamanho intermediario`

A lista compacta ficou pequena demais: fotos, textos e etiquetas voltam a crescer um pouco.

## 3.17.5

- `fix: campo de mensagem alto depois de fechar os detalhes do contato`

## 3.17.4

- `fix: envio de texto instantaneo e lista sem piscar`

A mensagem aparece na conversa assim que e enviada, com o relogio ate o WhatsApp confirmar. A recarga automatica da lista nao mostra mais o carregamento.

## 3.17.3

- `fix: tela "Welcome to nginx" apos atualizar`

Um erro de sintaxe na lista de atendimentos impedia a geracao da tela. A atualizacao agora e interrompida se a tela nao for gerada, mantendo a versao anterior no ar.

## 3.17.2

- `fix: mensagens sem atualizar a pagina e encaminhamento de anexos`

A conversa aberta confere mensagens novas ao reconectar, ao voltar para a aba e a cada 15 segundos. Encaminhar imagem, PDF e audio voltou a funcionar. Corrigida uma falha de seguranca na busca de mensagem.

## 3.17.1

- `style: lista de atendimentos mais compacta`
- `fix: envio de imagens e audios falhava por falta do ffmpeg`

Linhas, fotos, etiquetas e cabecalhos de grupo menores, para caber mais conversas na tela.

O envio de prints (PNG) e audios voltou a funcionar: o ffmpeg passa a estar disponivel em /usr/bin no servidor.

## 3.17.0

- `feat: marcar participantes com @ nos grupos`

Nos atendimentos de grupo, digitar @ abre a lista de participantes. O marcado e avisado no WhatsApp, e o CRM mostra o nome no lugar do numero.

## 3.16.0

- `feat: barra lateral do atendimento pode mostrar conexao, fila ou atendente`

Em Configuracoes, cada empresa escolhe o que aparece na faixa colorida de cada atendimento: a conexao (padrao), a fila ou o atendente, com a cor correspondente. Requer migracao do banco (coluna ticketSideBar).

## 3.15.1

- `fix: carteira so de fila falhava por coluna obrigatoria no banco`

Nova migracao torna o atendente da carteira opcional de fato. Corrige o pedido de teste do site, a carteira so por fila e as acoes rapidas.

## 3.15.0

- `feat: pedido de teste do site entra na carteira da fila BOLSOOS`

Quando chega a mensagem do formulario Solicitar teste do site do BolsoOS, o contato e atrelado automaticamente a carteira da fila BOLSOOS (sem atendente fixo) e o ticket nasce pendente nessa fila. Vale para WhatsApp normal e oficial.

## 3.14.0

- `feat: acoes rapidas para contatos selecionados`

Ao selecionar varios contatos aparece o menu Acoes rapidas: atrelar a carteira (fila e, se quiser, atendente), remover da carteira e desativar ou reativar o chat automatico, tudo de uma vez.

## 3.13.0

- `feat: carteira de cliente so por fila ou por atendente`

A carteira do contato pode ser de uma fila inteira (ex.: time de pos-vendas) ou de um atendente em uma fila. Carteira so de fila entra pendente na fila do time, sem atendente fixo, e os atendentes da fila veem esses contatos. Carteira com atendente continua como antes. Requer migracao do banco (walletId opcional).

## 3.12.0

- `fix: horario das mensagens no fuso do Brasil e permissoes do usuario em interruptores`

As variaveis de hora, data e saudacao das mensagens (bom dia, boa tarde) usavam o horario UTC do servidor; agora usam America/Sao_Paulo. A aba Permissoes do usuario virou interruptores agrupados com descricao. Janelas de fila e usuario com cantos arredondados e espacamento maior.

## 3.11.0

- `fix: carteira desatrelada nao volta mais e ajustes de layout em Contatos, Empresas e Planos`

Ao remover o atendente da carteira e salvar, o servidor recriava o vinculo antigo; agora a carteira nao segue junto com os dados do contato. Lista de contatos com foto/inicial, carteira em etiqueta, acoes em uma linha com dicas e icone do Web Chat. Formularios de Empresas e Planos com campos alinhados.

## 3.10.4

- `fix: layout dos horarios de atendimento das filas e conexoes`

Campos de hora sem sobreposicao de textos, um cartao por dia com Turno A e Turno B, e botao para copiar a segunda-feira para os demais dias.

## 3.10.3

- `fix: lista de atendentes da carteira aparecia atras da janela e foto do contato`

A lista de atendentes e de filas abria por tras da janela do contato e ficava invisivel; agora aparece na frente. O cadastro mostra a foto do contato e ja escolhe a primeira fila do atendente.

## 3.10.2

- `fix: carteira de cliente encontra o atendente e novo layout do cadastro de contato`

A busca de atendente na carteira exigia 3 letras e perdia a fila; agora lista os atendentes ao abrir, filtra ao digitar e usa as filas da empresa quando o atendente nao tem fila. O cadastro de contato foi reorganizado em secoes (dados, carteira, atendimento, informacoes extras).

## 3.10.1

- `fix: importacao de contatos do aparelho e cores da marca`

A importacao do aparelho padrao lia apenas um contato; agora junta todos os contatos da conexao, e a gravacao deixou de criar uma linha por contato. O azul do sistema passou a ser o azul da logo (#134BF5).

## 3.10.0

- `feat: andamento da atualizacao na tela e e-mail no Web Chat`

Configuracoes > Atualizacoes mostra barra de progresso, etapas (baixar, construir, banco, reiniciar), tempo e resultado, e reabre mostrando o andamento se a tela for recarregada. Atualizacao travada ha mais de 40 min deixa de bloquear novas tentativas. O Web Chat aceita o e-mail do visitante e devolve o numero do atendimento.

## 3.9.0

- `feat: Web Chat mostra o atendente que aceitou e aplica negrito`

O visitante ve "Nome esta atendendo voce" quando um atendente aceita o ticket (e de novo se for transferido). Texto entre asteriscos aparece em negrito.

## 3.8.2

- `fix: lista de atendimentos mostra o atendente antes da fila`

## 3.8.1

- `fix: aviso das 24h da Meta so aparece no WhatsApp Oficial`

O aviso deixou de aparecer no Web Chat e nas demais conexoes.

## 3.8.0

- `feat: Web Chat pede avaliacao ao encerrar o atendimento`

Ao encerrar o ticket, o chat do visitante mostra "Como foi o atendimento?" com 5 estrelas.
A nota entra nas avaliacoes do CRM (escala 0 a 10) e marca o atendimento como avaliado.

## 3.7.2

- `fix: Web Chat atualiza nome com empresa e WhatsApp ao abrir a pagina`

Antes os dados do contato so mudavam ao enviar uma mensagem nova. Agora o chat atualiza
o contato (nome - empresa e WhatsApp) assim que a pagina abre, para quem ja conversou.

## 3.7.1

- `feat: Web Chat avisa o visitante quando o atendimento e encerrado`

Quando o atendente encerra o ticket no CRM, o chat do visitante mostra
"Atendimento encerrado em dd/mm/aaaa as hh:mm" na conversa.

## 3.7.0

- `feat: Web Chat pede o WhatsApp e mostra o nome da empresa do cliente`

O chat agora pede nome e WhatsApp (com DDD). O site pode informar quem esta logado em
`window.BosWebchat = { name, company, phone }`: o chat nao pergunta o que ja sabe e o nome
do contato aparece como "Nome - Empresa". WhatsApp e empresa ficam nas informacoes do
contato e numa nota interna no primeiro atendimento.

## 3.6.1

- `fix: conexao Web Chat nasce conectada em vez de ficar Conectando`

Web Chat nao pareia sessao, entao a conexao agora nasce Conectada e ja com o token do codigo
de instalacao. Migracao corrige as conexoes Web Chat ja criadas.

## 3.6.0

- `feat: canal Web Chat com codigo de instalacao para o site`

Novo canal Web Chat: em Conexoes, o botao Codigo de instalacao gera um script para
colar no site. O visitante abre o bate-papo (botao flutuante), informa o nome e conversa;
cada conversa vira um ticket do canal e as respostas do atendente aparecem para o
visitante em segundos. So texto por enquanto.

## 3.5.1

- `feat: empresa gerenciada leva a conexao para a conta da plataforma`

Ao ativar uma empresa do BolsoOS como "Eu gerencio a conexao", a conexao de WhatsApp
passa a aparecer em Conexoes da empresa de quem ativou (conta master), com tickets e
mensagens ali. Ao criar a conta do cliente, a conexao volta para a empresa dele.
Uma sessao ja conectada e reiniciada sem pedir o QR de novo.

## 3.5.0

- `feat: ativar empresa do BolsoOS no CRM e novo visual do painel`

Painel Empresas BolsoOS redesenhado (resumo, situacao, numero formatado, avisos
legiveis) e botao Ativar empresa com duas opcoes: a plataforma gerencia a conexao,
ou o cliente recebe conta propria no CRM (e-mail e senha provisoria mostrada uma
unica vez) e a plataforma deixa de gerenciar. A conexao de WhatsApp e a mesma para
o BolsoOS e para o CRM.

## 3.4.4

- `fix: envio de mensagem do BolsoOS falhava por chave estrangeira em TicketTraking`

O envio criava o ticket com usuario 0, que nao existe. Agora o ticket nasce sem usuario.

## 3.4.3

- `fix: pagina de conexao sempre pergunta QR Code ou WhatsApp Oficial`

A pagina publica de conexao pulava a escolha quando ja havia um QR gerado.
Agora a escolha aparece sempre antes do QR Code.

## 3.4.2

- `fix: build do frontend na atualizacao Docker usa o .env do frontend`

O .dockerignore do frontend excluia o .env, que define o endereco do backend e
desliga o ESLint no build. Agora o .env entra no build.

## 3.4.1

- `fix: atualizacao pela tela funciona na instalacao com Docker`

A tela Configuracoes > Atualizacoes dependia de git e systemd no servidor e dava
erro na instalacao com Docker. Agora, com `SYSTEM_UPDATE_MODE=docker`, as versoes
vem das releases do GitHub e o botao Atualizar agora aciona um script do servidor
(build, migracoes e reinicio dos containers). Dockerfiles, script e units do
systemd entram no repositorio; passo a passo em `docs/atualizacao-docker.md`.

## 3.4.0

- `feat: painel e API para conectar as empresas do BolsoOS ao CRM`

Nova integracao com o BolsoOS: cada empresa do ERP vira uma empresa do CRM com
chave de API propria e o proprio numero de WhatsApp. API de parceiro (cadastro de
empresa e chave), API da empresa (conexao, envio, recibos e avisos assinados),
pagina publica de conexao por QR Code (`/conectar/:token`, com escolha entre
WhatsApp Oficial em breve e QR Code) e painel "Empresas BolsoOS" para o
super usuario acompanhar status, numero, mensagens do mes e gerar o link de
conexao. Requer `BOLSOOS_PARTNER_KEY` no ambiente do backend.

## 3.3.27

- `style: padroniza tamanho, espacamento e fonte em todo o CRM`

Tema global com escala tipografica unica, campos, botoes, tabelas, abas e dialogos
em tamanho pequeno e espacamentos consistentes. Cabecalho de pagina e titulos
alinhados, aviso de nova versao movido para o canto inferior, filtros e tabela de
Relatorios reorganizados, textos em caixa alta normalizados.

## 3.3.26

- `style: refina o layout do modal de plantonista`

Modal de plantao mais compacto e sobrio: campos, botoes e interruptores em
tamanho pequeno, espacamentos proporcionais, tipografia menor e mais leve,
janela mais estreita e botao Cancelar em estilo neutro.

## 3.3.25

- `style: troca todas as logos e icones pelas da Ideia no Bolso`

Logos do login, da barra superior, favicons e icones do app (Android, Apple,
Microsoft) substituidos pelas versoes oficiais da Ideia no Bolso, com as
margens transparentes cortadas.

## 3.3.24

- `fix: importa Pagination de @material-ui/lab na tela de Campanhas`

Corrige o build do frontend em instalacao nova: a tela de Campanhas importava
Pagination de @material-ui/core (que nao a exporta na 4.x) e o build deixava
de gerar o index.html. Agora vem de @material-ui/lab, como na tela de Relatorios.

## 3.3.23

- `193a347` - `style: substitui icones do menu e barra superior pelo set Lucide`
- `400601f` - `style: pacote de customizacao visual (conexoes, contatos, API, plantao, tema)`
- `05f6af7` - `feat: permite escolher upgrade ou downgrade na tela de Atualizacoes`
- `4ef6734` - `fix: remove opcao de adicionar imagem no modal de conexoes`
- `4462e16` - `fix: alinha selo do usuario responsavel na lista de tickets`

Pacote grande de customizacao visual: icones do menu lateral e barra superior
trocados para o set Lucide (traco fino, mais atual); conexoes viram grid de
cards responsivo; contatos ganham cabecalho fixo com so o grid rolando;
pagina da API redesenhada com a paleta da marca; modal de plantao
reestruturado em secoes; pequenos ajustes de tema global (chips, tabelas,
cards, modais, tooltips). Alem disso, a tela de Atualizacoes agora permite
tambem reverter para uma das ultimas 3 releases, nao so atualizar para a
mais nova. Remove o botao de adicionar imagem no modal de conexoes e
corrige o alinhamento do selo do usuario responsavel na lista de tickets.

## 3.3.22

- `7fb5c99` - `fix: horario dos tickets refletia rotina de fila, nao a ultima mensagem`
- `bc9fd31` - `fix: exibe lastMessageAt (com fallback pra updatedAt) na lista de tickets`
- `d6af452` - `style: redesenha tela de login com identidade tecnologica`
- `0630f38` - `style: redesenha notificacoes (toasts) com visual mais profissional`
- `55306cf` - `fix: update.sh nunca rodava migracoes de banco de dados`

Corrige o horario exibido nos tickets (agora reflete a ultima mensagem real, nao rotinas
administrativas que tocavam updatedAt). Redesenha a tela de login (gradiente indigo/ciano,
tipografia Inter/Roboto Mono, botao proporcional) e as notificacoes do sistema (cantos
arredondados, texto centralizado, visual mais profissional). Corrige o botao "Atualizar
agora" para tambem rodar migracoes pendentes de banco de dados (esta e a primeira release
desde essa correcao que inclui uma migracao real - add-last-message-at-to-tickets).

## 3.3.21

- `d36b444` - `fix: remove checagem -x incorreta que pulava a publicacao do frontend`

Corrige a causa raiz do frontend em producao ficar desatualizado apos uma atualizacao:
o update.sh checava permissao de execucao direta num script que e 700 (root:root)
de proposito, entao a checagem sempre falhava e a publicacao do frontend era pulada
silenciosamente. Aplicado e validado em producao (wp.ideianobolso.com / wp-bk.ideianobolso.com).

## 3.3.20

- `5443206` - `fix: corrige erros de console no ambiente local`
- `982cdd5` - `fix: corrige overflow de pagina inteira e fallback de avatar quebrado`
- `53c2a79` - `fix: remove barras de rolagem duplicadas na tela de Configuracoes`
- `2b94f01` - `style: adiciona respiro e visual de cartao ao grid de tickets`
- `6d3e367` - `fix: painel de Atualizacoes agora compara contra a ultima release, nao o HEAD do main`

Corrige um bug de layout profundo: o `<main>` da aplicacao nao era flex, entao paginas de
altura total (como a de Tickets) nao descontavam o espaco do cabecalho e forcavam a pagina
inteira a rolar. Corrige tambem 3 barras de rolagem duplicadas em Configuracoes, avatares
quebrados (401) apos login sem foto de perfil, avisos de erro no console do chat, e o painel
de Atualizacoes exibindo "atualizacao disponivel" incorretamente quando nao havia release nova.

## 3.3.19

- `9c55862` - `fix: evita que NODE_ENV=production do backend quebre o build do update.sh`

## 3.3.18

- `53e062e` - `fix: automatiza correcao do bug ajv-keywords no update.sh`

## 3.3.17

- `7ae5795` - `feat: troca atualizacao automatica de pm2 para systemd + corrige charset do HTML`

Primeiro deploy em producao (VPS Hostinger, wp.ideianobolso.com / wp-bk.ideianobolso.com).
O painel de Atualizacoes passa a reiniciar o backend via systemd em vez de pm2 (pm2 nao
funcionava nesta VPS) e agora tambem publica o build do frontend automaticamente.

## 3.3.16

- `b07eed4` - `style: torna notificacao de versao mais discreta e remove referencias a GitHub/commit`
- `c2a91a1` - `fix: corrige banner de versao esticado no Firefox e reformula tela de login`

Notificacao de nova versao agora e um selo discreto de uma linha (sem mencionar GitHub/commit,
com descricao do que muda e para qual versao); corrigido bug de Firefox que esticava esse selo
quase full-width; tela de login com tipografia/inputs revisados, botao "Entrar" no tamanho certo,
selo de conexao segura HTTPS/TLS real, numero da versao e rodape com razao social/CNPJ/endereco.

## 3.3.15

- `f209580` - `fix: remove position:fixed indevido do MessageInput em telas estreitas`

Corrige o corte visual (barra escura/conteudo cortado do lado esquerdo) que aparecia no
banner "Ticket Aguardando" e na caixa de mensagem em telas mais estreitas: o wrapper usava
`position:fixed; left:0; right:0` abaixo do breakpoint "sm", o que ancorava o elemento na
viewport inteira em vez da coluna do chat, fazendo-o renderizar por baixo do menu lateral.

## 3.3.14

- `f67f748` - `fix: corrige overflow horizontal especifico do Firefox (botoes de acao e input de mensagem)`
- `2331ecd` - `fix: corrige conteudo invisivel por overflow em 33 paginas com tabela/lista`
- `f040e3e` - `chore: bump version to 3.3.14`

Observacao: a v3.3.13 foi publicada e depois removida (tag e release apagadas do GitHub) a pedido do usuario, que pediu para nunca usar o numero 13 em versionamento deste ou de qualquer outro projeto. O commit de correcao (f67f748) segue valido e faz parte da 3.3.14.

## 3.3.12

- `d807cd0` - `fix: remove uso de 100vw na AppBar principal (corta conteudo com scrollbar)`
- `e7536ae` - `chore: bump version to 3.3.12`

## 3.3.11

- `eee7861` - `fix: corrige causa raiz do scroll lateral - deteccao de largura de tela`
- `6e8ddbb` - `chore: bump version to 3.3.11`

## 3.3.10

- `afd61d2` - `fix: corrige scroll lateral real na lista de mensagens do ticket`
- `ee4312c` - `chore: bump version to 3.3.10`

## 3.3.9

- `19ca310` - `fix: corrige scroll lateral na conversa do ticket e crash no login`
- `a956c4e` - `chore: bump version to 3.3.9`

## 3.1.8

- `db9a042` - `feat: adiciona atualizacao automatica do sistema via GitHub`
- `c0b27b5` - `fix: corrige exclusao de conexoes e fecha multiplas falhas de seguranca`
- `0139137` - `chore: bump version to 3.1.8`

## 3.0.0

- `24c63aa` - `feat: reorganiza tickets por tags e expande gestao operacional`

## 3.1.1

- `c8bcd7e` - `feat: entrega pacote 3.1.1 com plantao e melhorias operacionais`

## 2.1.6

- `4220fb9` - `chore: prepara release 2.1.6`

## 2.1.5

- `07616af` - `style: remove mensagem vazia do painel e prepara release 2.1.5`

## 2.1.4

- `5652111` - `fix: corrige download de arquivos e prepara release 2.1.4`

## 2.1.3

- `b688d2a` - `fix: corrige importacao de contatos, tags e atualizacao em tempo real`
- `a9d917f` - `fix: corrige URL da API no login em producao`

## 2.1.2

- `1920104` - `style: prepara release 2.1.2 com ajustes no login e drawer`
- `1cc8bf9` - `Revert "style: adiciona scroll ao menu lateral do painel"`
- `90e2822` - `style: adiciona scroll ao menu lateral do painel`
- `f71c052` - `style: corrige encaixe da logo no drawer do painel`
- `4a9306a` - `style: adiciona respiro global aos containers do painel`

## 2.1.1

- `b2c08d4` - `chore: prepara release 2.1.1`
- `8c8445a` - `feat: adiciona dark mode com contraste ajustado na tela de login`
- `82d0ce3` - `style: refina hierarquia visual da tela de login`
- `8c289c0` - `style: centraliza formulario no container da tela de login`
- `e9c69cf` - `style: ajusta versao e responsividade da tela de login`
- `5388fac` - `style: refina alinhamento e responsividade da tela de login`
- `deca9e4` - `style: reformula tela de login com vitrine visual do CRM`

## 2.0.0

- `66c0b35` - `chore: define versao 2.0.0`
