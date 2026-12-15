import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

interface DivisorWaveProps {
    /** Cor preenchida da onda (deve ser a mesma cor da seção de Docentes) */
    cor: string;
    /**
     * 'topo': onda de entrada (topo transparente, base preenchida)
     * 'baixo': onda de saída inclinada ao contrário (topo preenchido, base transparente)
     */
    posicao?: 'topo' | 'baixo';
    /** Altura total do SVG em px (padrão: 96) */
    altura?: number;
    /** Quanto a onda invade a seção vizinha em px (padrão: 0 para não quebrar layout) */
    sobreposicao?: number;
    /** Espelha horizontalmente o sentido da curva */
    inverterHorizontal?: boolean;
}

export function DivisorWave({
    cor,
    posicao = 'topo',
    altura = 96,
    sobreposicao = 0,
    inverterHorizontal = false,
    }: DivisorWaveProps) {
    const isTopo = posicao === 'topo';

    // 'topo': curva descendo à esquerda, subindo à direita e parando, preenchendo até y=120
    // 'baixo': curva inversa, preenchendo de y=0 até a linha da onda
    const dPath = isTopo
        ? 'M 0,58 C 85,84 210,118 390,118 C 660,118 890,28 1090,22 C 1210,18 1320,26 1440,46 L 1440,120 L 0,120 Z'
        : 'M 0,0 L 1440,0 L 1440,74 C 1320,94 1210,102 1090,98 C 890,92 660,2 390,2 C 210,2 85,36 0,62 Z';

    // Na saída ('baixo'), espelha horizontalmente para inclinar no sentido oposto
    const espelharX = isTopo ? inverterHorizontal : !inverterHorizontal;

    return (
        <View
        style={[
            styles.container,
            {
            height: altura,
            marginTop: isTopo ? -sobreposicao : -1,
            marginBottom: !isTopo ? -sobreposicao : -1,
            transform: espelharX ? [{ scaleX: -1 }] : undefined,
            },
        ]}
        pointerEvents="none"
        >
        <Svg
            width="100%"
            height="100%"
            viewBox="0 0 1440 120"
            preserveAspectRatio="none"
        >
            <Path d={dPath} fill={cor} />
        </Svg>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        width: '100%',
        backgroundColor: 'transparent',
        overflow: 'hidden',
    },
});