import React from "react";
import { StyleSheet, View } from "react-native";
import { theme } from "../constants";

type EstiloDivisor = "xadrez" | "blocos_alternados" | "escada" | "caderno";

interface DivisorSecaoProps {
    corTopo: string;
    corFundo: string;
    estilo?: EstiloDivisor;
    comBorda?: boolean;
}

export function DivisorSecao({
    corTopo,
    corFundo,
    estilo = "blocos_alternados",
    comBorda = true,
}: DivisorSecaoProps) {
    if (estilo === "xadrez") {
        // Transição em 2 linhas estilo pixel/dither
        const colunas = Array.from({ length: 24 });
        return (
        <View style={[styles.container, { backgroundColor: corFundo }]}>
            <View style={styles.linha}>
            {colunas.map((_, i) => (
                <View
                key={`t-${i}`}
                style={[
                    styles.blocoXadrez,
                    { backgroundColor: i % 2 === 0 ? corTopo : corFundo },
                ]}
                />
            ))}
            </View>
            <View style={styles.linha}>
            {colunas.map((_, i) => (
                <View
                key={`b-${i}`}
                style={[
                    styles.blocoXadrez,
                    { backgroundColor: i % 4 === 1 ? corTopo : corFundo },
                ]}
                />
            ))}
            </View>
        </View>
        );
    }

    if (estilo === "escada") {
        // Degraus assimétricos neo-brutalistas
        const degraus = [32, 24, 16, 8, 16, 24, 32, 20, 12, 28];
        return (
        <View
            style={[
            styles.container,
            styles.linha,
            { backgroundColor: corFundo, alignItems: "flex-start" },
            ]}
        >
            {degraus.map((altura, i) => (
            <View
                key={i}
                style={{
                flex: 1,
                height: altura,
                backgroundColor: corTopo,
                borderBottomWidth: comBorda ? 2 : 0,
                borderRightWidth: comBorda && i < degraus.length - 1 ? 2 : 0,
                borderColor: theme.colors.dark,
                }}
            />
            ))}
        </View>
        );
    }

    if (estilo === "caderno") {
        // Perfurações de folha de fichário/caderno universitário
        const furos = Array.from({ length: 16 });
        return (
        <View
            style={[
            styles.containerCaderno,
            { backgroundColor: corFundo, borderTopColor: theme.colors.dark },
            ]}
        >
            <View style={[styles.faixaTopoCaderno, { backgroundColor: corTopo }]} />
            <View style={styles.linhaFuros}>
            {furos.map((_, i) => (
                <View key={i} style={styles.furoCaderno} />
            ))}
            </View>
        </View>
        );
    }

    // Padrão: 'blocos_alternados' (dentes quadrados estilo Tetris/Neo-Brutalismo)
    const blocos = Array.from({ length: 18 });
    return (
        <View
        style={[styles.container, styles.linha, { backgroundColor: corFundo }]}
        >
        {blocos.map((_, i) => {
            const sobe = i % 2 === 0;
            return (
            <View
                key={i}
                style={{
                flex: 1,
                height: 18,
                backgroundColor: sobe ? corTopo : corFundo,
                borderBottomWidth: comBorda && sobe ? 2 : 0,
                borderTopWidth: comBorda && !sobe ? 2 : 0,
                borderRightWidth: comBorda && i < blocos.length - 1 ? 2 : 0,
                borderColor: theme.colors.dark,
                }}
            />
            );
        })}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        width: "100%",
        overflow: "hidden",
    },
    linha: {
        flexDirection: "row",
        width: "100%",
    },
    blocoXadrez: {
        flex: 1,
        height: 12,
    },
    containerCaderno: {
        width: "100%",
        position: "relative",
        paddingVertical: 10,
    },
    faixaTopoCaderno: {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        height: 18,
        borderBottomWidth: 2,
        borderBottomColor: theme.colors.dark,
    },
    linhaFuros: {
        flexDirection: "row",
        justifyContent: "space-around",
        alignItems: "center",
        paddingHorizontal: 16,
    },
    furoCaderno: {
        width: 14,
        height: 14,
        borderRadius: 3,
        backgroundColor: theme.colors.white,
        borderWidth: 2,
        borderColor: theme.colors.dark,
    },
});
