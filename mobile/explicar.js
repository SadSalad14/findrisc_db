// A chamada à IA agora passa pelo nosso servidor (Render), que guarda a chave da Groq.
// Nenhuma chave fica neste arquivo nem no app.
import { explicar } from './api';

export async function explicarResultado({ score, fatores }) {
  return explicar({ score, fatores });
}