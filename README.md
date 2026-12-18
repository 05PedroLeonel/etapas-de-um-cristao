# Discipulado Interativo

Um apoio para deixar o discipulado na célula mais interativo, cada pessoa no próprio celular. O líder monta as
etapas, as partes e as perguntas do jeito da célula (o tema é de quem cria a sala); cada um responde no celular e o
líder acompanha todos ao vivo. Não é para "passar de fase": é para conversar.

O site é geral, para qualquer célula. Toda sala nova começa com um conteúdo de exemplo (veja **Conteúdo inicial**),
que o líder muda à vontade em **Conteúdo**.

## Cabeçalho e menu

Na página inicial, o cabeçalho é igual em todos os sites: **menu (três linhas)** e o **nome do site** de um lado,
**Sou líder** no outro canto. O menu tem **Sou líder**, **Área interativa** (uma pasta com todos os sites, para
navegar entre eles: `src/lib/sites.ts`), **Como funciona para o membro**, **Dúvidas** e **Sobre e privacidade**.
Site novo: um item a mais em `src/lib/sites.ts`, em cada um dos sites.

## Navegação

A navegação é a mesma da **Gestão da Célula**. O visual continua no estilo da Central, em cinza-escuro com verde suave.

- **Topo**: a seta **‹** volta para a página inicial do site; o **nome da sala** volta para o início
  da sala; no canto ficam a conexão, os pontos e o **perfil** (no painel, o selo "Líder" e a coroa para Ajustes).
- **Abas embaixo**: o membro tem **Caminho**, **Minha etapa** e **Perfil**; o líder tem **Ao vivo**,
  **Respostas**, **Membros**, **Conteúdo** e **Ajustes**.
- O botão voltar do celular também funciona dentro da sala.

## Como funciona

**Salas**

- Cada célula tem a sua **sala fechada**. Salas não se misturam: cada uma tem chave e tópicos próprios.
- Um líder com senha cria a sala no início do site com o **nome da célula** (e, se tiver, **setor** e **unidade**),
  uma **senha da sala** (para todos entrarem) e uma **senha de líder da sala** (para o painel, só dela).
- **Não existe atalho para nenhuma sala.** Os membros entram pelo **QR Code** (link) da sala ou pelo **Entrar em
  sala**, digitando os mesmos nomes e a senha. Ao entrar escolhem se o celular deve **lembrar** o personagem ou não
  (nada fica salvo depois de fechar o site, bom para celular emprestado). Dá para trocar de sala pelo perfil.
- Uma sala criada só com link (como a primeira célula) pode ativar a entrada por nome e senha em **Ajustes**.

**Membro**

1. Entra na sala, coloca o nome e escolhe a cor do personagem (sem e-mail).
2. Na página inicial vê **o caminho** com as etapas da sala, cada personagem parado na etapa que a pessoa escolheu.
   Toca na etapa em que acha que está.
3. As perguntas aparecem **uma de cada vez**, de três tipos (como na Célula da Visão):
   - **Reflexão**: a pessoa lê em voz alta e responde na conversa.
   - **Alternativas**: cada um escolhe uma alternativa no celular (dá para trocar até o líder enviar a resposta).
   - **Resposta livre**: cada um escreve a resposta no celular.
4. O líder **envia a resposta** e ela aparece na hora no celular. Nas alternativas o site mostra a certa e corrige;
   na resposta livre o líder marca quem acertou. Cada acerto vale **pontos** (10 nas perguntas do conteúdo inicial,
   ajustável por pergunta). Aí a pessoa segue para a próxima.
5. No fim da etapa pode vir uma **pergunta final** (no conteúdo inicial: Sim, 80% ou mais / Metade / Menos que a
   metade). A resposta dá **pontos** (30 / 20 / 10 por padrão, ajustável) e vale uma vez por rodada.

**Líder**

- Entra pelo botão **Sou líder** com uma das **senhas de líder** (pode haver várias, uma por líder; espaços,
  acentos e maiúsculas não importam).
- **Ao vivo**: em que parte da etapa está o personagem de cada membro, quem está esperando resposta (com a resposta
  já preparada, é só tocar em Enviar), a resposta final e os pontos de cada um. **Nova rodada** volta todo mundo
  para a primeira pergunta.
- **Respostas**: preparar e enviar a resposta de qualquer pergunta. Já vêm respostas prontas para o conteúdo
  inicial. Nas alternativas aparece quantos escolheram cada uma (e a certa); na resposta livre aparece o que cada um
  escreveu, com ✓ e ✗ para marcar quem acertou.
- **Membros**, **Conteúdo** (editar etapas, partes e perguntas: tipo, alternativas, a certa e os pontos) e
  **Ajustes** (link e QR, pontos, senhas, perguntas do projeto, zerar, backup).

**Conteúdo inicial** (`src/lib/semente.ts`, um exemplo que cada sala muda à vontade): 6 etapas, 25 partes e 77 perguntas (23 de reflexão, 28 de alternativas
e 26 de resposta livre), com as respostas prontas para os líderes. Toda sala nova começa com ele. Salas criadas antes
de uma mudança continuam com as perguntas antigas até um líder tocar em **Ajustes › Perguntas do projeto ›
Atualizar perguntas desta sala** (o site não consegue mudar o conteúdo de uma sala sozinho).

## Sem servidor (no estilo do Dizisso)

Inspirado na forma como o [Dizisso](https://github.com/viniciusrp64/dizisso) conecta os celulares: o site é
estático (GitHub Pages) e as mensagens passam por dois relays MQTT públicos, **EMQX** e **Mosquitto**, sempre
criptografadas.

Como aqui os dados precisam durar semanas (posições, respostas enviadas, pontos), cada documento fica **retido** nos
relays, funcionando como caixa postal criptografada: quem abre o app depois recebe tudo na hora. Se um relay perder
as mensagens, qualquer aparelho que tenha uma cópia reenvia sozinho.

| Onde | O que acontece |
|---|---|
| Aparelho de cada jogador | Guarda o jogador e o que já recebeu. |
| Aparelhos dos líderes | Guardam uma cópia do andamento de todos para acompanhar no painel. |
| Relays EMQX e Mosquitto | Transportam e guardam a última versão de cada documento, criptografada; recebem metadados de conexão (IP). |
| GitHub Pages | Entrega o site; o GitHub recebe as requisições de acesso. |

### Segurança

- **Link = chave.** O link `.../#c=<chave>.<impressão>` traz a chave da célula (AES-256-GCM) e a impressão da chave
  dos líderes. O `#` nunca é enviado ao servidor. Os tópicos dos relays são hashes, sem nomes.
- **Respostas de ponta a ponta.** Cada jogador tem chaves próprias (ECDSA + ECDH P-256). As respostas (alternativas,
  resposta livre e pergunta final) e as marcas dos líderes são cifradas entre a pessoa e os líderes: só a própria
  pessoa e a liderança leem. A alternativa certa fica num documento só dos líderes até eles enviarem a resposta. Os outros veem nome, cor,
  etapa, em que pergunta a pessoa está e se está online.
- **Salas fechadas.** O nome da célula, o setor, a unidade e a senha da sala geram (PBKDF2, 300 mil iterações) uma
  chave e um tópico só daquela sala; lá fica, cifrado, o link da célula. Sem a senha certa não dá nem para achar a
  sala. Todo aparelho da sala reenvia esse "ponteiro" aos relays ao conectar, e a senha da sala fica guardada só para
  os líderes. Uma senha fraca pode ser adivinhada por quem souber o nome da célula: escolha uma que só a célula saiba.
- **Senhas de líder.** Não ficam no código. Cada senha abre um cofre (PBKDF2 600 mil iterações + AES-GCM) com as
  chaves privadas dos líderes, e só no aparelho de quem digita. Tentativas limitadas a 5 por minuto no aparelho.
  Cada líder troca a própria senha em **Ajustes**, onde também dá para cadastrar outras.
- **Ninguém se passa por líder.** Configuração, conteúdo, réplicas, aprovações e bônus são assinados com a chave dos
  líderes; a impressão dela está no link. Perfis e respostas são assinados pelo próprio jogador.
- **Respostas enviadas** pelos líderes são assinadas com a chave dos líderes; as preparadas (ainda não enviadas)
  ficam cifradas com uma chave só dos líderes.
- **Pontos** são calculados por regras fixas (uma resposta final por etapa em cada rodada), e o painel do líder
  recalcula tudo.
- Texto digitado é sempre exibido como texto (React escapa HTML). O site publica uma Content-Security-Policy que só
  permite scripts próprios e conexões com os dois relays.
- Sem indexação: `noindex, nofollow` e `robots.txt`. (Observação: em sites de projeto do GitHub Pages, buscadores só
  leem o `robots.txt` da raiz do domínio; a meta tag `noindex` é o que vale.)

### Limites, com sinceridade

- Os relays são serviços públicos de teste, gratuitos e **sem garantia**. Se um cair, o outro segue. Baixe um backup
  de vez em quando (Ajustes → Backup); o arquivo vem cifrado e só abre com o link da célula.
- Cada mensagem retida precisa ficar abaixo de ~100 KB (limite do EMQX). Por isso as respostas enviadas são
  separadas por etapa e limitadas a 1.500 caracteres.
- Limpar os dados do navegador apaga o jogador daquele aparelho. Use o **código de recuperação** do perfil para
  continuar em outro aparelho.
- Sem servidor, não existe validação "no servidor": a proteção é criptográfica. Quem tem o link e conhece uma senha
  fraca de líder (um nome, por exemplo) consegue adivinhá-la offline. Por isso: senhas que ninguém da célula adivinhe.
- **Testado com 200 pessoas** (200 aparelhos simulados, `tests/carga.integracao.ts`). Em sala com mais de 40 pessoas,
  só os líderes recebem quem está online (aviso a cada 30 s, num relay por vez); os membros não, para não gastar
  bateria e internet. Até 40 pessoas, todo mundo vê.

## Rodar no computador

Requer **Node 22.18+** (usa TypeScript direto no Node para testes e scripts).

```bash
npm ci
npm test            # testes do núcleo (sem rede)
npm run test:rede   # ponta a ponta pelos relays públicos, numa célula descartável
                    # (ou com brokers locais: RELAYS=ws://127.0.0.1:1883/mqtt,... npm run test:rede)
npm run dev         # http://127.0.0.1:4321
npm run build       # gera dist/ para o GitHub Pages
```

Em `localhost` dá para simular vários aparelhos no mesmo navegador com `?perfil=1`, `?perfil=2`… (cada um com o
seu armazenamento).

## Criar uma célula

Pelo próprio site: abra o endereço sem link de célula e toque em **Criar sala** (precisa de uma senha de líder da
sala de teste).

Ou pelo terminal, gravando também a gênese no repositório (o site carrega a célula mesmo se os relays perderem as
mensagens):

```bash
npm run celula -- "Nome da célula"   # pede as senhas, uma por linha (as que começam com geral: são senhas gerais)
```

O comando mostra o token do link. **Não** coloque o token no repositório: ele é a chave da célula (a única exceção é
a sala de teste, em `src/lib/padrao.ts`).

## Estrutura

| Pasta | Responsabilidade |
|---|---|
| `src/lib/` | Núcleo sem interface: criptografia, documentos replicados, relays, motor de sincronização, pontos, conteúdo, respostas sugeridas. |
| `src/ui/` | Componentes, personagem, trilha da etapa, identidade visual, ícones, efeitos (sons, confete, vibração). |
| `src/telas/` | Telas: início (salas), entrada, caminho, etapa (perguntas e pergunta final), perfil. |
| `src/lider/` | Painel do líder: ao vivo, respostas, membros, conteúdo, ajustes. |
| `public/celulas/` | Gênese cifrada das células criadas pelo terminal. |
| `tests/` | Testes do núcleo e teste de ponta a ponta pelos relays. |

## Licença

MIT. Fonte Outfit (SIL Open Font License), ícones Lucide (ISC). Visual inspirado na identidade da Central.

## Página inicial

O site é geral, para qualquer célula: o nome de cada célula aparece só dentro da sala dela. A página inicial explica o
projeto e traz três opções: **Testar como membro** (a **sala de teste**, definida em `src/lib/padrao.ts`, aberta para
quem quiser experimentar), **Entrar em sala** (a sala da sua célula, com nome e senha) e **Criar sala**. Não há lista
de salas nem atalho para sala nenhuma: cada sala só se acessa pelo QR Code dela ou pelo Entrar em sala. No alto fica o
**Sou líder**, que abre o painel da sala de teste.

**Só líderes com senha criam sala.** Antes do formulário, o site pede uma senha de líder da sala de teste e confere nos
cofres dela, no próprio aparelho (`src/lib/lideres.ts`), sem gravar nada. Depois o líder preenche o nome da célula
(setor e unidade, se tiver), a senha da sala e a **senha de líder desta sala**, que precisa ser outra: assim a senha
que libera o "Criar sala" não abre o painel de nenhuma sala criada, e uma célula não abre o painel da outra.

Há dois tipos de senha na sala de teste:

- **Senhas pessoais de líder** (uma por líder): abrem o painel da sala de teste e liberam criar salas permanentes.
- **Senha geral** (líder central): o cofre dela não tem chave nenhuma. Ela **não abre painel nenhum**; só libera criar
  salas **temporárias**, que duram 3 dias e depois somem dos celulares e dos relays. Dá para trocar em Ajustes da sala
  de teste.

Os cofres usam o mesmo sal, então a conferência deriva a senha uma vez só, mesmo com muitas senhas.
Sem servidor, isso é uma trava do site: barra o uso normal, mas não alguém que monte as mensagens à mão.

O token da sala de teste fica no código do site de propósito (qualquer um entra nela para testar). Sem a constante em
`padrao.ts`, somem "Testar como membro", "Sou líder" e "Criar sala" da página inicial. Para testar em localhost com
outra sala: `?padrao=<token>`.
