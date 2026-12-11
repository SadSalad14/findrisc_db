import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Line, Polyline, Circle, Text as SvgText } from 'react-native-svg';
import { cor } from './visual';

export default function GraficoLinha({
  dados,
  rotulos = [],
  altura = 150,
  casas = 1,
  minimo,
  maximo,
  corLinha = cor.destaque,
}) {
  const [largura, setLargura] = useState(0);
  const pad = { esq: 40, dir: 14, topo: 14, base: 24 };

  let desenho = null;
  if (largura > 0 && dados.length > 0) {
    const fixo = minimo !== undefined && maximo !== undefined;
    const menor = minimo !== undefined ? minimo : Math.min(...dados);
    const maior = maximo !== undefined ? maximo : Math.max(...dados);
    const folga = fixo ? 0 : (maior - menor) * 0.2 || 1;
    const lo = menor - folga;
    const hi = maior + folga;
    const areaL = largura - pad.esq - pad.dir;
    const areaA = altura - pad.topo - pad.base;
    const x = (i) => pad.esq + (dados.length === 1 ? areaL / 2 : (i / (dados.length - 1)) * areaL);
    const y = (v) => pad.topo + (1 - (v - lo) / (hi - lo)) * areaA;
    const grade = [0, 0.5, 1].map((t) => lo + (hi - lo) * t);
    const pontos = dados.map((v, i) => `${x(i)},${y(v)}`).join(' ');

    desenho = (
      <Svg width={largura} height={altura}>
        {grade.map((v, i) => (
          <React.Fragment key={i}>
            <Line x1={pad.esq} x2={largura - pad.dir} y1={y(v)} y2={y(v)} stroke={cor.borda} strokeWidth="1" />
            <SvgText x={pad.esq - 6} y={y(v) + 4} fontSize="11" fill={cor.textoSecundario} textAnchor="end">
              {v.toFixed(casas).replace('.', ',')}
            </SvgText>
          </React.Fragment>
        ))}
        {dados.length > 1 && (
          <Polyline points={pontos} fill="none" stroke={corLinha} strokeWidth="2.5" strokeLinejoin="round" />
        )}
        {dados.map((v, i) => (
          <Circle key={i} cx={x(i)} cy={y(v)} r="4" fill={cor.cartao} stroke={corLinha} strokeWidth="2.5" />
        ))}
        {rotulos.length >= 2 && (
          <>
            <SvgText x={pad.esq} y={altura - 6} fontSize="11" fill={cor.textoSecundario} textAnchor="start">
              {rotulos[0]}
            </SvgText>
            <SvgText x={largura - pad.dir} y={altura - 6} fontSize="11" fill={cor.textoSecundario} textAnchor="end">
              {rotulos[rotulos.length - 1]}
            </SvgText>
          </>
        )}
      </Svg>
    );
  }

  return (
    <View style={{ height: altura }} onLayout={(e) => setLargura(e.nativeEvent.layout.width)}>
      {desenho}
    </View>
  );
}