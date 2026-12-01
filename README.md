# Etapas de um Cristão

**Ser cristão nos detalhes.** Um jogo de discipulado para células, cada pessoa no próprio celular.

Ser cristão não se resume a frequentar a igreja, participar da célula ou conhecer histórias bíblicas. Envolve
transformação, amadurecimento e uma vida que reflete Cristo nos detalhes do cotidiano. A jornada tem 6 etapas:

1. **Conhecendo**: conhecer Jesus, entender o Evangelho e começar um relacionamento com Deus.
2. **Aprendendo**: aprender a Palavra e firmar fundamentos bíblicos.
3. **Sendo formado**: deixar Deus transformar caráter, atitudes, pensamentos e escolhas.
4. **Servindo**: serviço cristão, igreja, comunhão e compromisso com o próximo.
5. **Liderando**: responsabilidade espiritual e influência pelo exemplo.
6. **Multiplicando**: compartilhar a fé, ajudar outros a crescer e formar novos discípulos.

## Como funciona

- Cada pessoa entra pelo **link da célula**, cria o jogador só com o nome (sem e-mail, sem senha) e escolhe
  em qual etapa está hoje.
- Cada ponto da etapa é uma **missão** com perguntas de reflexão. "Refleti sobre isso" avança; escrever a resposta
  é opcional, vale XP bônus e o líder pode responder.
- No fim da etapa, o **termômetro** ("A maioria dessas perguntas faz parte da sua vida?") dá o selo FIRME,
  EM CONSTRUÇÃO ou COMEÇANDO. FIRME na etapa atual gera um pedido de avanço para a liderança.
- **XP e nível** medem participação e constância. **A etapa** mostra o momento espiritual. Uma coisa não é a outra.
- Os **líderes e LTs** entram com a senha e acompanham tudo em tempo real: mapa ao vivo, membros, caixa de entrada,
  avanços, gabarito, edição do conteúdo e ajustes.

## Sem servidor (no estilo do Dizisso)

Inspirado na forma como o [Dizisso](https://github.com/viniciusrp64/dizisso) conecta os celulares: o site é
estático (GitHub Pages) e as mensagens passam por dois relays MQTT públicos, **EMQX** e **Mosquitto**, sempre
criptografadas.

Como aqui os dados precisam durar semanas (respostas, XP, réplicas do líder), cada documento fica **retido** nos
relays, funcionando como caixa postal criptografada: quem abre o app depois recebe tudo na hora. Se um relay perder
as mensagens, qualquer aparelho que tenha uma cópia reenvia sozinho.

| Onde | O que acontece |
|---|---|
| Aparelho de cada jogador | Guarda o jogador, as respostas e o que já recebeu. |
| Aparelhos dos líderes | Guardam uma cópia das respostas de todos para acompanhar e responder. |
| Relays EMQX e Mosquitto | Transportam e guardam a última versão de cada documento, criptografada; recebem metadados de conexão (IP). |
| GitHub Pages | Entrega o site; o GitHub recebe as requisições de acesso. |

### Segurança

- **Link = chave.** O link `.../#c=<chave>.<impressão>` traz a chave da célula (AES-256-GCM) e a impressão da chave
  dos líderes. O `#` nunca é enviado ao servidor. Os tópicos dos relays são hashes, sem nomes.
- **Respostas de ponta a ponta.** Cada jogador tem chaves próprias (ECDSA + ECDH P-256). Suas respostas são
  cifradas para os líderes: só a própria pessoa e a liderança leem. Os outros veem apenas nome, cor, etapa e
  presença online.
- **Senha de líder.** Não fica no código. Ela abre um cofre (PBKDF2 600 mil iterações + AES-GCM) com as chaves
  privadas dos líderes, e só no aparelho de quem digita. Tentativas limitadas a 5 por minuto no aparelho.
  Use uma senha forte e troque em **Ajustes**.
- **Ninguém se passa por líder.** Configuração, conteúdo, réplicas, aprovações e bônus são assinados com a chave dos
  líderes; a impressão dela está no link. Perfis e respostas são assinados pelo próprio jogador.
- **XP** é calculado por regras determinísticas a partir das ações (uma vez por pergunta/missão; termômetro só paga
  a melhora), e o painel do líder recalcula tudo. Bônus e avanços só valem com assinatura de líder.
- **Gabarito** cifrado com uma chave só dos líderes: nunca chega aos jogadores.
- Texto digitado é sempre exibido como texto (React escapa HTML). O site publica uma Content-Security-Policy que só
  permite scripts próprios e conexões com os dois relays.
- Sem indexação: `noindex, nofollow` e `robots.txt`. (Observação: em sites de projeto do GitHub Pages, buscadores só
  leem o `robots.txt` da raiz do domínio; a meta tag `noindex` é o que vale.)

### Limites, com sinceridade

- Os relays são serviços públicos de teste, gratuitos e **sem garantia**. Se um cair, o outro segue. Baixe um backup
  de vez em quando (Ajustes → Backup); o arquivo vem cifrado e só abre com o link da célula.
- Cada mensagem retida precisa ficar abaixo de ~100 KB (limite do EMQX). Por isso as respostas são separadas por
  etapa e limitadas a 1.500 caracteres.
- Limpar os dados do navegador apaga o jogador daquele aparelho. Use o **código de recuperação** do perfil para
  continuar em outro aparelho.
- Sem servidor, não existe validação "no servidor": a proteção é criptográfica. Quem tem o link e uma senha fraca de
  líder poderia tentar adivinhá-la offline. Por isso: senha longa.

## Rodar no computador

Requer **Node 22.18+** (usa TypeScript direto no Node para testes e scripts).

```bash
npm ci
npm test            # testes do núcleo (sem rede)
npm run test:rede   # ponta a ponta pelos relays públicos, numa célula descartável
npm run dev         # http://127.0.0.1:4321
npm run build       # gera dist/ para o GitHub Pages
```

Em `localhost` dá para simular vários aparelhos no mesmo navegador com `?perfil=1`, `?perfil=2`… (cada um com o
seu armazenamento).

## Criar uma célula

Pelo próprio site: abra o endereço sem link de célula e toque em "Sou líder e quero criar uma célula nova".

Ou pelo terminal, gravando também a gênese no repositório (o site carrega a célula mesmo se os relays perderem as
mensagens):

```bash
npm run celula -- "Nome da célula"   # pede a senha de líder
```

O comando mostra o token do link. **Não** coloque o token no repositório: ele é a chave da célula.

## Estrutura

| Pasta | Responsabilidade |
|---|---|
| `src/lib/` | Núcleo sem interface: criptografia, documentos replicados, relays, motor de sincronização, XP, conteúdo. |
| `src/ui/` | Componentes, mapa (trilha), ícones, efeitos (sons, confete, vibração). |
| `src/telas/` | Telas do jogador: entrada, mapa/lista, fase, missão, termômetro, perfil, notificações. |
| `src/lider/` | Painel do líder: mapa ao vivo, membros, caixa de entrada, avanços, gabarito, conteúdo, ajustes. |
| `public/celulas/` | Gênese cifrada das células criadas pelo terminal. |
| `tests/` | Testes do núcleo e teste de ponta a ponta pelos relays. |

## Licença

MIT. Fontes Inter e Bricolage Grotesque (SIL Open Font License), ícones Lucide (ISC).
