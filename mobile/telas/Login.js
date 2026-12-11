import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { acordarServidor, entrar, registrar } from '../api';
import { cor, sombra, raio } from '../visual';

export default function Login({ onEntrou, aviso }) {
  const [modo, setModo] = useState('entrar'); // entrar | criar
  const [usuario, setUsuario] = useState('');
  const [senha, setSenha] = useState('');
  const [confirma, setConfirma] = useState('');
  const [mostrar, setMostrar] = useState(false);
  const [consentiu, setConsentiu] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [demorando, setDemorando] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    acordarServidor(); // já começa a acordar o servidor enquanto a pessoa digita
  }, []);

  const trocarModo = (novo) => {
    setModo(novo);
    setErro('');
  };

  const enviar = async () => {
    setErro('');
    const u = usuario.trim().toLowerCase();
    if (!/^[a-z0-9_.]{3,30}$/.test(u)) {
      setErro('Usuário: de 3 a 30 caracteres, apenas letras, números, ponto ou sublinhado.');
      return;
    }
    if (senha.length < 8) {
      setErro('A senha deve ter pelo menos 8 caracteres.');
      return;
    }
    if (modo === 'criar') {
      if (senha !== confirma) {
        setErro('As senhas não conferem.');
        return;
      }
      if (!consentiu) {
        setErro('Para criar a conta, marque a autorização de uso dos dados.');
        return;
      }
    }

    setCarregando(true);
    const relogio = setTimeout(() => setDemorando(true), 4000);
    let sucesso = false;
    try {
      if (modo === 'criar') await registrar(u, senha);
      else await entrar(u, senha);
      sucesso = true;
    } catch (e) {
      setErro(e.message);
    } finally {
      clearTimeout(relogio);
      if (!sucesso) {
        setDemorando(false);
        setCarregando(false);
      }
    }
    if (sucesso) onEntrou();
  };

  return (
    <SafeAreaView style={s.tela}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={s.conteudo} keyboardShouldPersistTaps="handled">
        <Text style={s.etiqueta}>FINDRISC</Text>
        <Text style={s.titulo}>{modo === 'entrar' ? 'Entrar na sua conta' : 'Criar sua conta'}</Text>
        <Text style={s.paragrafo}>
          {modo === 'entrar'
            ? 'Entre para ver sua evolução e salvar suas avaliações.'
            : 'Só usuário e senha, sem e-mail. Use um apelido, não o seu nome completo.'}
        </Text>

        {aviso ? <Text style={s.aviso}>{aviso}</Text> : null}

        <View style={s.abas}>
          {[['entrar', 'Entrar'], ['criar', 'Criar conta']].map(([chave, rotulo]) => (
            <TouchableOpacity
              key={chave}
              style={[s.aba, modo === chave && s.abaAtiva]}
              onPress={() => trocarModo(chave)}
            >
              <Text style={[s.abaTexto, modo === chave && s.abaTextoAtivo]}>{rotulo}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={s.cartao}>
          <Text style={s.rotulo}>Usuário</Text>
          <TextInput
            style={s.input}
            value={usuario}
            onChangeText={setUsuario}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="ex.: maria_2026"
            placeholderTextColor={cor.placeholder}
          />

          <Text style={[s.rotulo, s.espaco]}>Senha</Text>
          <TextInput
            style={s.input}
            value={senha}
            onChangeText={setSenha}
            secureTextEntry={!mostrar}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="mínimo de 8 caracteres"
            placeholderTextColor={cor.placeholder}
          />

          {modo === 'criar' && (
            <>
              <Text style={[s.rotulo, s.espaco]}>Confirmar senha</Text>
              <TextInput
                style={s.input}
                value={confirma}
                onChangeText={setConfirma}
                secureTextEntry={!mostrar}
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="repita a senha"
                placeholderTextColor={cor.placeholder}
              />
            </>
          )}

          <TouchableOpacity onPress={() => setMostrar(!mostrar)} style={s.mostrar}>
            <Text style={s.mostrarTexto}>{mostrar ? 'Ocultar senha' : 'Mostrar senha'}</Text>
          </TouchableOpacity>
        </View>

        {modo === 'criar' && (
          <TouchableOpacity
            style={s.aceite}
            onPress={() => setConsentiu(!consentiu)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: consentiu }}
          >
            <View style={[s.caixa, consentiu && s.caixaMarcada]}>
              {consentiu && <Text style={s.caixaCheck}>✓</Text>}
            </View>
            <Text style={s.aceiteTexto}>
              Autorizo o app a guardar, em servidor, meu usuário, meu peso, altura e cintura e os
              resultados das minhas avaliações, para gerar minhas estatísticas. Posso apagar
              avaliações ou a conta inteira quando quiser.
            </Text>
          </TouchableOpacity>
        )}

        {erro ? <Text style={s.erro}>{erro}</Text> : null}

        <TouchableOpacity style={[s.botao, carregando && s.botaoDesativado]} onPress={enviar} disabled={carregando}>
          {carregando ? (
            <ActivityIndicator color={cor.destaqueTexto} />
          ) : (
            <Text style={s.botaoTexto}>{modo === 'entrar' ? 'Entrar' : 'Criar conta'}</Text>
          )}
        </TouchableOpacity>

        {demorando && (
          <Text style={s.nota}>
            Conectando ao servidor... na primeira vez do dia isso pode levar até 1 minuto. Aguarde.
          </Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cor.fundo },
  conteudo: { padding: 24, paddingBottom: 48 },
  etiqueta: {
    fontSize: 13, fontWeight: '700', color: cor.destaque, letterSpacing: 1.2, marginBottom: 8,
  },
  titulo: { fontSize: 28, fontWeight: '800', color: cor.texto, marginBottom: 8 },
  paragrafo: { fontSize: 15, lineHeight: 22, color: cor.textoSuave, marginBottom: 20 },
  aviso: {
    backgroundColor: cor.destaqueClaro, color: cor.destaque, padding: 12, borderRadius: raio.pequeno,
    fontSize: 14, marginBottom: 16, overflow: 'hidden',
  },
  abas: {
    flexDirection: 'row', backgroundColor: cor.borda, borderRadius: raio.medio, padding: 4, marginBottom: 16,
  },
  aba: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: raio.pequeno },
  abaAtiva: { backgroundColor: cor.cartao, ...sombra },
  abaTexto: { fontSize: 15, fontWeight: '600', color: cor.textoSecundario },
  abaTextoAtivo: { color: cor.destaque, fontWeight: '700' },
  cartao: {
    backgroundColor: cor.cartao, borderRadius: raio.medio, borderWidth: 1, borderColor: cor.borda,
    padding: 16, ...sombra,
  },
  rotulo: { fontSize: 14, fontWeight: '600', color: cor.texto, marginBottom: 8 },
  espaco: { marginTop: 16 },
  input: {
    backgroundColor: cor.fundo, borderWidth: 1, borderColor: cor.borda, borderRadius: raio.pequeno,
    paddingHorizontal: 12, paddingVertical: 12, fontSize: 16, color: cor.texto,
  },
  mostrar: { alignSelf: 'flex-end', marginTop: 12 },
  mostrarTexto: { fontSize: 13, fontWeight: '600', color: cor.destaque },
  aceite: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 20 },
  caixa: {
    width: 26, height: 26, borderRadius: 7, borderWidth: 2, borderColor: cor.destaque,
    alignItems: 'center', justifyContent: 'center', marginRight: 12, marginTop: 2,
    backgroundColor: cor.cartao,
  },
  caixaMarcada: { backgroundColor: cor.destaque },
  caixaCheck: { color: cor.destaqueTexto, fontSize: 16, fontWeight: '800' },
  aceiteTexto: { flex: 1, fontSize: 14, lineHeight: 21, color: cor.texto },
  erro: { marginTop: 16, color: cor.erro, fontSize: 14, lineHeight: 20 },
  botao: {
    marginTop: 20, backgroundColor: cor.destaque, borderRadius: raio.medio, paddingVertical: 16,
    alignItems: 'center',
  },
  botaoDesativado: { opacity: 0.7 },
  botaoTexto: { color: cor.destaqueTexto, fontSize: 17, fontWeight: '700' },
  nota: { marginTop: 14, fontSize: 13, lineHeight: 19, color: cor.textoSecundario, textAlign: 'center' },
});