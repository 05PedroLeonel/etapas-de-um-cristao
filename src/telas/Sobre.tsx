// Sobre e privacidade: o que fica onde, sem promessas vagas.
import { Folha } from "../ui/comum";

export function Sobre({ aberto, aoFechar }: { aberto: boolean; aoFechar: () => void }) {
  return (
    <Folha aberta={aberto} aoFechar={aoFechar} titulo="Sobre e privacidade" larga>
      <div className="texto-longo">
        <h2>Sobre o jogo</h2>
        <p>
          <strong>Etapas de um Cristão</strong> é um jogo de discipulado para a célula. Ser cristão não se resume a
          frequentar a igreja, participar da célula ou conhecer histórias bíblicas: envolve transformação, amadurecimento e
          uma vida que reflete Cristo nos detalhes.
        </p>
        <p>
          <strong>XP e nível</strong> medem participação e constância. <strong>A etapa</strong> mostra o seu momento
          espiritual. Uma coisa não é a outra: dá para ter muito XP e estar numa etapa inicial, e está tudo bem.
        </p>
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
              <td>Seu aparelho</td>
              <td>Guarda seu jogador, suas respostas e o que você já recebeu, para você voltar direto ao mapa.</td>
            </tr>
            <tr>
              <td>Aparelhos dos líderes</td>
              <td>Guardam uma cópia das respostas de todos para acompanhar e responder.</td>
            </tr>
            <tr>
              <td>Relays EMQX e Mosquitto</td>
              <td>
                Transportam as mensagens e guardam a última versão de cada uma, sempre criptografadas. Recebem metadados
                técnicos de conexão (como o IP).
              </td>
            </tr>
            <tr>
              <td>GitHub Pages</td>
              <td>Entrega o site; o GitHub recebe as requisições de acesso.</td>
            </tr>
          </tbody>
        </table>
        <h2>Quem vê o quê</h2>
        <ul>
          <li>
            Suas respostas são criptografadas de ponta a ponta: só <strong>você e os líderes</strong> conseguem ler.
          </li>
          <li>Os outros jogadores veem apenas seu nome, sua cor, sua etapa e se você está online.</li>
          <li>O gabarito dos líderes nunca chega aos jogadores.</li>
          <li>
            A senha de líder não fica no código do site: ela abre, no aparelho de quem digita, um cofre com as chaves dos
            líderes.
          </li>
          <li>O link da célula é a chave de entrada. Compartilhe só com quem faz parte.</li>
        </ul>
        <h2>Limites, com sinceridade</h2>
        <ul>
          <li>
            Os relays são serviços públicos e gratuitos, sem garantia de funcionamento. Se um falhar, o outro segue; se os
            dois perderem as mensagens guardadas, os aparelhos reenviam sozinhos o que tiverem.
          </li>
          <li>
            Limpar os dados do navegador apaga seu jogador deste aparelho. Guarde o <strong>código de recuperação</strong>{" "}
            do seu perfil.
          </li>
          <li>Evite escrever dados sensíveis de terceiros nas respostas.</li>
        </ul>
        <p className="dica pequena">
          Forma de conectar os celulares inspirada no jogo Dizisso (github.com/viniciusrp64/dizisso).
        </p>
      </div>
    </Folha>
  );
}
