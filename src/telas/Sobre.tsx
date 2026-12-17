// Sobre e privacidade: como funciona e o que fica onde, sem promessas vagas.
import { Folha } from "../ui/comum";

export function Sobre({ aberto, aoFechar }: { aberto: boolean; aoFechar: () => void }) {
  return (
    <Folha aberta={aberto} aoFechar={aoFechar} titulo="Sobre e privacidade" larga>
      <div className="texto-longo">
        <h2>Como funciona</h2>
        <p>
          <strong>Etapas de um Cristão</strong> é um apoio para o discipulado na célula. Ser cristão não se resume a
          frequentar a igreja ou conhecer histórias bíblicas: envolve transformação e uma vida que reflete Cristo nos
          detalhes.
        </p>
        <ol>
          <li>
            Você entra na <strong>sala da sua célula</strong>: pelo link que o líder mandou, ou digitando o nome da
            célula (e, se tiver, setor e unidade) e a senha da sala.
          </li>
          <li>Coloca o seu nome e escolhe a etapa em que acha que está.</li>
          <li>
            As perguntas aparecem uma de cada vez. Nas de <strong>reflexão</strong>, você lê em voz alta e responde na
            conversa. Nas de <strong>alternativas</strong>, escolhe uma no celular. Nas de <strong>resposta livre</strong>,
            escreve a sua resposta.
          </li>
          <li>
            O líder envia a resposta e ela aparece no seu celular. Nas alternativas o site corrige na hora; na resposta
            livre o líder marca quem acertou. Acertou, ganhou pontos. Aí você segue para a próxima.
          </li>
          <li>
            No fim da etapa vem a pergunta final: se a sua vida hoje está de acordo com cada um daqueles pontos. A
            resposta dá pontos.
          </li>
        </ol>
        <p>
          Não existe "passar de fase": os pontos só deixam a conversa mais divertida. O importante é ser sincero.
        </p>
        <h2>Salas separadas</h2>
        <ul>
          <li>
            Cada célula tem a sua sala, fechada com senha. Salas diferentes não se misturam: cada uma tem a sua própria
            chave, e sem a senha certa não dá nem para encontrar a sala.
          </li>
          <li>
            Ao entrar, você escolhe se o celular deve <strong>lembrar</strong> a sala. Se não lembrar, nada fica salvo
            depois que você fecha o site (bom para celular emprestado).
          </li>
          <li>
            Não existe atalho para nenhuma sala: para entrar, é pelo QR Code (link) da sala ou pelo{" "}
            <strong>Entrar em sala</strong>, com o nome e a senha que o líder passou. Para experimentar o site, use a{" "}
            <strong>sala de teste</strong> da página inicial.
          </li>
        </ul>
        <h2>Quem vê o quê</h2>
        <ul>
          <li>Quem está na mesma sala vê o seu nome, o seu personagem, a sua etapa e em que pergunta você está.</li>
          <li>
            As suas respostas (alternativas, resposta livre e pergunta final) são criptografadas de ponta a ponta: só{" "}
            <strong>você e os líderes</strong> conseguem ler.
          </li>
          <li>
            As senhas de líder não ficam no código do site: cada uma abre, no aparelho de quem digita, um cofre com as
            chaves dos líderes.
          </li>
          <li>O link e a senha da sala são a chave de entrada. Compartilhe só com quem faz parte.</li>
        </ul>
        <h2>Onde ficam os dados</h2>
        <p>Não há cadastro com e-mail, anúncios, analytics nem servidor ou banco de dados próprio.</p>
        <table className="tabela">
          <thead>
            <tr>
              <th>Onde</th>
              <th>O que acontece</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Seu celular</td>
              <td>
                Se você escolher lembrar, guarda a sala, o seu jogador e o que você já recebeu, para voltar direto ao
                caminho. Se não, apaga tudo ao fechar o site.
              </td>
            </tr>
            <tr>
              <td>Celulares dos líderes</td>
              <td>Guardam uma cópia do andamento de todos para acompanhar no painel.</td>
            </tr>
            <tr>
              <td>Relays EMQX e Mosquitto</td>
              <td>
                Levam as mensagens entre os celulares e guardam a última versão de cada uma, sempre criptografadas.
                Recebem dados técnicos de conexão (como o IP).
              </td>
            </tr>
            <tr>
              <td>GitHub Pages</td>
              <td>Entrega o site; o GitHub recebe as requisições de acesso.</td>
            </tr>
          </tbody>
        </table>
        <h2>Limites, com sinceridade</h2>
        <ul>
          <li>
            Os relays são serviços públicos e gratuitos, sem garantia de funcionamento. Se um falhar, o outro segue.
          </li>
          <li>
            Limpar os dados do navegador apaga o seu jogador deste celular. Guarde o <strong>código de recuperação</strong>{" "}
            (toque no seu personagem, no alto da tela).
          </li>
        </ul>
        <p className="dica pequena">
          Forma de conectar os celulares inspirada no jogo Dizisso (github.com/viniciusrp64/dizisso).
        </p>
      </div>
    </Folha>
  );
}
