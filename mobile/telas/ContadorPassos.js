import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Pedometer } from 'expo-sensors';
import { cor, raio } from '../visual';

export default function ContadorPassos({ onVoltar }) {
  const [disponivel, setDisponivel] = useState(null); // null=verificando | true | false
  const [status, setStatus] = useState('parado'); // parado | pedindo | contando | negado
  const [passos, setPassos] = useState(0);

  useEffect(() => {
    Pedometer.isAvailableAsync()
      .then(setDisponivel)
      .catch(() => setDisponivel(false));
  }, []);

  useEffect(() => {
    if (status !== 'contando') return;
    const inscricao = Pedometer.watchStepCount((resultado) => {
      setPassos(resultado.steps);
    });
    return () => inscricao.remove();
  }, [status]);

  const iniciar = async () => {
    setStatus('pedindo');
    const { status: permissao } = await Pedometer.requestPermissionsAsync();
    if (permissao !== 'granted') {
      setStatus('negado');
      return;
    }
    setPassos(0);
    setStatus('contando');
  };

  const parar = () => setStatus('parado');

  return (
    <SafeAreaView style={s.tela}>
      <StatusBar barStyle="dark-content" />
      <View style={s.conteudo}>
        <TouchableOpacity onPress={onVoltar}>
          <Text style={s.voltar}>{'‹ Menu'}</Text>
        </TouchableOpacity>

        <Text style={s.titulo}>Contador de passos</Text>

        {disponivel === false && (
          <Text style={s.aviso}>
            Este dispositivo não tem sensor de passos disponível, ou você está testando pelo
            preview Web. Use um celular físico com o Expo Go.
          </Text>
        )}

        {disponivel && (
          <View style={s.centro}>
            <View style={[s.anel, status === 'contando' && s.anelAtivo]}>
              <Text style={s.numero}>{passos}</Text>
              <Text style={s.legenda}>
                {status === 'contando' ? 'contando...' : 'passos nesta sessão'}
              </Text>
            </View>

            {status === 'negado' && (
              <Text style={s.aviso}>
                Permissão de sensor de movimento negada. Ative-a nas configurações do celular para
                usar esta função.
              </Text>
            )}

            {status === 'contando' ? (
              <TouchableOpacity style={[s.botao, s.botaoParar]} onPress={parar}>
                <Text style={s.botaoTexto}>Parar contagem</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={s.botao} onPress={iniciar} disabled={status === 'pedindo'}>
                <Text style={s.botaoTexto}>
                  {status === 'pedindo' ? 'Pedindo permissão...' : 'Iniciar contagem'}
                </Text>
              </TouchableOpacity>
            )}

            <Text style={s.nota}>
              A contagem soma os passos desde que você toca em "Iniciar" e recomeça ao sair desta
              tela.
            </Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cor.fundo },
  conteudo: { flex: 1, padding: 24 },
  voltar: { color: cor.destaque, fontSize: 16, fontWeight: '600' },
  titulo: { fontSize: 28, fontWeight: '800', color: cor.texto, marginTop: 16, marginBottom: 8 },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 40 },
  anel: {
    width: 230, height: 230, borderRadius: 115, borderWidth: 8, borderColor: cor.borda,
    backgroundColor: cor.cartao, alignItems: 'center', justifyContent: 'center', marginBottom: 36,
  },
  anelAtivo: { borderColor: cor.destaque },
  numero: { fontSize: 56, fontWeight: '800', color: cor.destaque },
  legenda: { fontSize: 14, color: cor.textoSecundario, marginTop: 4 },
  botao: {
    alignSelf: 'stretch', backgroundColor: cor.destaque, borderRadius: raio.medio,
    paddingVertical: 16, alignItems: 'center',
  },
  botaoParar: { backgroundColor: cor.erro },
  botaoTexto: { color: cor.destaqueTexto, fontSize: 17, fontWeight: '700' },
  nota: { fontSize: 13, lineHeight: 19, color: cor.textoSecundario, marginTop: 18, textAlign: 'center' },
  aviso: { fontSize: 14, lineHeight: 20, color: cor.erro, marginVertical: 16, textAlign: 'center' },
});