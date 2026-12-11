import React, { useState } from 'react';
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
import { excluirConta, usuarioAtual } from '../api';
import { cor, sombra, raio } from '../visual';

function Cartao({ titulo, texto, onPress }) {
  return (
    <TouchableOpacity style={s.cartao} onPress={onPress} activeOpacity={0.8}>
      <View style={s.cartaoBarra} />
      <View style={s.cartaoCorpo}>
        <Text style={s.cartaoTitulo}>{titulo}</Text>
        <Text style={s.cartaoTexto}>{texto}</Text>
      </View>
      <Text style={s.seta}>›</Text>
    </TouchableOpacity>
  );
}

export default function MenuInicial({ onEscolher, onSair }) {
  const [confirmando, setConfirmando] = useState(false);
  const [apagando, setApagando] = useState(false);
  const [erro, setErro] = useState('');

  const apagarConta = async () => {
    setApagando(true);
    setErro('');
    try {
      await excluirConta();
      onSair();
    } catch (e) {
      setErro(e.message);
      setApagando(false);
    }
  };

  return (
    <SafeAreaView style={s.tela}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={s.conteudo}>
        <Text style={s.etiqueta}>FINDRISC</Text>
        <Text style={s.titulo}>Olá, {usuarioAtual()}</Text>
        <Text style={s.paragrafo}>Escolha o que você quer fazer.</Text>

        <Cartao
          titulo="Teste de risco de diabetes"
          texto="Responda o questionário e veja sua chance estimada de diabetes tipo 2."
          onPress={() => onEscolher('risco')}
        />
        <Cartao
          titulo="Minha evolução"
          texto="Veja como seu peso, IMC, cintura e pontuação mudaram ao longo do tempo."
          onPress={() => onEscolher('estatisticas')}
        />
        <Cartao
          titulo="Contador de passos"
          texto="Conte seus passos em tempo real com o sensor do celular."
          onPress={() => onEscolher('passos')}
        />

        <View style={s.conta}>
          <View style={s.contaLinha}>
            <TouchableOpacity onPress={onSair}>
              <Text style={s.link}>Sair da conta</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setConfirmando(true)}>
              <Text style={s.linkPerigo}>Excluir minha conta</Text>
            </TouchableOpacity>
          </View>

          {confirmando && (
            <View style={s.confirma}>
              <Text style={s.confirmaTexto}>
                Isso apaga sua conta e todas as suas avaliações. Não dá para desfazer.
              </Text>
              {erro ? <Text style={s.erro}>{erro}</Text> : null}
              <View style={s.confirmaBotoes}>
                <TouchableOpacity onPress={() => setConfirmando(false)} disabled={apagando}>
                  <Text style={s.link}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity style={s.botaoApagar} onPress={apagarConta} disabled={apagando}>
                  {apagando ? (
                    <ActivityIndicator color={cor.destaqueTexto} />
                  ) : (
                    <Text style={s.botaoApagarTexto}>Apagar tudo</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>

        <TouchableOpacity style={s.rodape} onPress={() => onEscolher('sobre')}>
          <Text style={s.rodapeTexto}>Como funciona · Termos e privacidade</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cor.fundo },
  conteudo: { padding: 24, paddingBottom: 32 },
  etiqueta: {
    fontSize: 13, fontWeight: '700', color: cor.destaque, letterSpacing: 1.2, marginBottom: 8,
  },
  titulo: { fontSize: 30, fontWeight: '800', color: cor.texto, marginBottom: 6 },
  paragrafo: { fontSize: 16, color: cor.textoSecundario, marginBottom: 28 },
  cartao: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: cor.cartao,
    borderRadius: raio.medio, borderWidth: 1, borderColor: cor.borda,
    marginBottom: 14, overflow: 'hidden', ...sombra,
  },
  cartaoBarra: { width: 5, alignSelf: 'stretch', backgroundColor: cor.destaque },
  cartaoCorpo: { flex: 1, paddingVertical: 18, paddingHorizontal: 18 },
  cartaoTitulo: { fontSize: 18, fontWeight: '700', color: cor.texto, marginBottom: 4 },
  cartaoTexto: { fontSize: 14, lineHeight: 20, color: cor.textoSecundario },
  seta: { fontSize: 28, color: cor.destaque, paddingRight: 16 },
  conta: { marginTop: 18 },
  contaLinha: { flexDirection: 'row', justifyContent: 'space-between' },
  link: { fontSize: 14, fontWeight: '600', color: cor.destaque },
  linkPerigo: { fontSize: 14, fontWeight: '600', color: cor.erro },
  confirma: {
    marginTop: 14, backgroundColor: cor.cartao, borderWidth: 1, borderColor: cor.erro,
    borderRadius: raio.medio, padding: 16,
  },
  confirmaTexto: { fontSize: 14, lineHeight: 20, color: cor.texto },
  erro: { marginTop: 10, fontSize: 13, color: cor.erro },
  confirmaBotoes: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14,
  },
  botaoApagar: {
    backgroundColor: cor.erro, borderRadius: raio.pequeno, paddingVertical: 10,
    paddingHorizontal: 20, minWidth: 120, alignItems: 'center',
  },
  botaoApagarTexto: { color: cor.destaqueTexto, fontSize: 15, fontWeight: '700' },
  rodape: { paddingVertical: 28, alignItems: 'center' },
  rodapeTexto: { fontSize: 14, fontWeight: '600', color: cor.destaque },
});