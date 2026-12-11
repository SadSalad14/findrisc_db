import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Onboarding from './telas/Onboarding';
import Login from './telas/Login';
import MenuInicial from './telas/MenuInicial';
import CalculoRisco from './telas/CalculoRisco';
import Estatisticas from './telas/Estatisticas';
import ContadorPassos from './telas/ContadorPassos';
import { acordarServidor, definirAoExpirar, restaurarSessao, sair, usuarioAtual } from './api';
import { cor } from './visual';

// Guardado no aparelho: um marcador de que a introdução foi vista e aceita.
const CHAVE_ONBOARDING = 'onboarding_aceito';

export default function App() {
  const [tela, setTela] = useState(null); // null = carregando
  const [avisoLogin, setAvisoLogin] = useState('');

  useEffect(() => {
    acordarServidor();
    definirAoExpirar(() => {
      setAvisoLogin('Sua sessão expirou. Entre novamente.');
      setTela('login');
    });
    (async () => {
      let visto = false;
      try {
        visto = (await AsyncStorage.getItem(CHAVE_ONBOARDING)) === 'sim';
      } catch (e) {
        visto = false;
      }
      const sessao = await restaurarSessao();
      setTela(!visto ? 'onboarding' : sessao ? 'menu' : 'login');
    })();
  }, []);

  const concluirOnboarding = async () => {
    try {
      await AsyncStorage.setItem(CHAVE_ONBOARDING, 'sim');
    } catch (e) {
      // se não conseguir guardar, a introdução aparece de novo na próxima abertura
    }
    setTela(usuarioAtual() ? 'menu' : 'login');
  };

  const irParaMenu = () => setTela('menu');
  const sairDaConta = async () => {
    await sair();
    setAvisoLogin('');
    setTela('login');
  };

  return (
    <SafeAreaProvider>
      {tela === null && <View style={{ flex: 1, backgroundColor: cor.fundo }} />}
      {tela === 'onboarding' && <Onboarding onConcluir={concluirOnboarding} />}
      {tela === 'sobre' && <Onboarding jaAceitou onConcluir={irParaMenu} />}
      {tela === 'login' && <Login aviso={avisoLogin} onEntrou={() => { setAvisoLogin(''); irParaMenu(); }} />}
      {tela === 'menu' && <MenuInicial onEscolher={setTela} onSair={sairDaConta} />}
      {tela === 'risco' && <CalculoRisco onVoltar={irParaMenu} onEstatisticas={() => setTela('estatisticas')} />}
      {tela === 'estatisticas' && <Estatisticas onVoltar={irParaMenu} onEscolher={setTela} />}
      {tela === 'passos' && <ContadorPassos onVoltar={irParaMenu} />}
    </SafeAreaProvider>
  );
}