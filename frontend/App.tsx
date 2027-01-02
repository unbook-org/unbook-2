import { useCallback, useEffect, useRef, useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { HomeScreen } from "./src/screens/home/HomeScreen";
import { MateriaScreen } from "./src/screens/materia/MateriaScreen";
import { ProfessorScreen } from "./src/screens/professor/ProfessorScreen";
import { TurmaScreen } from "./src/screens/turma/TurmaScreen";
import type { Turma } from "./src/types/materia";
import { ComoFuncionaScreen } from "./src/screens/como-funciona/ComoFuncionaScreen";
import { ComoAjudarScreen } from "./src/screens/como-ajudar/ComoAjudarScreen";
import { GradeScreen } from "./src/screens/grade/GradeScreen";
import { BuscaScreen } from "./src/screens/busca";
import { CatalogoScreen } from "./src/screens/catalogo";
import { CursoScreen } from "./src/screens/curso";
import { ScraperScreen } from "./src/screens/scraper/ScraperScreen";
import type { FiltrosBuscaAvancados, SearchTab } from "./src/constants/filtrosBusca";
import type { AutocompleteTurmaItem } from "./src/services/api";
import { AuthScreen, type ModoAuth } from "./src/screens/auth";
import { PerfilScreen } from "./src/screens/perfil";
import { AuthProvider } from "./src/contexts/AuthContext";
import { AccessibilityProvider } from "./src/contexts/AccessibilityContext";
import { CartoonAnimationStyles } from "./src/components/CartoonAnimationStyles";
import {
  PageColorTransition,
  type PageColorTransitionHandle,
} from "./src/components/PageColorTransition";
import { nivelDaApi, NIVEL_PADRAO, type NivelEnsino } from "./src/utils/nivelEnsino";

interface MateriaSelecionada {
  codigo: string;
  nivel: NivelEnsino;
}

interface TurmaSelecionada {
  codigoMateria: string;
  nivel: NivelEnsino;
  professorSlug: string | null;
  turmaId: string | null;
  abrirAvaliacao?: boolean;
  semestreInicial?: string | null;
}

interface CursoSelecionado {
  codigo: string;
  nome?: string;
}

export type TipoTela =
  | "home"
  | "busca"
  | "catalogo"
  | "curso"
  | "grade"
  | "como-funciona"
  | "como-ajudar"
  | "scraper"
  | "login"
  | "cadastro"
  | "perfil"
  | "materia"
  | "turma"
  | "professor";

interface EstadoRota {
  tipo: TipoTela;
  materia: MateriaSelecionada | null;
  turma: TurmaSelecionada | null;
  professorIdentifier: string | null;
  busca: FiltrosBuscaAvancados | null;
  curso?: CursoSelecionado | null;
}

function lerRotaAtual(): EstadoRota {
  if (Platform.OS !== "web" || typeof window === "undefined") {
    return { tipo: "home", materia: null, turma: null, professorIdentifier: null, busca: null };
  }

  const pathname = window.location.pathname;

  // Rota de documentação: redireciona para o MkDocs
  if (pathname === "/docs" || pathname.startsWith("/docs/")) {
    const docsUrl = process.env.EXPO_PUBLIC_DOCS_URL ?? "http://localhost:8000";
    const subpath = pathname.replace(/^\/docs/, "");
    const destino = subpath ? `${docsUrl.replace(/\/$/, "")}${subpath}${window.location.search}` : docsUrl;
    window.location.replace(destino);
    return { tipo: "home", materia: null, turma: null, professorIdentifier: null, busca: null };
  }

  // Rota interna do Scraper IDE (Admin): /admin/scraper ou /scraper
  if (pathname.match(/^\/(admin\/)?scraper\/?$/i)) {
    return { tipo: "scraper", materia: null, turma: null, professorIdentifier: null, busca: null };
  }

  // Rota de administração: redireciona para o Django Admin
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const backendUrl = (process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8080/api").replace(/\/api\/?$/, "");
    const rotaFormatada = pathname.endsWith("/") ? pathname : `${pathname}/`;
    window.location.replace(`${backendUrl}${rotaFormatada}${window.location.search}`);
    return { tipo: "home", materia: null, turma: null, professorIdentifier: null, busca: null };
  }

  const params = new URLSearchParams(window.location.search);
  const nivelParam = nivelDaApi(params.get("nivel")) ?? NIVEL_PADRAO;

  // Rota de busca geral estilo Google: /busca
  if (pathname.match(/^\/busca\/?$/i)) {
    const tipoParam = (params.get("tipo") ?? "todos").toLowerCase();
    const tabValida: SearchTab =
      tipoParam === "disciplinas" ||
      tipoParam === "turmas" ||
      tipoParam === "docentes" ||
      tipoParam === "ia"
        ? tipoParam
        : "todos";
    return {
      tipo: "busca",
      materia: null,
      turma: null,
      professorIdentifier: null,
      busca: {
        termo: params.get("q") ?? "",
        tab: tabValida,
        departamentoId: params.get("departamento") || null,
        nivel: params.get("nivel") || null,
        cargaHoraria: params.get("horas") || null,
        cursoNome: params.get("curso") ?? "",
      },
    };
  }

  // Rota de Catálogo Geral: /catalogo
  if (pathname.match(/^\/catalogo\/?$/i)) {
    return { tipo: "catalogo", materia: null, turma: null, professorIdentifier: null, busca: null };
  }

  // Rota de Curso / Fluxograma em tela cheia: /curso?codigo=6360/2
  if (pathname.match(/^\/cursos?\/?$/i)) {
    const codParam = (params.get("codigo") ?? "").trim();
    if (codParam) {
      return {
        tipo: "curso",
        materia: null,
        turma: null,
        professorIdentifier: null,
        busca: null,
        curso: { codigo: codParam, nome: params.get("nome") ?? undefined },
      };
    }
    return { tipo: "catalogo", materia: null, turma: null, professorIdentifier: null, busca: null };
  }

  // Rota de Grade / Criador de Grades: /grade, /grades, /montar-grade
  if (pathname.match(/^\/(grade|grades|montar-grade)\/?$/i)) {
    return { tipo: "grade", materia: null, turma: null, professorIdentifier: null, busca: null };
  }

  // Rota legada de Sobre redireciona para Como Funciona (unificada)
  if (pathname.match(/^\/sobre\/?$/i)) {
    return { tipo: "como-funciona", materia: null, turma: null, professorIdentifier: null, busca: null };
  }

  // Rota de Como Funciona: /como-funciona
  if (pathname.match(/^\/como-funciona\/?$/i)) {
    return { tipo: "como-funciona", materia: null, turma: null, professorIdentifier: null, busca: null };
  }

  // Rota de Como Ajudar / Doações / Apoiar: /como-ajudar, /apoiar, /doar, /doacao
  if (pathname.match(/^\/(como-ajudar|apoiar|doar|doacao)\/?$/i)) {
    return { tipo: "como-ajudar", materia: null, turma: null, professorIdentifier: null, busca: null };
  }

  // Rotas de Login e Cadastro: /login, /entrar, /cadastro, /cadastre-se, /registro, /register
  if (pathname.match(/^\/(login|entrar)\/?$/i)) {
    return { tipo: "login", materia: null, turma: null, professorIdentifier: null, busca: null };
  }
  if (pathname.match(/^\/(cadastro|cadastre-se|registro|register)\/?$/i)) {
    return { tipo: "cadastro", materia: null, turma: null, professorIdentifier: null, busca: null };
  }
  if (pathname.match(/^\/(perfil|profile|conta)\/?$/i)) {
    return { tipo: "perfil", materia: null, turma: null, professorIdentifier: null, busca: null };
  }

  // Rota de turma / oferta docente: /materias/MAT123/turma/prof-slug (ou sem prof-slug)
  const matchTurma = pathname.match(/^\/materias?\/([^/?#]+)\/turma(?:\/([^/?#]+))?\/?$/i);
  if (matchTurma) {
    const codigo = decodeURIComponent(matchTurma[1]).toUpperCase();
    const profSlug = matchTurma[2] ? decodeURIComponent(matchTurma[2]) : null;
    return {
      tipo: "turma",
      materia: { codigo, nivel: nivelParam },
      turma: {
        codigoMateria: codigo,
        nivel: nivelParam,
        professorSlug: profSlug,
        turmaId: params.get("turmaId"),
      },
      professorIdentifier: null,
      busca: null,
    };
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
        turma: null,
        professorIdentifier: null,
        busca: null,
      };
    }
  }

  const matchMateria = pathname.match(/^\/materias?\/([^/?#]+)\/?$/i);
  if (matchMateria) {
    const codigo = decodeURIComponent(matchMateria[1]).toUpperCase();
    return {
      tipo: "materia",
      materia: { codigo, nivel: nivelParam },
      turma: null,
      professorIdentifier: null,
      busca: null,
    };
  }

  // Rota de professor: /professores/slug-do-docente ou /professor/slug-do-docente
  const matchProfessor = pathname.match(/^\/professore?s?\/([^/?#]+)\/?$/i);
  if (matchProfessor) {
    const identifier = decodeURIComponent(matchProfessor[1]);
    return {
      tipo: "professor",
      materia: null,
      turma: null,
      professorIdentifier: identifier,
      busca: null,
    };
  }

  // Fallback para query params legados (?materia=MAT123 ou ?prof=slug)
  const matQuery = params.get("materia");
  if (matQuery) {
    return {
      tipo: "materia",
      materia: { codigo: matQuery.toUpperCase(), nivel: nivelParam },
      turma: null,
      professorIdentifier: null,
      busca: null,
    };
  }

  const profQuery = params.get("prof") || params.get("professor");
  if (profQuery) {
    return {
      tipo: "professor",
      materia: null,
      turma: null,
      professorIdentifier: profQuery,
      busca: null,
    };
  }

  return { tipo: "home", materia: null, turma: null, professorIdentifier: null, busca: null };
}

function construirUrlBusca(filtros: FiltrosBuscaAvancados): string {
  const params = new URLSearchParams();
  if (filtros.termo.trim()) params.set("q", filtros.termo.trim());
  if (filtros.tab && filtros.tab !== "todos") params.set("tipo", filtros.tab);
  if (filtros.departamentoId) params.set("departamento", filtros.departamentoId);
  if (filtros.nivel) params.set("nivel", filtros.nivel);
  if (filtros.cargaHoraria) params.set("horas", filtros.cargaHoraria);
  if (filtros.cursoNome.trim()) params.set("curso", filtros.cursoNome.trim());
  const query = params.toString();
  return query ? `/busca?${query}` : "/busca";
}

function construirUrlMateria(codigo: string, nivel: NivelEnsino): string {
  const codigoLimpo = encodeURIComponent(codigo.trim().toUpperCase());
  if (nivel && nivel !== NIVEL_PADRAO) {
    return `/materias/${codigoLimpo}?nivel=${encodeURIComponent(nivel)}`;
  }
  return `/materias/${codigoLimpo}`;
}

function construirUrlTurma(
  codigoMateria: string,
  nivel: NivelEnsino,
  professorSlug: string | null,
): string {
  const codigoLimpo = encodeURIComponent(codigoMateria.trim().toUpperCase());
  const base = professorSlug
    ? `/materias/${codigoLimpo}/turma/${encodeURIComponent(professorSlug)}`
    : `/materias/${codigoLimpo}/turma`;
  if (nivel && nivel !== NIVEL_PADRAO) {
    return `${base}?nivel=${encodeURIComponent(nivel)}`;
  }
  return base;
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
  window.dispatchEvent(new Event("unbook:routechange"));
}

export default function App() {
  return (
    <AccessibilityProvider>
      <AuthProvider>
        <CartoonAnimationStyles />
        <AppConteudo />
      </AuthProvider>
    </AccessibilityProvider>
  );
}

function AppConteudo() {
  const rotaInicial = lerRotaAtual();

  const [telaAtiva, setTelaAtiva] = useState<TipoTela>(rotaInicial.tipo);
  const [materia, setMateria] = useState<MateriaSelecionada | null>(rotaInicial.materia);
  const [turmaSelecionada, setTurmaSelecionada] = useState<TurmaSelecionada | null>(
    rotaInicial.turma,
  );
  const [professorIdentifier, setProfessorIdentifier] = useState<string | null>(
    rotaInicial.professorIdentifier,
  );
  const [filtrosBusca, setFiltrosBusca] = useState<FiltrosBuscaAvancados | null>(
    rotaInicial.busca,
  );
  const [cursoSelecionado, setCursoSelecionado] = useState<CursoSelecionado | null>(
    rotaInicial.curso ?? null,
  );
  const [origemProfessorNome, setOrigemProfessorNome] = useState<string | undefined>(undefined);
  const transitionRef = useRef<PageColorTransitionHandle | null>(null);

  const executarComTransicao = useCallback((acao: () => void) => {
    if (transitionRef.current) {
      transitionRef.current.play(acao);
    } else {
      acao();
    }
  }, []);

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
      const aplicar = () => {
        setTelaAtiva(novaRota.tipo);
        setMateria(novaRota.materia);
        setTurmaSelecionada(novaRota.turma);
        setProfessorIdentifier(novaRota.professorIdentifier);
        setFiltrosBusca(novaRota.busca);
        setCursoSelecionado(novaRota.curso ?? null);
        if (!novaRota.professorIdentifier) {
          setOrigemProfessorNome(undefined);
        }
      };
      if (novaRota.tipo === "busca" || novaRota.tipo === "home") {
        aplicar();
      } else {
        executarComTransicao(aplicar);
      }
    };

    window.addEventListener("popstate", aoMudarHistorico);
    return () => window.removeEventListener("popstate", aoMudarHistorico);
  }, []);

  const navegarParaBusca = useCallback(
    (filtros: FiltrosBuscaAvancados) => {
      setTelaAtiva("busca");
      setFiltrosBusca(filtros);
      setProfessorIdentifier(null);
      setOrigemProfessorNome(undefined);
      setMateria(null);
      setTurmaSelecionada(null);
      atualizarUrlNavegador(construirUrlBusca(filtros));
      if (Platform.OS === "web" && typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "auto" });
      }
    },
    [],
  );

  const atualizarUrlBusca = useCallback((novosFiltros: FiltrosBuscaAvancados) => {
    setFiltrosBusca(novosFiltros);
    atualizarUrlNavegador(construirUrlBusca(novosFiltros), true);
  }, []);

  const selecionarTurmaDaBusca = useCallback(
    (turmaClicada: AutocompleteTurmaItem) => {
      const nivel = nivelDaApi(turmaClicada.materia.nivel_de_ensino) ?? NIVEL_PADRAO;
      const profPrincipal =
        (turmaClicada.professores && turmaClicada.professores[0]) ||
        turmaClicada.professor ||
        null;
      const profSlug = profPrincipal?.slug ?? null;
      const codigoMateria = turmaClicada.materia.codigo_materia.trim().toUpperCase();
      executarComTransicao(() => {
        setTelaAtiva("turma");
        setProfessorIdentifier(null);
        setTurmaSelecionada({
          codigoMateria,
          nivel,
          professorSlug: profSlug,
          turmaId: turmaClicada.id,
        });
        atualizarUrlNavegador(construirUrlTurma(codigoMateria, nivel, profSlug));
      });
    },
    [executarComTransicao],
  );

  const voltarParaHome = useCallback(() => {
    if (telaAtiva === "home") return;
    const aplicar = () => {
      setTelaAtiva("home");
      setProfessorIdentifier(null);
      setOrigemProfessorNome(undefined);
      setMateria(null);
      atualizarUrlNavegador("/");
    };
    if (telaAtiva === "busca") {
      aplicar();
      if (Platform.OS === "web" && typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "auto" });
      }
    } else {
      executarComTransicao(aplicar);
    }
  }, [telaAtiva, executarComTransicao]);

  const navegarParaCatalogo = useCallback(() => {
    if (telaAtiva === "catalogo") return;
    executarComTransicao(() => {
      setTelaAtiva("catalogo");
      setProfessorIdentifier(null);
      setOrigemProfessorNome(undefined);
      setMateria(null);
      setCursoSelecionado(null);
      atualizarUrlNavegador("/catalogo");
    });
  }, [telaAtiva, executarComTransicao]);

  const selecionarCurso = useCallback(
    (codigo: string, nome?: string) => {
      const codLimpo = codigo.trim();
      if (!codLimpo) return;
      executarComTransicao(() => {
        setTelaAtiva("curso");
        setCursoSelecionado({ codigo: codLimpo, nome });
        setProfessorIdentifier(null);
        setOrigemProfessorNome(undefined);
        setMateria(null);
        setTurmaSelecionada(null);
        atualizarUrlNavegador(`/curso?codigo=${encodeURIComponent(codLimpo)}`);
      });
    },
    [executarComTransicao],
  );

  const navegarParaGrade = useCallback(() => {
    if (telaAtiva === "grade") return;
    executarComTransicao(() => {
      setTelaAtiva("grade");
      setProfessorIdentifier(null);
      setOrigemProfessorNome(undefined);
      setMateria(null);
      atualizarUrlNavegador("/grade");
    });
  }, [telaAtiva, executarComTransicao]);

  const navegarParaComoFunciona = useCallback(() => {
    if (telaAtiva === "como-funciona") return;
    executarComTransicao(() => {
      setTelaAtiva("como-funciona");
      setProfessorIdentifier(null);
      setOrigemProfessorNome(undefined);
      setMateria(null);
      atualizarUrlNavegador("/como-funciona");
    });
  }, [telaAtiva, executarComTransicao]);

  const navegarParaComoAjudar = useCallback(() => {
    if (telaAtiva === "como-ajudar") return;
    executarComTransicao(() => {
      setTelaAtiva("como-ajudar");
      setProfessorIdentifier(null);
      setOrigemProfessorNome(undefined);
      setMateria(null);
      atualizarUrlNavegador("/como-ajudar");
    });
  }, [telaAtiva, executarComTransicao]);

  const navegarParaLogin = useCallback(() => {
    if (telaAtiva === "login") return;
    executarComTransicao(() => {
      setTelaAtiva("login");
      setProfessorIdentifier(null);
      setOrigemProfessorNome(undefined);
      setMateria(null);
      atualizarUrlNavegador("/login");
    });
  }, [telaAtiva, executarComTransicao]);

  const navegarParaCadastro = useCallback(() => {
    if (telaAtiva === "cadastro") return;
    executarComTransicao(() => {
      setTelaAtiva("cadastro");
      setProfessorIdentifier(null);
      setOrigemProfessorNome(undefined);
      setMateria(null);
      atualizarUrlNavegador("/cadastro");
    });
  }, [telaAtiva, executarComTransicao]);

  const alternarModoAuth = useCallback((modo: ModoAuth) => {
    setTelaAtiva(modo);
    atualizarUrlNavegador(modo === "cadastro" ? "/cadastro" : "/login");
  }, []);

  const selecionarMateria = useCallback((codigo: string, nivel: NivelEnsino = NIVEL_PADRAO) => {
    const codigoFormatado = codigo.trim().toUpperCase();
    executarComTransicao(() => {
      setTelaAtiva("materia");
      setProfessorIdentifier(null);
      setOrigemProfessorNome(undefined);
      setTurmaSelecionada(null);
      setMateria({ codigo: codigoFormatado, nivel });
      atualizarUrlNavegador(construirUrlMateria(codigoFormatado, nivel));
    });
  }, [executarComTransicao]);

  const selecionarTurma = useCallback(
    (turmaClicada: Turma, codigoMateria: string, nivel: NivelEnsino) => {
      const profPrincipal =
        (turmaClicada.professores && turmaClicada.professores[0]) || turmaClicada.professor || null;
      const profSlug = profPrincipal?.slug ?? null;
      executarComTransicao(() => {
        setTelaAtiva("turma");
        setProfessorIdentifier(null);
        setTurmaSelecionada({
          codigoMateria,
          nivel,
          professorSlug: profSlug,
          turmaId: turmaClicada.id,
        });
        atualizarUrlNavegador(construirUrlTurma(codigoMateria, nivel, profSlug));
      });
    },
    [executarComTransicao],
  );

  const selecionarTurmaPorContexto = useCallback(
    (
      codigoMateria: string,
      nivel: NivelEnsino,
      professorSlug?: string | null,
      turmaId?: string | null,
      opcoes?: {
        abrirAvaliacao?: boolean;
        semestreInicial?: string | null;
      },
    ) => {
      const codigoFormatado = codigoMateria.trim().toUpperCase();
      const profSlug = professorSlug ?? null;
      executarComTransicao(() => {
        setTelaAtiva("turma");
        setProfessorIdentifier(null);
        setTurmaSelecionada({
          codigoMateria: codigoFormatado,
          nivel,
          professorSlug: profSlug,
          turmaId: turmaId ?? null,
          abrirAvaliacao: opcoes?.abrirAvaliacao,
          semestreInicial: opcoes?.semestreInicial ?? null,
        });
        atualizarUrlNavegador(construirUrlTurma(codigoFormatado, nivel, profSlug));
      });
    },
    [executarComTransicao],
  );

  const voltarDaTurma = useCallback(() => {
    executarComTransicao(() => {
      const alvo = turmaSelecionada;
      setTurmaSelecionada(null);
      if (alvo) {
        setMateria({ codigo: alvo.codigoMateria, nivel: alvo.nivel });
        setTelaAtiva("materia");
        atualizarUrlNavegador(construirUrlMateria(alvo.codigoMateria, alvo.nivel));
      } else if (materia) {
        setTelaAtiva("materia");
        atualizarUrlNavegador(construirUrlMateria(materia.codigo, materia.nivel));
      } else {
        setTelaAtiva("home");
        atualizarUrlNavegador("/");
      }
    });
  }, [turmaSelecionada, materia, executarComTransicao]);

  const selecionarProfessor = useCallback((identifier: string, origemNome?: string) => {
    executarComTransicao(() => {
      setTelaAtiva("professor");
      setProfessorIdentifier(identifier);
      setOrigemProfessorNome(origemNome);
      atualizarUrlNavegador(construirUrlProfessor(identifier));
    });
  }, [executarComTransicao]);

  const voltarDoProfessor = useCallback(() => {
    executarComTransicao(() => {
      setProfessorIdentifier(null);
      setOrigemProfessorNome(undefined);
      if (materia) {
        setTelaAtiva("materia");
        atualizarUrlNavegador(construirUrlMateria(materia.codigo, materia.nivel));
      } else {
        setTelaAtiva("home");
        atualizarUrlNavegador("/");
      }
    });
  }, [materia, executarComTransicao]);

  return (
    <>
      <View style={[styles.tela, telaAtiva !== "home" && styles.oculta]}>
        <HomeScreen
          onSelectMateria={selecionarMateria}
          onSelectTurma={selecionarTurmaDaBusca}
          onSelectProfessor={selecionarProfessor}
          onSubmitBuscaGeral={navegarParaBusca}
          onNavigateGrade={navegarParaGrade}
          onNavigateComoFunciona={navegarParaComoFunciona}
          onNavigateComoAjudar={navegarParaComoAjudar}
          onNavigateLogin={navegarParaLogin}
          onNavigateCadastro={navegarParaCadastro}
        />
      </View>

      {telaAtiva === "busca" && filtrosBusca !== null && (
        <BuscaScreen
          filtrosIniciais={filtrosBusca}
          onAtualizarUrl={atualizarUrlBusca}
          onVoltarHome={voltarParaHome}
          onSelectMateria={selecionarMateria}
          onSelectTurma={selecionarTurmaDaBusca}
          onSelectProfessor={selecionarProfessor}
          onNavigateGrade={navegarParaGrade}
          onNavigateComoFunciona={navegarParaComoFunciona}
          onNavigateComoAjudar={navegarParaComoAjudar}
          onNavigateLogin={navegarParaLogin}
          onNavigateCadastro={navegarParaCadastro}
        />
      )}

      {telaAtiva === "catalogo" && (
        <CatalogoScreen
          onVoltarHome={voltarParaHome}
          onSelectMateria={selecionarMateria}
          onSelectCurso={selecionarCurso}
          onNavigateGrade={navegarParaGrade}
          onNavigateComoFunciona={navegarParaComoFunciona}
          onNavigateComoAjudar={navegarParaComoAjudar}
          onNavigateLogin={navegarParaLogin}
          onNavigateCadastro={navegarParaCadastro}
        />
      )}

      {telaAtiva === "curso" && cursoSelecionado !== null && (
        <CursoScreen
          cursoCodigo={cursoSelecionado.codigo}
          cursoNomeInicial={cursoSelecionado.nome}
          onVoltarCatalogo={navegarParaCatalogo}
          onVoltarHome={voltarParaHome}
          onSelectMateria={selecionarMateria}
          onNavigateGrade={navegarParaGrade}
          onNavigateComoFunciona={navegarParaComoFunciona}
          onNavigateComoAjudar={navegarParaComoAjudar}
          onNavigateLogin={navegarParaLogin}
          onNavigateCadastro={navegarParaCadastro}
        />
      )}

      {telaAtiva === "grade" && (
        <GradeScreen
          onNavigateHome={voltarParaHome}
          onNavigateComoFunciona={navegarParaComoFunciona}
          onNavigateComoAjudar={navegarParaComoAjudar}
          onNavigateExplore={navegarParaCatalogo}
          onSelectMateria={(codigo) => selecionarMateria(codigo)}
        />
      )}

      {telaAtiva === "como-funciona" && (
        <ComoFuncionaScreen
          onNavigateHome={voltarParaHome}
          onNavigateGrade={navegarParaGrade}
          onNavigateComoAjudar={navegarParaComoAjudar}
          onNavigateExplore={navegarParaCatalogo}
        />
      )}

      {telaAtiva === "como-ajudar" && (
        <ComoAjudarScreen
          onNavigateHome={voltarParaHome}
          onNavigateGrade={navegarParaGrade}
          onNavigateComoFunciona={navegarParaComoFunciona}
          onNavigateExplore={navegarParaCatalogo}
        />
      )}

      {telaAtiva === "scraper" && (
        <ScraperScreen
          onNavigateHome={voltarParaHome}
          onNavigateGrade={navegarParaGrade}
          onNavigateComoFunciona={navegarParaComoFunciona}
          onNavigateComoAjudar={navegarParaComoAjudar}
        />
      )}

      {(telaAtiva === "login" || telaAtiva === "cadastro") && (
        <AuthScreen
          modoInicial={telaAtiva === "cadastro" ? "cadastro" : "login"}
          onChangeModo={alternarModoAuth}
          onVoltar={voltarParaHome}
        />
      )}

      {telaAtiva === "perfil" && (
        <PerfilScreen
          onVoltar={voltarParaHome}
          onIrParaLogin={navegarParaLogin}
          onIrParaCadastro={navegarParaCadastro}
          onNavigateGrade={navegarParaGrade}
          onAbrirMateria={(codigo, nivelRaw) =>
            selecionarMateria(codigo, nivelDaApi(nivelRaw) ?? NIVEL_PADRAO)
          }
          onAbrirFluxogramaCatalogo={() => {
            executarComTransicao(() => {
              setTelaAtiva("catalogo");
              setProfessorIdentifier(null);
              setOrigemProfessorNome(undefined);
              setMateria(null);
              atualizarUrlNavegador("/catalogo?aba=fluxograma");
            });
          }}
          onAbrirTurmaAvaliada={(av) => {
            const nivel = nivelDaApi(av.nivel_de_ensino) ?? NIVEL_PADRAO;
            if (av.professor_slug || av.turma_id) {
              selecionarTurmaPorContexto(
                av.codigo_materia,
                nivel,
                av.professor_slug,
                av.turma_id,
              );
            } else {
              selecionarMateria(av.codigo_materia, nivel);
            }
          }}
        />
      )}

      {telaAtiva === "materia" && materia !== null && (
        <MateriaScreen
          codigo={materia.codigo}
          nivel={materia.nivel}
          onVoltar={voltarParaHome}
          onSelectMateria={selecionarMateria}
          onSelectProfessor={selecionarProfessor}
          onSelectTurma={(turmaClicada) =>
            selecionarTurma(turmaClicada, materia.codigo, materia.nivel)
          }
          onSelectTurmaDocente={(codigoMat, nivelMat, profSlug, opts) =>
            selecionarTurmaPorContexto(
              codigoMat,
              nivelMat,
              profSlug,
              opts?.turmaId ?? null,
              {
                abrirAvaliacao: opts?.abrirAvaliacao,
                semestreInicial: opts?.semestreInicial,
              },
            )
          }
          onNavigateLogin={navegarParaLogin}
          onNavigateCadastro={navegarParaCadastro}
        />
      )}

      {telaAtiva === "turma" && turmaSelecionada !== null && (
        <TurmaScreen
          codigoMateria={turmaSelecionada.codigoMateria}
          nivel={turmaSelecionada.nivel}
          professorSlug={turmaSelecionada.professorSlug}
          turmaInicialId={turmaSelecionada.turmaId}
          abrirAvaliacaoInicial={turmaSelecionada.abrirAvaliacao}
          semestreInicial={turmaSelecionada.semestreInicial}
          onVoltarParaMateria={voltarDaTurma}
          onNavigateHome={voltarParaHome}
          onSelectProfessor={selecionarProfessor}
          onNavigateGrade={navegarParaGrade}
          onNavigateLogin={navegarParaLogin}
          onNavigateCadastro={navegarParaCadastro}
        />
      )}

      {telaAtiva === "professor" && professorIdentifier !== null && (
        <ProfessorScreen
          identifier={professorIdentifier}
          origemNome={origemProfessorNome}
          onVoltar={voltarDoProfessor}
          onNavigateHome={voltarParaHome}
          onSelectMateria={(codigo, nivelRaw) =>
            selecionarMateria(codigo, nivelDaApi(nivelRaw) ?? NIVEL_PADRAO)
          }
          onSelectTurmaDocente={(codigo, profSlug, turmaId, nivelRaw) =>
            selecionarTurmaPorContexto(
              codigo,
              nivelDaApi(nivelRaw) ?? NIVEL_PADRAO,
              profSlug,
              turmaId,
            )
          }
          onNavigateLogin={navegarParaLogin}
        />
      )}

      <PageColorTransition ref={transitionRef} />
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
