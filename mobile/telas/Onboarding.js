import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { cor, sombra, raio } from '../visual';

/* ---------- Conteúdo das telas de introdução ---------- */

const COMO_USAR = [
  ['1', 'Crie sua conta', 'Só usuário e senha, sem e-mail.'],
  ['2', 'Responda o questionário', 'São 10 informações rápidas, em cerca de 2 minutos.'],
  ['3', 'Entenda o resultado', 'Veja seu nível de risco e, se quiser, peça a explicação por IA.'],
  ['4', 'Acompanhe sua evolução', 'Compare peso, IMC, cintura e pontuação ao longo do tempo.'],
  ['5', 'Conte seus passos', 'Use o contador para criar o hábito de caminhar.'],
];

const CRITERIOS = [
  ['Idade', 'O risco de diabetes tipo 2 aumenta com o passar dos anos.'],
  ['Peso e altura (IMC)', 'O excesso de peso dificulta o trabalho da insulina, hormônio que controla o açúcar no sangue.'],
  ['Cintura', 'Gordura acumulada na barriga (visceral) está ligada à resistência à insulina.'],
  ['Atividade física', 'Movimento ajuda o corpo a aproveitar o açúcar do sangue.'],
  ['Frutas e vegetais', 'A alimentação do dia a dia influencia o controle da glicose.'],
  ['Remédio para pressão', 'Pressão alta e diabetes tipo 2 costumam aparecer juntas.'],
  ['Glicose alta no passado', 'Indica que o corpo já teve dificuldade em controlar o açúcar.'],
  ['Histórico familiar', 'Ter parentes com diabetes aumenta a chance, por fatores genéticos.'],
];

const TERMOS = [
  ['Não é diagnóstico',
    'O app é uma ferramenta de triagem. Ele não diagnostica doenças e não substitui consulta, exames ou orientação de um profissional de saúde. Nunca o use como primeira ou única fonte de opinião sobre a sua saúde.'],
  ['Em caso de dúvida ou sintomas',
    'Procure um médico. Em situação de emergência, busque atendimento imediato (SAMU: 192).'],
  ['Limites do cálculo',
    'O questionário FINDRISC foi criado e validado com a população da Finlândia. Os resultados são estimativas e podem não refletir perfeitamente cada pessoa.'],
  ['Inteligência artificial de terceiros',
    'A explicação do resultado é gerada por um serviço externo, a Groq. Ao tocar em "Entender meu resultado", o servidor do app envia sua pontuação e suas respostas em forma de faixas ou opções (sem idade, peso ou cintura exatos) à Groq, que processa conforme seus próprios termos de uso e política de privacidade. A explicação pode conter imprecisões.'],
];

const PRIVACIDADE = [
  ['O que guardamos',
    'Seu nome de usuário (use um apelido) e sua senha, guardada de forma irreversível: nem a equipe consegue vê-la. A cada avaliação, guardamos a data, o peso, a altura, a cintura, a pontuação, o nível de risco e os pontos de cada critério.'],
  ['O que não guardamos',
    'Sua idade exata e o sexo informado não são guardados. A contagem de passos fica só no seu celular.'],
  ['Onde ficam e quem acessa',
    'Os dados ficam em serviços de terceiros usados pelo projeto: Supabase (banco de dados) e Render (servidor do app). A equipe do projeto tem acesso técnico ao banco de dados. Dentro do app, só você vê as suas avaliações.'],
  ['Para que usamos',
    'Apenas para gerar as suas estatísticas de evolução dentro do app.'],
  ['Seus controles',
    'Você pode apagar cada avaliação (em Minha evolução) ou a conta inteira, com todos os dados, a qualquer momento (no menu inicial).'],
  ['No seu aparelho',
    'Guardamos um marcador de que você já viu esta introdução e a sua sessão, para você não precisar entrar toda vez. Ao sair da conta, a sessão é apagada.'],
];

const TOTAL_PASSOS = 5;

/* ---------- Componente ---------- */

function Lista({ itens }) {
  return (
    <View style={s.cartao}>
      {itens.map(([titulo, texto], i) => (
        <View key={titulo} style={[s.criterio, i > 0 && s.criterioDivisor]}>
          <Text style={s.itemTitulo}>{titulo}</Text>
          <Text style={s.itemTexto}>{texto}</Text>
        </View>
      ))}
    </View>
  );
}

export default function Onboarding({ onConcluir, jaAceitou = false }) {
  const [passo, setPasso] = useState(0);
  const [aceitou, setAceitou] = useState(jaAceitou);
  const ultimo = passo === TOTAL_PASSOS - 1;
  const podeConcluir = ultimo && aceitou;

  const avancar = () => (ultimo ? onConcluir() : setPasso(passo + 1));

  return (
    <SafeAreaView style={s.tela}>
      <StatusBar barStyle="dark-content" />

      <View style={s.pontos}>
        {Array.from({ length: TOTAL_PASSOS }).map((_, i) => (
          <View key={i} style={[s.ponto, i === passo && s.pontoAtivo]} />
        ))}
      </View>

      <ScrollView contentContainerStyle={s.conteudo}>
        {passo === 0 && (
          <>
            <Text style={s.etiqueta}>Bem-vindo</Text>
            <Text style={s.titulo}>Entenda seu risco de diabetes tipo 2</Text>
            <Text style={s.paragrafo}>
              Este app ajuda você a estimar seu risco de desenvolver diabetes tipo 2 e a acompanhar
              sua evolução. Veja como usar:
            </Text>
            {COMO_USAR.map(([numero, titulo, texto]) => (
              <View key={numero} style={s.linhaPasso}>
                <View style={s.numeroBola}>
                  <Text style={s.numeroTexto}>{numero}</Text>
                </View>
                <View style={s.linhaTextos}>
                  <Text style={s.itemTitulo}>{titulo}</Text>
                  <Text style={s.itemTexto}>{texto}</Text>
                </View>
              </View>
            ))}
          </>
        )}

        {passo === 1 && (
          <>
            <Text style={s.etiqueta}>Como funciona</Text>
            <Text style={s.titulo}>Como seu risco é calculado</Text>
            <Text style={s.paragrafo}>
              O app usa o FINDRISC (Finnish Diabetes Risk Score), um questionário científico usado
              no mundo todo. Cada resposta vale pontos, e a soma (de 0 a 26) indica seu nível de
              risco: quanto maior a pontuação, maior o risco. Veja por que cada informação é pedida:
            </Text>
            <Lista itens={CRITERIOS} />
            <Text style={s.nota}>
              O sexo informado serve apenas para escolher a medida de cintura de referência.
            </Text>
          </>
        )}

        {passo === 2 && (
          <>
            <Text style={s.etiqueta}>Movimento</Text>
            <Text style={s.titulo}>Contador de passos</Text>
            <Text style={s.paragrafo}>
              Caminhar com regularidade ajuda o corpo a controlar o açúcar no sangue. O app conta
              seus passos usando o sensor de movimento do celular.
            </Text>
            <Lista
              itens={[
                ['Como usar', 'Abra o contador, toque em "Iniciar contagem" e autorize o acesso ao sensor de movimento quando o celular pedir.'],
                ['O que esperar', 'A contagem soma os passos desde o momento em que você toca em "Iniciar" e recomeça do zero ao sair da tela.'],
                ['Onde funciona', 'Apenas em celulares com o sensor disponível. A contagem é uma estimativa e pode diferir de outros aparelhos.'],
              ]}
            />
          </>
        )}

        {passo === 3 && (
          <>
            <Text style={s.etiqueta}>Importante</Text>
            <Text style={s.titulo}>Termos de uso</Text>
            <Text style={s.paragrafo}>Leia com atenção antes de continuar.</Text>
            <Lista itens={TERMOS} />
          </>
        )}

        {passo === 4 && (
          <>
            <Text style={s.etiqueta}>Importante</Text>
            <Text style={s.titulo}>Privacidade e seus dados</Text>
            <Text style={s.paragrafo}>
              Dados de saúde são sensíveis. Veja exatamente o que o app faz com os seus.
            </Text>
            <Lista itens={PRIVACIDADE} />

            {!jaAceitou && (
              <TouchableOpacity
                style={s.aceite}
                onPress={() => setAceitou(!aceitou)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: aceitou }}
              >
                <View style={[s.caixa, aceitou && s.caixaMarcada]}>
                  {aceitou && <Text style={s.caixaCheck}>✓</Text>}
                </View>
                <Text style={s.aceiteTexto}>
                  Li e concordo com os termos de uso e a política de privacidade.
                </Text>
              </TouchableOpacity>
            )}
          </>
        )}
      </ScrollView>

      <View style={s.rodape}>
        {passo > 0 ? (
          <TouchableOpacity onPress={() => setPasso(passo - 1)} style={s.botaoVoltar}>
            <Text style={s.botaoVoltarTexto}>Voltar</Text>
          </TouchableOpacity>
        ) : (
          <View style={s.botaoVoltar} />
        )}
        <TouchableOpacity
          style={[s.botao, ultimo && !podeConcluir && s.botaoDesativado]}
          onPress={avancar}
          disabled={ultimo && !podeConcluir}
        >
          <Text style={s.botaoTexto}>
            {ultimo ? (jaAceitou ? 'Voltar ao menu' : 'Começar') : 'Próximo'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cor.fundo },
  pontos: { flexDirection: 'row', justifyContent: 'center', gap: 6, paddingTop: 16 },
  ponto: { width: 8, height: 8, borderRadius: 4, backgroundColor: cor.borda },
  pontoAtivo: { width: 24, backgroundColor: cor.destaque },
  conteudo: { padding: 24, paddingBottom: 32 },
  etiqueta: {
    fontSize: 13, fontWeight: '700', color: cor.destaque, letterSpacing: 0.8,
    textTransform: 'uppercase', marginBottom: 8,
  },
  titulo: { fontSize: 28, fontWeight: '800', color: cor.texto, lineHeight: 34, marginBottom: 12 },
  paragrafo: { fontSize: 16, lineHeight: 24, color: cor.textoSuave, marginBottom: 20 },
  nota: { fontSize: 13, lineHeight: 19, color: cor.textoSecundario, marginTop: 12 },
  linhaPasso: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 18 },
  numeroBola: {
    width: 32, height: 32, borderRadius: 16, backgroundColor: cor.destaqueClaro,
    alignItems: 'center', justifyContent: 'center', marginRight: 14,
  },
  numeroTexto: { fontSize: 15, fontWeight: '800', color: cor.destaque },
  linhaTextos: { flex: 1 },
  itemTitulo: { fontSize: 16, fontWeight: '700', color: cor.texto, marginBottom: 3 },
  itemTexto: { fontSize: 15, lineHeight: 22, color: cor.textoSuave },
  cartao: {
    backgroundColor: cor.cartao, borderRadius: raio.medio, borderWidth: 1,
    borderColor: cor.borda, ...sombra,
  },
  criterio: { padding: 16 },
  criterioDivisor: { borderTopWidth: 1, borderTopColor: cor.borda },
  aceite: { flexDirection: 'row', alignItems: 'center', marginTop: 20 },
  caixa: {
    width: 26, height: 26, borderRadius: 7, borderWidth: 2, borderColor: cor.destaque,
    alignItems: 'center', justifyContent: 'center', marginRight: 12, backgroundColor: cor.cartao,
  },
  caixaMarcada: { backgroundColor: cor.destaque },
  caixaCheck: { color: cor.destaqueTexto, fontSize: 16, fontWeight: '800' },
  aceiteTexto: { flex: 1, fontSize: 15, lineHeight: 21, color: cor.texto },
  rodape: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 24, paddingVertical: 16, borderTopWidth: 1, borderTopColor: cor.borda,
    backgroundColor: cor.cartao,
  },
  botaoVoltar: { width: 90, paddingVertical: 12 },
  botaoVoltarTexto: { fontSize: 16, fontWeight: '600', color: cor.textoSecundario },
  botao: {
    backgroundColor: cor.destaque, borderRadius: raio.medio, paddingVertical: 14,
    paddingHorizontal: 32, alignItems: 'center',
  },
  botaoDesativado: { opacity: 0.4 },
  botaoTexto: { color: cor.destaqueTexto, fontSize: 16, fontWeight: '700' },
});