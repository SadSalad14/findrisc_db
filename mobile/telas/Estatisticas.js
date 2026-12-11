import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { estatisticas, excluirAvaliacao } from '../api';
import GraficoLinha from '../GraficoLinha';
import { cor, sombra, raio } from '../visual';

const COR_NIVEL = {
  'Baixo': '#2F855A',
  'Levemente elevado': '#B7791F',
  'Moderado': '#C05621',
  'Alto': '#C53030',
  'Muito alto': '#9B2C2C',
};
const CHANCE = {
  'Baixo': 'cerca de 1%',
  'Levemente elevado': 'cerca de 4%',
  'Moderado': 'cerca de 17%',
  'Alto': 'cerca de 33%',
  'Muito alto': 'cerca de 50%',
};
const METRICAS = [
  { chave: 'peso', rotulo: 'Peso', unidade: ' kg' },
  { chave: 'imc', rotulo: 'IMC', unidade: '' },
  { chave: 'cintura', rotulo: 'Cintura', unidade: ' cm' },
];

const dois = (n) => String(n).padStart(2, '0');
const formatarData = (iso) => {
  const d = new Date(iso);
  return `${dois(d.getDate())}/${dois(d.getMonth() + 1)}/${d.getFullYear()}`;
};
const numero = (v, casas = 1) => Number(v).toFixed(casas).replace('.', ',');
const variacaoTexto = (v, unidade = '') => {
  if (v === null || v === undefined) return '—';
  if (v === 0) return 'sem mudança';
  return `${v > 0 ? '+' : '-'}${numero(Math.abs(v))}${unidade}`;
};
const pontos = (n) => `${n} ${n === 1 ? 'ponto' : 'pontos'}`;

export default function Estatisticas({ onVoltar, onEscolher }) {
  const [estado, setEstado] = useState('carregando'); // carregando | pronto | erro
  const [dados, setDados] = useState(null);
  const [mensagem, setMensagem] = useState('');
  const [demorando, setDemorando] = useState(false);
  const [metrica, setMetrica] = useState('peso');
  const [confirmando, setConfirmando] = useState(null);
  const [erroExclusao, setErroExclusao] = useState('');

  const carregar = useCallback(async (silencioso = false) => {
    if (!silencioso) setEstado('carregando');
    try {
      setDados(await estatisticas());
      setEstado('pronto');
    } catch (e) {
      setMensagem(e.message);
      setEstado('erro');
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  useEffect(() => {
    if (estado !== 'carregando') {
      setDemorando(false);
      return undefined;
    }
    const relogio = setTimeout(() => setDemorando(true), 4000);
    return () => clearTimeout(relogio);
  }, [estado]);

  const apagar = async (id) => {
    setErroExclusao('');
    try {
      await excluirAvaliacao(id);
      setConfirmando(null);
      carregar(true);
    } catch (e) {
      setErroExclusao(e.message);
    }
  };

  const renderConteudo = () => {
    const { serie, ultima, variacao_anterior: vAnt, variacao_total: vTot, fatores } = dados;
    const corNivel = COR_NIVEL[ultima.nivel] || cor.destaque;
    const m = METRICAS.find((x) => x.chave === metrica);
    const rotulosGrafico = [formatarData(serie[0].criado_em), formatarData(serie[serie.length - 1].criado_em)];
    const totalPontos = dados.pontos_modificaveis + dados.pontos_nao_modificaveis;

    let deltaScore = null;
    if (vAnt) {
      const d = vAnt.score;
      if (d < 0) deltaScore = { texto: `${pontos(-d)} a menos que na avaliação anterior`, cor: '#2F855A' };
      else if (d > 0) deltaScore = { texto: `${pontos(d)} a mais que na avaliação anterior`, cor: '#C05621' };
      else deltaScore = { texto: 'Mesma pontuação da avaliação anterior', cor: cor.textoSecundario };
    }

    return (
      <>
        {/* ---- Pontuação FINDRISC ---- */}
        <Text style={s.secao}>Risco de diabetes</Text>
        <View style={s.cartao}>
          <View style={s.linhaScore}>
            <Text style={[s.scoreGrande, { color: corNivel }]}>{ultima.score}</Text>
            <View style={s.scoreLado}>
              <Text style={s.legenda}>de 26 pontos · {formatarData(ultima.criado_em)}</Text>
              <View style={[s.pilula, { backgroundColor: corNivel + '1A' }]}>
                <Text style={[s.pilulaTexto, { color: corNivel }]}>Risco {ultima.nivel}</Text>
              </View>
            </View>
          </View>
          <Text style={s.chance}>Chance estimada em 10 anos: {CHANCE[ultima.nivel]}</Text>
          {deltaScore && <Text style={[s.delta, { color: deltaScore.cor }]}>{deltaScore.texto}</Text>}
          {serie.length >= 2 ? (
            <View style={s.grafico}>
              <GraficoLinha
                dados={serie.map((a) => a.score)}
                rotulos={rotulosGrafico}
                casas={0}
                minimo={0}
                maximo={26}
                corLinha={corNivel}
              />
            </View>
          ) : (
            <Text style={s.nota}>Faça outra avaliação para ver a evolução da sua pontuação.</Text>
          )}
        </View>

        {/* ---- Corpo ---- */}
        <Text style={s.secao}>Seu corpo</Text>
        <View style={s.cartao}>
          <View style={s.tabelaCab}>
            <Text style={[s.tabelaCol, s.colRotulo]} />
            <Text style={[s.tabelaCol, s.tabelaTitulo]}>Atual</Text>
            <Text style={[s.tabelaCol, s.tabelaTitulo]}>Vs. anterior</Text>
            <Text style={[s.tabelaCol, s.tabelaTitulo]}>Desde o início</Text>
          </View>
          {METRICAS.map((x) => (
            <View key={x.chave} style={s.tabelaLinha}>
              <Text style={[s.tabelaCol, s.colRotulo, s.tabelaRotulo]}>{x.rotulo}</Text>
              <Text style={[s.tabelaCol, s.tabelaValor]}>{numero(ultima[x.chave])}{x.unidade}</Text>
              <Text style={[s.tabelaCol, s.tabelaDelta]}>{variacaoTexto(vAnt ? vAnt[x.chave] : null, x.unidade)}</Text>
              <Text style={[s.tabelaCol, s.tabelaDelta]}>{variacaoTexto(vTot ? vTot[x.chave] : null, x.unidade)}</Text>
            </View>
          ))}

          <View style={s.chips}>
            {METRICAS.map((x) => (
              <TouchableOpacity
                key={x.chave}
                style={[s.chip, metrica === x.chave && s.chipAtivo]}
                onPress={() => setMetrica(x.chave)}
              >
                <Text style={[s.chipTexto, metrica === x.chave && s.chipTextoAtivo]}>{x.rotulo}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {serie.length >= 2 ? (
            <View style={s.grafico}>
              <GraficoLinha dados={serie.map((a) => a[metrica])} rotulos={rotulosGrafico} casas={1} />
            </View>
          ) : (
            <Text style={s.nota}>O gráfico aparece a partir da segunda avaliação.</Text>
          )}
          <Text style={s.nota}>
            O peso varia de um dia para o outro por vários motivos. Compare tendências, não um único dia.
          </Text>
        </View>

        {/* ---- O que mais pesa ---- */}
        <Text style={s.secao}>O que mais pesa no seu risco</Text>
        <View style={s.cartao}>
          {fatores.map((f, i) => {
            const mudou = f.pontos_anterior !== null && f.pontos_anterior !== f.pontos;
            const diff = mudou ? f.pontos - f.pontos_anterior : 0;
            return (
              <View key={f.chave} style={[s.fator, i > 0 && s.fatorDivisor]}>
                <View style={s.fatorTopo}>
                  <Text style={[s.fatorNome, f.pontos === 0 && s.apagado]}>{f.rotulo}</Text>
                  <Text style={s.fatorPontos}>
                    {f.pontos}/{f.maximo}
                    {mudou && (
                      <Text style={{ color: diff < 0 ? '#2F855A' : '#C05621', fontWeight: '700' }}>
                        {'  '}{diff < 0 ? '↓' : '↑'}{Math.abs(diff)}
                      </Text>
                    )}
                  </Text>
                </View>
                <View style={s.trilho}>
                  <View style={[s.preenchimento, { width: `${(f.pontos / f.maximo) * 100}%` }]} />
                </View>
              </View>
            );
          })}
          {vAnt && <Text style={s.nota}>As setas comparam com a avaliação anterior.</Text>}
        </View>

        {/* ---- O que você pode mudar ---- */}
        <Text style={s.secao}>O que você pode mudar</Text>
        <View style={s.cartao}>
          {totalPontos === 0 ? (
            <Text style={s.corpoTexto}>Na sua última avaliação, nenhum critério somou pontos.</Text>
          ) : (
            <>
              <View style={s.barraDupla}>
                <View style={[s.barraMod, { flex: dados.pontos_modificaveis }]} />
                <View style={[s.barraNao, { flex: dados.pontos_nao_modificaveis }]} />
              </View>
              <View style={s.legendas}>
                <Text style={s.legendaItem}>
                  <Text style={{ color: cor.destaque }}>■ </Text>Hábitos e corpo: {dados.pontos_modificaveis}
                </Text>
                <Text style={s.legendaItem}>
                  <Text style={{ color: cor.borda }}>■ </Text>Histórico: {dados.pontos_nao_modificaveis}
                </Text>
              </View>
              <Text style={s.corpoTexto}>
                Dos {pontos(totalPontos)} da sua última avaliação, {dados.pontos_modificaveis}{' '}
                {dados.pontos_modificaveis === 1 ? 'vem' : 'vêm'} de fatores ligados a hábitos e corpo
                (IMC, cintura, atividade física, frutas e vegetais), que tendem a ser os mais
                influenciáveis no dia a dia. O restante vem do histórico (idade, família, glicose alta
                no passado, remédio para pressão).
              </Text>
            </>
          )}
        </View>

        {/* ---- Histórico ---- */}
        <Text style={s.secao}>Histórico</Text>
        <View style={s.cartao}>
          {[...serie].reverse().slice(0, 10).map((a, i) => (
            <View key={a.id} style={[s.histLinha, i > 0 && s.fatorDivisor]}>
              <View style={s.histTextos}>
                <Text style={s.histTitulo}>
                  {formatarData(a.criado_em)} · {a.score} pts · {a.nivel}
                </Text>
                <Text style={s.histSub}>
                  {numero(a.peso)} kg · IMC {numero(a.imc)} · cintura {numero(a.cintura)} cm
                </Text>
              </View>
              {confirmando === a.id ? (
                <View style={s.histConfirma}>
                  <TouchableOpacity onPress={() => apagar(a.id)}>
                    <Text style={s.linkPerigo}>Apagar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setConfirmando(null)}>
                    <Text style={s.link}>Cancelar</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity onPress={() => { setErroExclusao(''); setConfirmando(a.id); }}>
                  <Text style={s.linkPerigo}>Apagar</Text>
                </TouchableOpacity>
              )}
            </View>
          ))}
          {dados.total > 10 && <Text style={s.nota}>Mostrando as 10 avaliações mais recentes.</Text>}
          {erroExclusao ? <Text style={s.erro}>{erroExclusao}</Text> : null}
        </View>

        <Text style={s.aviso}>
          Estas estatísticas usam apenas as suas avaliações. Não são diagnóstico: só exames e um
          profissional de saúde confirmam ou descartam diabetes.
        </Text>
      </>
    );
  };

  return (
    <SafeAreaView style={s.tela}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={s.conteudo}>
        <TouchableOpacity onPress={onVoltar}>
          <Text style={s.voltar}>{'‹ Menu'}</Text>
        </TouchableOpacity>
        <Text style={s.titulo}>Minha evolução</Text>

        {estado === 'carregando' && (
          <View style={s.centro}>
            <ActivityIndicator color={cor.destaque} />
            {demorando && (
              <Text style={s.nota}>
                Conectando ao servidor... na primeira vez do dia isso pode levar até 1 minuto.
              </Text>
            )}
          </View>
        )}

        {estado === 'erro' && (
          <View style={s.cartao}>
            <Text style={s.corpoTexto}>Não foi possível carregar suas estatísticas: {mensagem}</Text>
            <TouchableOpacity onPress={() => carregar()}>
              <Text style={s.linkGrande}>Tentar de novo</Text>
            </TouchableOpacity>
          </View>
        )}

        {estado === 'pronto' && dados.total === 0 && (
          <View style={s.cartao}>
            <Text style={s.cartaoTitulo}>Nenhuma avaliação ainda</Text>
            <Text style={s.corpoTexto}>
              Faça o teste de risco para começar a acompanhar sua evolução.
            </Text>
            <TouchableOpacity style={s.botao} onPress={() => onEscolher('risco')}>
              <Text style={s.botaoTexto}>Fazer o teste agora</Text>
            </TouchableOpacity>
          </View>
        )}

        {estado === 'pronto' && dados.total > 0 && renderConteudo()}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cor.fundo },
  conteudo: { padding: 24, paddingBottom: 48 },
  voltar: { color: cor.destaque, fontSize: 16, fontWeight: '600' },
  titulo: { fontSize: 28, fontWeight: '800', color: cor.texto, marginTop: 16, marginBottom: 4 },
  centro: { alignItems: 'center', paddingVertical: 40 },
  secao: {
    fontSize: 13, fontWeight: '700', color: cor.destaque, letterSpacing: 0.8,
    textTransform: 'uppercase', marginTop: 24, marginBottom: 10,
  },
  cartao: {
    backgroundColor: cor.cartao, borderRadius: raio.medio, borderWidth: 1,
    borderColor: cor.borda, padding: 16, ...sombra,
  },
  cartaoTitulo: { fontSize: 18, fontWeight: '700', color: cor.texto, marginBottom: 6 },
  corpoTexto: { fontSize: 15, lineHeight: 22, color: cor.textoSuave },
  nota: { fontSize: 13, lineHeight: 19, color: cor.textoSecundario, marginTop: 10 },
  aviso: { fontSize: 13, lineHeight: 19, color: cor.textoSecundario, marginTop: 24 },
  erro: { fontSize: 13, color: cor.erro, marginTop: 10 },
  grafico: { marginTop: 14 },
  linhaScore: { flexDirection: 'row', alignItems: 'center' },
  scoreGrande: { fontSize: 56, fontWeight: '800', marginRight: 16 },
  scoreLado: { flex: 1 },
  legenda: { fontSize: 13, color: cor.textoSecundario, marginBottom: 8 },
  pilula: { alignSelf: 'flex-start', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5 },
  pilulaTexto: { fontSize: 14, fontWeight: '700' },
  chance: { fontSize: 14, color: cor.textoSuave, marginTop: 12 },
  delta: { fontSize: 14, fontWeight: '700', marginTop: 6 },
  tabelaCab: { flexDirection: 'row', marginBottom: 6 },
  tabelaLinha: {
    flexDirection: 'row', paddingVertical: 10, borderTopWidth: 1, borderTopColor: cor.borda,
  },
  tabelaCol: { flex: 1, fontSize: 13 },
  colRotulo: { flex: 0.9 },
  tabelaTitulo: { fontWeight: '700', color: cor.textoSecundario, fontSize: 12 },
  tabelaRotulo: { fontWeight: '700', color: cor.texto },
  tabelaValor: { color: cor.texto, fontWeight: '600' },
  tabelaDelta: { color: cor.textoSecundario },
  chips: { flexDirection: 'row', gap: 8, marginTop: 14 },
  chip: {
    paddingVertical: 7, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: cor.borda,
    backgroundColor: cor.cartao,
  },
  chipAtivo: { backgroundColor: cor.destaqueClaro, borderColor: cor.destaque },
  chipTexto: { fontSize: 14, color: cor.textoSecundario, fontWeight: '600' },
  chipTextoAtivo: { color: cor.destaque, fontWeight: '700' },
  fator: { paddingVertical: 10 },
  fatorDivisor: { borderTopWidth: 1, borderTopColor: cor.borda },
  fatorTopo: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  fatorNome: { fontSize: 14, fontWeight: '600', color: cor.texto, flex: 1 },
  apagado: { color: cor.placeholder },
  fatorPontos: { fontSize: 14, fontWeight: '700', color: cor.textoSuave },
  trilho: { height: 6, borderRadius: 3, backgroundColor: cor.borda, overflow: 'hidden' },
  preenchimento: { height: 6, borderRadius: 3, backgroundColor: cor.destaque },
  barraDupla: { flexDirection: 'row', height: 14, borderRadius: 7, overflow: 'hidden', backgroundColor: cor.borda },
  barraMod: { backgroundColor: cor.destaque },
  barraNao: { backgroundColor: cor.borda },
  legendas: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 10 },
  legendaItem: { fontSize: 13, color: cor.textoSuave, fontWeight: '600' },
  histLinha: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  histTextos: { flex: 1, paddingRight: 10 },
  histTitulo: { fontSize: 14, fontWeight: '700', color: cor.texto },
  histSub: { fontSize: 13, color: cor.textoSecundario, marginTop: 2 },
  histConfirma: { alignItems: 'flex-end', gap: 6 },
  link: { fontSize: 13, fontWeight: '600', color: cor.destaque },
  linkPerigo: { fontSize: 13, fontWeight: '600', color: cor.erro },
  linkGrande: { fontSize: 15, fontWeight: '700', color: cor.destaque, marginTop: 14 },
  botao: {
    marginTop: 16, backgroundColor: cor.destaque, borderRadius: raio.medio,
    paddingVertical: 14, alignItems: 'center',
  },
  botaoTexto: { color: cor.destaqueTexto, fontSize: 16, fontWeight: '700' },
});