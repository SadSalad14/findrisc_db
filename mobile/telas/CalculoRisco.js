import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { explicarResultado } from '../explicar';
import { salvarAvaliacao, ultimaAvaliacao } from '../api';
import { cor, sombra, raio } from '../visual';

/* ---------- Regras de pontuação do FINDRISC ---------- */

const pontosIdade = (i) => (i < 45 ? 0 : i <= 54 ? 2 : i <= 64 ? 3 : 4);
const pontosIMC = (b) => (b < 25 ? 0 : b <= 30 ? 1 : 3);
const pontosCintura = (c, sexo) =>
  sexo === 'M'
    ? c < 94 ? 0 : c <= 102 ? 3 : 4
    : c < 80 ? 0 : c <= 88 ? 3 : 4;

const FAIXAS = [
  { max: 6, nivel: 'Baixo', chance: '1 em 100 (cerca de 1%)', cor: '#2F855A',
    dica: 'Mantenha hábitos saudáveis e repita a avaliação periodicamente.' },
  { max: 11, nivel: 'Levemente elevado', chance: '1 em 25 (cerca de 4%)', cor: '#B7791F',
    dica: 'Vale ajustar alimentação e atividade física e conversar com um profissional de saúde.' },
  { max: 14, nivel: 'Moderado', chance: '1 em 6 (cerca de 17%)', cor: '#C05621',
    dica: 'Recomenda-se avaliação com profissional de saúde, incluindo exame de glicemia.' },
  { max: 20, nivel: 'Alto', chance: '1 em 3 (cerca de 33%)', cor: '#C53030',
    dica: 'Procure um profissional de saúde para exames e orientação.' },
  { max: 26, nivel: 'Muito alto', chance: '1 em 2 (cerca de 50%)', cor: '#9B2C2C',
    dica: 'Procure um profissional de saúde o quanto antes para exames e orientação.' },
];

const faixaDoScore = (s) => FAIXAS.find((f) => s <= f.max);

// Rótulos e faixas enviados à IA: valores exatos (idade, peso, cintura) não saem do celular
// para a IA. O servidor define o nível de risco e a orientação de urgência.
const RESUMO = {
  atividade: 'Atividade física diária',
  frutas: 'Consumo diário de frutas e vegetais',
  pressao: 'Uso de remédio para pressão alta',
  glicose: 'Glicose alta já detectada',
  familia: 'Histórico familiar de diabetes',
};
const faixaIdade = (i) =>
  i < 45 ? 'menos de 45 anos' : i <= 54 ? '45 a 54 anos' : i <= 64 ? '55 a 64 anos' : 'mais de 64 anos';
const faixaIMC = (b) => (b < 25 ? 'abaixo de 25' : b <= 30 ? 'entre 25 e 30' : 'acima de 30');
const faixaCintura = (pts) =>
  pts === 0 ? 'dentro do limite' : pts === 3 ? 'aumentada' : 'muito aumentada';

const dois = (n) => String(n).padStart(2, '0');
const dataCurta = (iso) => {
  const d = new Date(iso);
  return `${dois(d.getDate())}/${dois(d.getMonth() + 1)}/${d.getFullYear()}`;
};

/* ---------- Perguntas de múltipla escolha ---------- */

const PERGUNTAS = [
  {
    chave: 'atividade',
    texto: 'Você pratica pelo menos 30 minutos de atividade física por dia?',
    opcoes: [
      { valor: 0, rotulo: 'Sim' },
      { valor: 2, rotulo: 'Não' },
    ],
  },
  {
    chave: 'frutas',
    texto: 'Você come frutas, legumes ou verduras todos os dias?',
    opcoes: [
      { valor: 0, rotulo: 'Todos os dias' },
      { valor: 1, rotulo: 'Nem todos os dias' },
    ],
  },
  {
    chave: 'pressao',
    texto: 'Você já tomou regularmente remédio para pressão alta?',
    opcoes: [
      { valor: 0, rotulo: 'Não' },
      { valor: 2, rotulo: 'Sim' },
    ],
  },
  {
    chave: 'glicose',
    texto: 'Alguma vez encontraram glicose alta em você (exame, gravidez, doença)?',
    opcoes: [
      { valor: 0, rotulo: 'Não' },
      { valor: 5, rotulo: 'Sim' },
    ],
  },
  {
    chave: 'familia',
    texto: 'Algum familiar tem diabetes?',
    opcoes: [
      { valor: 0, rotulo: 'Não' },
      { valor: 3, rotulo: 'Sim: avós, tios ou primos de 1º grau' },
      { valor: 5, rotulo: 'Sim: pais, irmãos ou filhos' },
    ],
  },
];

/* ---------- Componentes ---------- */

function Opcoes({ opcoes, valor, onChange, linha = false }) {
  return (
    <View style={linha ? s.opcoesLinha : s.opcoes}>
      {opcoes.map((o) => {
        const ativo = valor === o.valor;
        return (
          <TouchableOpacity
            key={o.rotulo}
            onPress={() => onChange(o.valor)}
            style={[s.opcao, linha && s.opcaoLinha, ativo && s.opcaoAtiva]}
            accessibilityRole="radio"
            accessibilityState={{ selected: ativo }}
          >
            <View style={[s.radio, ativo && s.radioAtivo]}>
              {ativo && <View style={s.radioMiolo} />}
            </View>
            <Text style={[s.opcaoTexto, ativo && s.opcaoTextoAtivo]}>{o.rotulo}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

function Campo({ rotulo, unidade, valor, onChange }) {
  return (
    <View style={s.campo}>
      <Text style={s.rotulo}>{rotulo}</Text>
      <View style={s.inputLinha}>
        <TextInput
          style={s.input}
          keyboardType="decimal-pad"
          value={valor}
          onChangeText={onChange}
          placeholder="0"
          placeholderTextColor={cor.placeholder}
        />
        <Text style={s.unidade}>{unidade}</Text>
      </View>
    </View>
  );
}

function ExplicacaoIA({ score, fatores }) {
  const [estado, setEstado] = useState('inicio'); // inicio | carregando | pronto | erro
  const [texto, setTexto] = useState('');
  const [mensagem, setMensagem] = useState('');

  const carregar = async () => {
    setEstado('carregando');
    try {
      setTexto(await explicarResultado({ score, fatores }));
      setEstado('pronto');
    } catch (e) {
      setMensagem(e.message);
      setEstado('erro');
    }
  };

  if (estado === 'inicio') {
    return (
      <View>
        <TouchableOpacity style={s.botaoSecundario} onPress={carregar}>
          <Text style={s.botaoSecundarioTexto}>Entender meu resultado</Text>
        </TouchableOpacity>
        <Text style={s.iaNota}>
          Ao tocar, sua pontuação e as faixas de cada resposta são enviadas, pelo nosso servidor, a
          um serviço de IA (Groq) para gerar a explicação.
        </Text>
      </View>
    );
  }

  return (
    <View style={s.iaBox}>
      {estado === 'carregando' && <ActivityIndicator color={cor.destaque} />}
      {estado === 'pronto' && (
        <>
          <Text style={s.iaTexto}>{texto}</Text>
          <Text style={s.iaNota}>Explicação gerada por IA. Pode conter imprecisões.</Text>
        </>
      )}
      {estado === 'erro' && (
        <>
          <Text style={s.iaTexto}>Não foi possível gerar a explicação agora. {mensagem}</Text>
          <TouchableOpacity onPress={carregar}>
            <Text style={s.iaLink}>Tentar de novo</Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  );
}

/* ---------- Tela principal ---------- */

const num = (t) => parseFloat(String(t).replace(',', '.'));

export default function CalculoRisco({ onVoltar, onEstatisticas }) {
  const [sexo, setSexo] = useState(null);
  const [idade, setIdade] = useState('');
  const [peso, setPeso] = useState('');
  const [altura, setAltura] = useState('');
  const [cintura, setCintura] = useState('');
  const [respostas, setRespostas] = useState({});
  const [erro, setErro] = useState('');
  const [resultado, setResultado] = useState(null);
  const [avisoPrefill, setAvisoPrefill] = useState('');
  const [salvamento, setSalvamento] = useState(null); // { estado: salvando | salvo | erro, mensagem }
  const idSalvamento = useRef(0);

  const total = 5 + PERGUNTAS.length;
  const preenchidos =
    [sexo, idade, peso, altura, cintura].filter((v) => v !== null && String(v).trim() !== '').length +
    Object.keys(respostas).length;

  // Pré-preenche com a última avaliação (sem sobrescrever o que a pessoa já digitou).
  useEffect(() => {
    let ativo = true;
    ultimaAvaliacao()
      .then((ult) => {
        if (!ativo || !ult) return;
        setPeso((atual) => (atual === '' ? String(ult.peso) : atual));
        setAltura((atual) => (atual === '' ? String(ult.altura) : atual));
        setCintura((atual) => (atual === '' ? String(ult.cintura) : atual));
        const anteriores = {};
        PERGUNTAS.forEach((q) => {
          if (ult.fatores && ult.fatores[q.chave] !== undefined) anteriores[q.chave] = ult.fatores[q.chave];
        });
        setRespostas((atual) => ({ ...anteriores, ...atual }));
        setAvisoPrefill(
          `Preenchemos com a sua última avaliação (${dataCurta(ult.criado_em)}). Confira e atualize o que mudou.`
        );
      })
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, []);

  const salvar = async (payload) => {
    const meuId = ++idSalvamento.current;
    setSalvamento({ estado: 'salvando' });
    try {
      await salvarAvaliacao(payload);
      if (meuId === idSalvamento.current) setSalvamento({ estado: 'salvo' });
    } catch (e) {
      if (meuId === idSalvamento.current) setSalvamento({ estado: 'erro', mensagem: e.message });
    }
  };

  const calcular = () => {
    const i = num(idade), p = num(peso), a = num(altura), c = num(cintura);
    const faltamPerguntas = PERGUNTAS.some((q) => respostas[q.chave] === undefined);

    if (!sexo || [i, p, a, c].some((n) => !(n > 0)) || faltamPerguntas) {
      setErro('Responda todas as perguntas antes de calcular.');
      return;
    }
    if (i < 18) {
      setErro('O FINDRISC foi validado para adultos (18 anos ou mais).');
      return;
    }
    if (i > 120) {
      setErro('Confira a idade informada.');
      return;
    }
    if (p < 20 || p > 400) {
      setErro('Confira o peso: use quilos (ex.: 72).');
      return;
    }
    if (a < 100 || a > 250) {
      setErro('Confira a altura: use centímetros (ex.: 170).');
      return;
    }
    if (c < 30 || c > 250) {
      setErro('Confira a cintura: use centímetros (ex.: 85).');
      return;
    }

    const imc = p / Math.pow(a / 100, 2);
    const pontosCint = pontosCintura(c, sexo);
    const fatores = [
      { chave: 'idade', rotulo: 'Idade', resposta: faixaIdade(i), pontos: pontosIdade(i) },
      { chave: 'imc', rotulo: 'IMC', resposta: faixaIMC(imc), pontos: pontosIMC(imc) },
      { chave: 'cintura', rotulo: 'Circunferência da cintura', resposta: faixaCintura(pontosCint), pontos: pontosCint },
      ...PERGUNTAS.map((q) => {
        const escolhida = q.opcoes.find((o) => o.valor === respostas[q.chave]);
        return { chave: q.chave, rotulo: RESUMO[q.chave], resposta: escolhida.rotulo, pontos: escolhida.valor };
      }),
    ];
    const score = fatores.reduce((soma, f) => soma + f.pontos, 0);
    const payload = {
      peso: p,
      altura: a,
      cintura: c,
      score,
      fatores: fatores.map((f) => ({ chave: f.chave, pontos: f.pontos })),
    };

    setErro('');
    setResultado({ score, imc, faixa: faixaDoScore(score), fatores, payload });
    salvar(payload);
  };

  const refazer = () => {
    idSalvamento.current += 1;
    setSalvamento(null);
    setSexo(null); setIdade(''); setPeso(''); setAltura(''); setCintura('');
    setRespostas({}); setErro(''); setResultado(null); setAvisoPrefill('');
  };

  if (resultado) {
    const { score, imc, faixa, fatores, payload } = resultado;
    return (
      <SafeAreaView style={s.tela}>
        <StatusBar barStyle="dark-content" />
        <ScrollView contentContainerStyle={s.conteudo}>
          <TouchableOpacity onPress={onVoltar}>
            <Text style={s.voltar}>{'‹ Menu'}</Text>
          </TouchableOpacity>
          <Text style={s.titulo}>Seu resultado</Text>

          <View style={s.resultadoBox}>
            <Text style={[s.score, { color: faixa.cor }]}>{score}</Text>
            <Text style={s.scoreLegenda}>de 26 pontos</Text>
            <View style={[s.pilula, { backgroundColor: faixa.cor + '1A' }]}>
              <Text style={[s.pilulaTexto, { color: faixa.cor }]}>Risco {faixa.nivel}</Text>
            </View>
            <Text style={s.chance}>
              Chance estimada de desenvolver diabetes tipo 2 em 10 anos: {faixa.chance}
            </Text>
          </View>

          <Text style={s.paragrafo}>{faixa.dica}</Text>
          <Text style={s.paragrafoPequeno}>Seu IMC calculado: {imc.toFixed(1).replace('.', ',')}</Text>

          {salvamento && (
            <View style={s.salvamento}>
              {salvamento.estado === 'salvando' && (
                <>
                  <ActivityIndicator size="small" color={cor.destaque} />
                  <Text style={s.salvamentoTexto}>Salvando na sua conta...</Text>
                </>
              )}
              {salvamento.estado === 'salvo' && (
                <Text style={[s.salvamentoTexto, { color: '#2F855A' }]}>
                  ✓ Resultado salvo na sua evolução.
                </Text>
              )}
              {salvamento.estado === 'erro' && (
                <View style={s.salvamentoErro}>
                  <Text style={[s.salvamentoTexto, { color: cor.erro }]}>
                    Não foi possível salvar: {salvamento.mensagem}
                  </Text>
                  <TouchableOpacity onPress={() => salvar(payload)}>
                    <Text style={s.iaLink}>Tentar salvar de novo</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}

          <ExplicacaoIA score={score} fatores={fatores} />

          <Text style={s.aviso}>
            Esta é uma triagem, não um diagnóstico. Só exames e avaliação de um profissional de
            saúde confirmam ou descartam diabetes.
          </Text>

          {salvamento && salvamento.estado === 'salvo' && (
            <TouchableOpacity style={s.botaoSecundarioGrande} onPress={onEstatisticas}>
              <Text style={s.botaoSecundarioTexto}>Ver minha evolução</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={s.botao} onPress={refazer}>
            <Text style={s.botaoTexto}>Refazer avaliação</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={s.tela}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={s.conteudo} keyboardShouldPersistTaps="handled">
        <TouchableOpacity onPress={onVoltar}>
          <Text style={s.voltar}>{'‹ Menu'}</Text>
        </TouchableOpacity>
        <Text style={s.titulo}>Risco de diabetes tipo 2</Text>
        <Text style={s.paragrafo}>Questionário FINDRISC · cerca de 2 minutos</Text>

        {avisoPrefill ? <Text style={s.prefill}>{avisoPrefill}</Text> : null}

        <View style={s.progressoLinha}>
          <View style={s.progressoTrilho}>
            <View style={[s.progressoBarra, { width: `${(preenchidos / total) * 100}%` }]} />
          </View>
          <Text style={s.progressoTexto}>{preenchidos}/{total}</Text>
        </View>

        <Text style={s.secao}>Seus dados</Text>
        <View style={s.cartao}>
          <Text style={s.rotulo}>Sexo</Text>
          <Opcoes
            linha
            valor={sexo}
            onChange={setSexo}
            opcoes={[
              { valor: 'F', rotulo: 'Feminino' },
              { valor: 'M', rotulo: 'Masculino' },
            ]}
          />
          <View style={s.duasColunas}>
            <Campo rotulo="Idade" unidade="anos" valor={idade} onChange={setIdade} />
            <Campo rotulo="Peso" unidade="kg" valor={peso} onChange={setPeso} />
          </View>
          <View style={s.duasColunas}>
            <Campo rotulo="Altura" unidade="cm" valor={altura} onChange={setAltura} />
            <Campo rotulo="Cintura" unidade="cm" valor={cintura} onChange={setCintura} />
          </View>
          <Text style={s.dica}>Cintura: medida na altura do umbigo.</Text>
        </View>

        <Text style={s.secao}>Hábitos e histórico</Text>
        <View style={s.cartao}>
          {PERGUNTAS.map((q, i) => (
            <View key={q.chave} style={[s.pergunta, i > 0 && s.perguntaDivisor]}>
              <Text style={s.rotulo}>{q.texto}</Text>
              <Opcoes
                opcoes={q.opcoes}
                valor={respostas[q.chave]}
                onChange={(v) => setRespostas({ ...respostas, [q.chave]: v })}
              />
            </View>
          ))}
        </View>

        {erro ? <Text style={s.erro}>{erro}</Text> : null}

        <TouchableOpacity style={s.botao} onPress={calcular}>
          <Text style={s.botaoTexto}>Calcular risco</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

/* ---------- Estilos ---------- */

const s = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cor.fundo },
  conteudo: { padding: 24, paddingBottom: 48 },
  voltar: { color: cor.destaque, fontSize: 16, fontWeight: '600' },
  titulo: { fontSize: 28, fontWeight: '800', color: cor.texto, marginTop: 16, marginBottom: 6 },
  paragrafo: { fontSize: 16, lineHeight: 23, color: cor.textoSuave, marginBottom: 16 },
  paragrafoPequeno: { fontSize: 14, color: cor.textoSecundario, marginBottom: 12 },
  prefill: {
    backgroundColor: cor.destaqueClaro, color: cor.destaque, padding: 12, borderRadius: raio.pequeno,
    fontSize: 13, lineHeight: 19, marginBottom: 14, overflow: 'hidden',
  },
  progressoLinha: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  progressoTrilho: {
    flex: 1, height: 6, borderRadius: 3, backgroundColor: cor.borda, overflow: 'hidden',
  },
  progressoBarra: { height: 6, borderRadius: 3, backgroundColor: cor.destaque },
  progressoTexto: { marginLeft: 12, fontSize: 13, fontWeight: '700', color: cor.textoSecundario },
  secao: {
    fontSize: 13, fontWeight: '700', color: cor.destaque, letterSpacing: 0.8,
    textTransform: 'uppercase', marginTop: 20, marginBottom: 10,
  },
  cartao: {
    backgroundColor: cor.cartao, borderRadius: raio.medio, borderWidth: 1,
    borderColor: cor.borda, padding: 16, ...sombra,
  },
  rotulo: { fontSize: 15, fontWeight: '600', color: cor.texto, marginBottom: 10 },
  dica: { fontSize: 12, color: cor.textoSecundario, marginTop: 6 },
  duasColunas: { flexDirection: 'row', gap: 12 },
  campo: { flex: 1, marginTop: 16 },
  inputLinha: { flexDirection: 'row', alignItems: 'center' },
  input: {
    flex: 1, backgroundColor: cor.fundo, borderWidth: 1, borderColor: cor.borda,
    borderRadius: raio.pequeno, paddingHorizontal: 12, paddingVertical: 11, fontSize: 17,
    color: cor.texto,
  },
  unidade: { marginLeft: 8, fontSize: 14, color: cor.textoSecundario, width: 34 },
  opcoes: { gap: 8 },
  opcoesLinha: { flexDirection: 'row', gap: 8 },
  opcao: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: cor.cartao,
    borderWidth: 1, borderColor: cor.borda, borderRadius: raio.pequeno,
    paddingHorizontal: 14, paddingVertical: 13,
  },
  opcaoLinha: { flex: 1 },
  opcaoAtiva: { backgroundColor: cor.destaqueClaro, borderColor: cor.destaque },
  opcaoTexto: { flex: 1, fontSize: 15, color: cor.texto },
  opcaoTextoAtivo: { color: cor.destaque, fontWeight: '700' },
  radio: {
    width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: cor.borda,
    alignItems: 'center', justifyContent: 'center', marginRight: 10,
  },
  radioAtivo: { borderColor: cor.destaque },
  radioMiolo: { width: 10, height: 10, borderRadius: 5, backgroundColor: cor.destaque },
  pergunta: { paddingBottom: 4 },
  perguntaDivisor: { borderTopWidth: 1, borderTopColor: cor.borda, paddingTop: 16, marginTop: 12 },
  erro: { marginTop: 18, color: cor.erro, fontSize: 15 },
  botao: {
    marginTop: 24, backgroundColor: cor.destaque, borderRadius: raio.medio,
    paddingVertical: 16, alignItems: 'center',
  },
  botaoTexto: { color: cor.destaqueTexto, fontSize: 17, fontWeight: '700' },
  resultadoBox: {
    backgroundColor: cor.cartao, borderWidth: 1, borderColor: cor.borda, borderRadius: raio.grande,
    padding: 24, alignItems: 'center', marginTop: 12, marginBottom: 18, ...sombra,
  },
  score: { fontSize: 68, fontWeight: '800' },
  scoreLegenda: { fontSize: 14, color: cor.textoSecundario, marginBottom: 14 },
  pilula: { borderRadius: 20, paddingHorizontal: 16, paddingVertical: 7, marginBottom: 14 },
  pilulaTexto: { fontSize: 16, fontWeight: '700' },
  chance: { fontSize: 15, lineHeight: 22, color: cor.textoSuave, textAlign: 'center' },
  salvamento: {
    flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: cor.cartao,
    borderWidth: 1, borderColor: cor.borda, borderRadius: raio.pequeno, padding: 12, marginBottom: 12,
  },
  salvamentoTexto: { fontSize: 14, lineHeight: 20, color: cor.textoSuave, flexShrink: 1 },
  salvamentoErro: { flex: 1 },
  aviso: { fontSize: 13, lineHeight: 19, color: cor.textoSecundario, marginTop: 16 },
  iaBox: {
    backgroundColor: cor.cartao, borderWidth: 1, borderColor: cor.borda,
    borderRadius: raio.medio, padding: 16, marginVertical: 12, ...sombra,
  },
  iaTexto: { fontSize: 16, lineHeight: 24, color: cor.texto },
  iaNota: { fontSize: 13, lineHeight: 18, color: cor.textoSecundario, marginTop: 10 },
  iaLink: { fontSize: 15, fontWeight: '700', color: cor.destaque, marginTop: 12 },
  botaoSecundario: {
    borderWidth: 1.5, borderColor: cor.destaque, borderRadius: raio.medio,
    paddingVertical: 14, alignItems: 'center', marginTop: 4,
  },
  botaoSecundarioGrande: {
    borderWidth: 1.5, borderColor: cor.destaque, borderRadius: raio.medio,
    paddingVertical: 14, alignItems: 'center', marginTop: 24,
  },
  botaoSecundarioTexto: { color: cor.destaque, fontSize: 16, fontWeight: '700' },
});