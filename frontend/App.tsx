import { useCallback, useEffect, useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { HomeScreen } from "./src/screens/home/HomeScreen";
import { MateriaScreen } from "./src/screens/materia/MateriaScreen";
import { ProfessorScreen } from "./src/screens/professor/ProfessorScreen";
import { SobreScreen } from "./src/screens/sobre/SobreScreen";
import { ComoFuncionaScreen } from "./src/screens/como-funciona/ComoFuncionaScreen";
import { ComoAjudarScreen } from "./src/screens/como-ajudar/ComoAjudarScreen";
import { GradeScreen } from "./src/screens/grade/GradeScreen";
import { nivelDaApi, NIVEL_PADRAO, type NivelEnsino } from "./src/utils/nivelEnsino";

interface MateriaSelecionada {
  codigo: string;
  nivel: NivelEnsino;
}

export type TipoTela =
  | "home"
  | "grade"
  | "sobre"
  | "como-funciona"
  | "como-ajudar"
  | "materia"
  | "professor";

interface EstadoRota {
  tipo: TipoTela;
  materia: MateriaSelecionada | null;
  professorIdentifier: string | null;
}

function lerRotaAtual(): EstadoRota {
  if (Platform.OS !== "web" || typeof window === "undefined") {
    return { tipo: "home", materia: null, professorIdentifier: null };
  }

  const pathname = window.location.pathname;

  // Rota de documentação: redireciona para o MkDocs
  if (pathname === "/docs" || pathname.startsWith("/docs/")) {
    const docsUrl = process.env.EXPO_PUBLIC_DOCS_URL ?? "http://localhost:8000";
    const subpath = pathname.replace(/^\/docs/, "");
    const destino = subpath ? `${docsUrl.replace(/\/$/, "")}${subpath}${window.location.search}` : docsUrl;
    window.location.replace(destino);
    return { tipo: "home", materia: null, professorIdentifier: null };
  }

  // Rota de administração: redireciona para o Django Admin
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const backendUrl = (process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8080/api").replace(/\/api\/?$/, "");
    const rotaFormatada = pathname.endsWith("/") ? pathname : `${pathname}/`;
    window.location.replace(`${backendUrl}${rotaFormatada}${window.location.search}`);
    return { tipo: "home", materia: null, professorIdentifier: null };
  }

  const params = new URLSearchParams(window.location.search);
  const nivelParam = nivelDaApi(params.get("nivel")) ?? NIVEL_PADRAO;

  // Rota de Grade / Criador de Grades: /grade, /grades, /montar-grade
  if (pathname.match(/^\/(grade|grades|montar-grade)\/?$/i)) {
    return { tipo: "grade", materia: null, professorIdentifier: null };
  }

  // Rota de Sobre: /sobre
  if (pathname.match(/^\/sobre\/?$/i)) {
    return { tipo: "sobre", materia: null, professorIdentifier: null };
  }

  // Rota de Como Funciona: /como-funciona
  if (pathname.match(/^\/como-funciona\/?$/i)) {
    return { tipo: "como-funciona", materia: null, professorIdentifier: null };
  }

  // Rota de Como Ajudar / Doações / Apoiar: /como-ajudar, /apoiar, /doar, /doacao
  if (pathname.match(/^\/(como-ajudar|apoiar|doar|doacao)\/?$/i)) {
    return { tipo: "como-ajudar", materia: null, professorIdentifier: null };
  }

  // Rota de matéria: /materias/MAT123 ou /materia/MAT123 (e suporte opcional a /materias/:nivel/:codigo)
  const matchMateriaNivel = pathname.match(/^\/materias?\/([^/?#]+)\/([^/?#]+)\/?$/i);
  if (matchMateriaNivel) {
    const seg1 = decodeURIComponent(matchMateriaNivel[1]);
    const seg2 = decodeURIComponent(matchMateriaNivel[2]);
    const nivelExtraido = nivelDaApi(seg1);
    if (nivelExtraido) {
      return {
        tipo: "materia",
        materia: { codigo: seg2.toUpperCase(), nivel: nivelExtraido },
        professorIdentifier: null,
      };
    }
  }

  const matchMateria = pathname.match(/^\/materias?\/([^/?#]+)\/?$/i);
  if (matchMateria) {
    const codigo = decodeURIComponent(matchMateria[1]).toUpperCase();
    return {
      tipo: "materia",
      materia: { codigo, nivel: nivelParam },
      professorIdentifier: null,
    };
  }

  // Rota de professor: /professores/slug-do-docente ou /professor/slug-do-docente
  const matchProfessor = pathname.match(/^\/professore?s?\/([^/?#]+)\/?$/i);
  if (matchProfessor) {
    const identifier = decodeURIComponent(matchProfessor[1]);
    return {
      tipo: "professor",
      materia: null,
      professorIdentifier: identifier,
    };
  }

  // Fallback para query params legados (?materia=MAT123 ou ?prof=slug)
  const matQuery = params.get("materia");
  if (matQuery) {
    return {
      tipo: "materia",
      materia: { codigo: matQuery.toUpperCase(), nivel: nivelParam },
      professorIdentifier: null,
    };
  }

  const profQuery = params.get("prof") || params.get("professor");
  if (profQuery) {
    return {
      tipo: "professor",
      materia: null,
      professorIdentifier: profQuery,
    };
  }

  return { tipo: "home", materia: null, professorIdentifier: null };
}

function construirUrlMateria(codigo: string, nivel: NivelEnsino): string {
  const codigoLimpo = encodeURIComponent(codigo.trim().toUpperCase());
  if (nivel && nivel !== NIVEL_PADRAO) {
    return `/materias/${codigoLimpo}?nivel=${encodeURIComponent(nivel)}`;
  }
  return `/materias/${codigoLimpo}`;
}

function construirUrlProfessor(identifier: string): string {
  return `/professores/${encodeURIComponent(identifier.trim())}`;
}

function atualizarUrlNavegador(novaUrl: string, substituir = false) {
  if (Platform.OS !== "web" || typeof window === "undefined") return;
  const urlAtual = `${window.location.pathname}${window.location.search}`;
  if (urlAtual === novaUrl) return;
  if (substituir) {
    window.history.replaceState({}, "", novaUrl);
  } else {
    window.history.pushState({}, "", novaUrl);
  }
}

export default function App() {
  const rotaInicial = lerRotaAtual();

  const [telaAtiva, setTelaAtiva] = useState<TipoTela>(rotaInicial.tipo);
  const [materia, setMateria] = useState<MateriaSelecionada | null>(rotaInicial.materia);
  const [professorIdentifier, setProfessorIdentifier] = useState<string | null>(
    rotaInicial.professorIdentifier,
  );
  const [origemProfessorNome, setOrigemProfessorNome] = useState<string | undefined>(undefined);

  // Sincroniza estado ao clicar em Voltar/Avançar do navegador (popstate)
  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return;

    if (rotaInicial.professorIdentifier) {
      atualizarUrlNavegador(construirUrlProfessor(rotaInicial.professorIdentifier), true);
    } else if (rotaInicial.materia) {
      atualizarUrlNavegador(
        construirUrlMateria(rotaInicial.materia.codigo, rotaInicial.materia.nivel),
        true,
      );
    }

    const aoMudarHistorico = () => {
      const novaRota = lerRotaAtual();
      setTelaAtiva(novaRota.tipo);
      setMateria(novaRota.materia);
      setProfessorIdentifier(novaRota.professorIdentifier);
      if (!novaRota.professorIdentifier) {
        setOrigemProfessorNome(undefined);
      }
    };

    window.addEventListener("popstate", aoMudarHistorico);
    return () => window.removeEventListener("popstate", aoMudarHistorico);
  }, []);

  const voltarParaHome = useCallback(() => {
    setTelaAtiva("home");
    setProfessorIdentifier(null);
    setOrigemProfessorNome(undefined);
    setMateria(null);
    atualizarUrlNavegador("/");
  }, []);

  const navegarParaGrade = useCallback(() => {
    setTelaAtiva("grade");
    setProfessorIdentifier(null);
    setOrigemProfessorNome(undefined);
    setMateria(null);
    atualizarUrlNavegador("/grade");
  }, []);

  const navegarParaSobre = useCallback(() => {
    setTelaAtiva("sobre");
    setProfessorIdentifier(null);
    setOrigemProfessorNome(undefined);
    setMateria(null);
    atualizarUrlNavegador("/sobre");
  }, []);

  const navegarParaComoFunciona = useCallback(() => {
    setTelaAtiva("como-funciona");
    setProfessorIdentifier(null);
    setOrigemProfessorNome(undefined);
    setMateria(null);
    atualizarUrlNavegador("/como-funciona");
  }, []);

  const navegarParaComoAjudar = useCallback(() => {
    setTelaAtiva("como-ajudar");
    setProfessorIdentifier(null);
    setOrigemProfessorNome(undefined);
    setMateria(null);
    atualizarUrlNavegador("/como-ajudar");
  }, []);

  const selecionarMateria = useCallback((codigo: string, nivel: NivelEnsino = NIVEL_PADRAO) => {
    const codigoFormatado = codigo.trim().toUpperCase();
    setTelaAtiva("materia");
    setProfessorIdentifier(null);
    setOrigemProfessorNome(undefined);
    setMateria({ codigo: codigoFormatado, nivel });
    atualizarUrlNavegador(construirUrlMateria(codigoFormatado, nivel));
  }, []);

  const selecionarProfessor = useCallback((identifier: string, origemNome?: string) => {
    setTelaAtiva("professor");
    setProfessorIdentifier(identifier);
    setOrigemProfessorNome(origemNome);
    atualizarUrlNavegador(construirUrlProfessor(identifier));
  }, []);

  const voltarDoProfessor = useCallback(() => {
    setProfessorIdentifier(null);
    setOrigemProfessorNome(undefined);
    if (materia) {
      setTelaAtiva("materia");
      atualizarUrlNavegador(construirUrlMateria(materia.codigo, materia.nivel));
    } else {
      setTelaAtiva("home");
      atualizarUrlNavegador("/");
    }
  }, [materia]);

  return (
    <>
      <View style={[styles.tela, telaAtiva !== "home" && styles.oculta]}>
        <HomeScreen
          onSelectMateria={selecionarMateria}
          onSelectProfessor={selecionarProfessor}
          onNavigateGrade={navegarParaGrade}
          onNavigateSobre={navegarParaSobre}
          onNavigateComoFunciona={navegarParaComoFunciona}
          onNavigateComoAjudar={navegarParaComoAjudar}
        />
      </View>

      {telaAtiva === "grade" && (
        <GradeScreen
          onNavigateHome={voltarParaHome}
          onNavigateSobre={navegarParaSobre}
          onNavigateComoFunciona={navegarParaComoFunciona}
          onNavigateComoAjudar={navegarParaComoAjudar}
          onNavigateExplore={voltarParaHome}
          onSelectMateria={(codigo) => selecionarMateria(codigo)}
        />
      )}

      {telaAtiva === "sobre" && (
        <SobreScreen
          onNavigateHome={voltarParaHome}
          onNavigateGrade={navegarParaGrade}
          onNavigateComoFunciona={navegarParaComoFunciona}
          onNavigateComoAjudar={navegarParaComoAjudar}
          onNavigateExplore={voltarParaHome}
        />
      )}

      {telaAtiva === "como-funciona" && (
        <ComoFuncionaScreen
          onNavigateHome={voltarParaHome}
          onNavigateGrade={navegarParaGrade}
          onNavigateSobre={navegarParaSobre}
          onNavigateComoAjudar={navegarParaComoAjudar}
          onNavigateExplore={voltarParaHome}
        />
      )}

      {telaAtiva === "como-ajudar" && (
        <ComoAjudarScreen
          onNavigateHome={voltarParaHome}
          onNavigateGrade={navegarParaGrade}
          onNavigateSobre={navegarParaSobre}
          onNavigateComoFunciona={navegarParaComoFunciona}
          onNavigateExplore={voltarParaHome}
        />
      )}

      {telaAtiva === "materia" && materia !== null && (
        <MateriaScreen
          codigo={materia.codigo}
          nivel={materia.nivel}
          onVoltar={voltarParaHome}
          onSelectMateria={selecionarMateria}
          onSelectProfessor={selecionarProfessor}
        />
      )}

      {telaAtiva === "professor" && professorIdentifier !== null && (
        <ProfessorScreen
          identifier={professorIdentifier}
          origemNome={origemProfessorNome}
          onVoltar={voltarDoProfessor}
          onSelectMateria={(codigo) => selecionarMateria(codigo)}
        />
      )}

      <StatusBar style="auto" />
    </>
  );
}

const styles = StyleSheet.create({
  tela: {
    flex: 1,
  },
  oculta: {
    display: "none",
  },
});
