import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { CartoonButton } from '../../components/CartoonButton';
import { Footer } from '../../components/Footer';
import { Navbar } from '../../components/Navbar';
import { NotebookBackground } from '../../components/NotebookBackground';
import { UnbookLogo } from '../../components/UnbookLogo';
import { theme } from '../../constants/theme';

const IDE_BASE_URL = (
  process.env.EXPO_PUBLIC_SCRAPER_IDE_URL ?? 'http://127.0.0.1:8765'
).replace(/\/$/, '');

interface FieldOption {
  value: string;
  label: string;
}

interface PresetField {
  name: string;
  label: string;
  type: 'text' | 'number' | 'flag' | 'bool' | 'select';
  default?: string | boolean;
  placeholder?: string;
  flag?: string;
  options?: FieldOption[];
}

interface Preset {
  id: string;
  step?: number;
  group: string;
  title: string;
  description: string;
  script: string;
  base_args?: string[];
  fields: PresetField[];
}

interface StatusResponse {
  running: boolean;
  status: 'idle' | 'running' | 'success' | 'error' | 'stopped';
  exit_code: number | null;
  command: string;
  elapsed_seconds: number;
  total_lines: number;
  lines: string[];
}

interface DataFileItem {
  path: string;
  size_kb: number;
}

export interface ScraperScreenProps {
  onNavigateHome?: () => void;
  onNavigateGrade?: () => void;
  onNavigateSobre?: () => void;
  onNavigateComoFunciona?: () => void;
  onNavigateComoAjudar?: () => void;
}

const PASSOS_FLUXO = [
  { id: 'sigaa_departamentos', label: '1. Deptos' },
  { id: 'sigaa_materias', label: '2. Matérias' },
  { id: 'sigaa_turmas', label: '3. Raspar Turmas' },
  { id: 'sigaa_cleaner', label: '4. Higienizar' },
  { id: 'loader_turmas', label: '5. Salvar no Banco' },
];

function formatarTempo(segundos: number): string {
  const total = Math.max(0, Math.floor(segundos || 0));
  const m = String(Math.floor(total / 60)).padStart(2, '0');
  const s = String(total % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function classificarLinhaLog(linha: string): 'cmd' | 'success' | 'warn' | 'error' | 'info' | 'default' {
  const upper = linha.toUpperCase();
  if (linha.startsWith('$ ')) return 'cmd';
  if (
    upper.includes('ERROR') ||
    upper.includes('TRACEBACK') ||
    upper.includes('RUNTIMEERROR') ||
    upper.includes('FALHA') ||
    linha.includes('❌')
  ) {
    return 'error';
  }
  if (upper.includes('WARNING') || linha.includes('⚠️')) return 'warn';
  if (
    linha.includes('✓') ||
    linha.includes('🎉') ||
    linha.includes('✅') ||
    upper.includes('[FINALIZADO COM CÓDIGO 0]')
  ) {
    return 'success';
  }
  if (upper.includes('| INFO') || linha.includes('🔎') || linha.includes('📍')) return 'info';
  return 'default';
}

export function ScraperScreen({
  onNavigateHome,
  onNavigateGrade,
  onNavigateSobre,
  onNavigateComoFunciona,
  onNavigateComoAjudar,
}: ScraperScreenProps) {
  const { width } = useWindowDimensions();
  const isCompact = width < 960;

  const [abaAtiva, setAbaAtiva] = useState<'console' | 'inspector'>('console');
  const [conectado, setConectado] = useState<boolean>(true);
  const [presets, setPresets] = useState<Preset[]>([]);
  const [activeId, setActiveId] = useState<string>('sigaa_turmas');
  const [params, setParams] = useState<Record<string, string | boolean>>({});
  const [customArgs, setCustomArgs] = useState<string>('');
  const [cmdPreview, setCmdPreview] = useState<string>('');

  const [statusData, setStatusData] = useState<StatusResponse>({
    running: false,
    status: 'idle',
    exit_code: null,
    command: '',
    elapsed_seconds: 0,
    total_lines: 0,
    lines: [],
  });
  const [logs, setLogs] = useState<string[]>([]);
  const [autoScroll, setAutoScroll] = useState<boolean>(true);
  const logOffsetRef = useRef<number>(0);
  const terminalScrollRef = useRef<ScrollView | null>(null);

  // Inspetor JSON
  const [arquivos, setArquivos] = useState<DataFileItem[]>([]);
  const [arquivoSelecionado, setArquivoSelecionado] = useState<string>('');
  const [filtroTexto, setFiltroTexto] = useState<string>('');
  const [apenasMulti, setApenasMulti] = useState<boolean>(false);
  const [jsonItems, setJsonItems] = useState<unknown[]>([]);
  const [jsonStats, setJsonStats] = useState<string>('—');

  // Animações do pulso e barra de progresso ao vivo
  const [pulseAnim] = useState(() => new Animated.Value(1));
  const [progressAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!statusData.running) {
      pulseAnim.setValue(1);
      progressAnim.setValue(0);
      return;
    }

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.35,
          duration: 550,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 550,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
      ]),
    );

    const progressLoop = Animated.loop(
      Animated.timing(progressAnim, {
        toValue: 1,
        duration: 1600,
        easing: Easing.linear,
        useNativeDriver: false,
      }),
    );

    pulseLoop.start();
    progressLoop.start();
    return () => {
      pulseLoop.stop();
      progressLoop.stop();
    };
  }, [statusData.running, pulseAnim, progressAnim]);

  const activePreset = useMemo(
    () => presets.find((p) => p.id === activeId) ?? null,
    [presets, activeId],
  );

  const gruposPresets = useMemo(() => {
    const mapa = new Map<string, Preset[]>();
    for (const p of presets) {
      const lista = mapa.get(p.group) ?? [];
      lista.push(p);
      mapa.set(p.group, lista);
    }
    return [...mapa.entries()];
  }, [presets]);

  const inicializarCamposPreset = useCallback((preset: Preset) => {
    const defaults: Record<string, string | boolean> = {};
    for (const f of preset.fields ?? []) {
      if (f.type === 'flag' || f.type === 'bool') {
        defaults[f.name] = Boolean(f.default);
      } else {
        defaults[f.name] = f.default !== undefined ? String(f.default) : '';
      }
    }
    setParams(defaults);
    setCustomArgs('');
  }, []);

  const carregarPresets = useCallback(async () => {
    try {
      const res = await fetch(`${IDE_BASE_URL}/api/presets`);
      if (!res.ok) throw new Error('Falha ao conectar');
      const data: Preset[] = await res.json();
      setPresets(data);
      setConectado(true);
      const padrao = data.find((p) => p.id === 'sigaa_turmas') ?? data[0];
      if (padrao) {
        setActiveId(padrao.id);
        inicializarCamposPreset(padrao);
      }
    } catch {
      setConectado(false);
    }
  }, [inicializarCamposPreset]);

  const carregarArquivos = useCallback(async () => {
    try {
      const res = await fetch(`${IDE_BASE_URL}/api/files`);
      if (!res.ok) return;
      const lista: DataFileItem[] = await res.json();
      setArquivos(lista);
      if (lista.length > 0 && !arquivoSelecionado) {
        setArquivoSelecionado(lista[0].path);
      }
    } catch {
      // ignora se desconectado
    }
  }, [arquivoSelecionado]);

  useEffect(() => {
    let ativo = true;
    fetch(`${IDE_BASE_URL}/api/presets`)
      .then((res) => {
        if (!res.ok) throw new Error('Falha ao conectar');
        return res.json();
      })
      .then((data: Preset[]) => {
        if (!ativo) return;
        setPresets(data);
        setConectado(true);
        const padrao = data.find((p) => p.id === 'sigaa_turmas') ?? data[0];
        if (padrao) {
          setActiveId(padrao.id);
          inicializarCamposPreset(padrao);
        }
      })
      .catch(() => {
        if (ativo) setConectado(false);
      });

    fetch(`${IDE_BASE_URL}/api/files`)
      .then((res) => (res.ok ? res.json() : []))
      .then((lista: DataFileItem[]) => {
        if (!ativo || !Array.isArray(lista)) return;
        setArquivos(lista);
        if (lista.length > 0) {
          setArquivoSelecionado((atual) => atual || lista[0].path);
        }
      })
      .catch(() => {});

    return () => {
      ativo = false;
    };
  }, [inicializarCamposPreset]);

  // Atualiza preview do comando
  useEffect(() => {
    if (!activePreset || !conectado) return;
    let cancelado = false;
    fetch(`${IDE_BASE_URL}/api/preview`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        preset_id: activePreset.id,
        params,
        custom_args: customArgs,
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (!cancelado) setCmdPreview(data.command || data.error || '');
      })
      .catch(() => {});
    return () => {
      cancelado = true;
    };
  }, [activePreset, params, customArgs, conectado]);

  // Polling de status e logs
  useEffect(() => {
    if (!conectado) return;
    const timer = setInterval(async () => {
      try {
        const res = await fetch(`${IDE_BASE_URL}/api/status?offset=${logOffsetRef.current}`);
        if (!res.ok) return;
        const data: StatusResponse = await res.json();
        setStatusData(data);
        if (data.lines && data.lines.length > 0) {
          setLogs((prev) => [...prev, ...data.lines].slice(-2500));
          logOffsetRef.current = data.total_lines;
        }
      } catch {
        // aguarda próxima tentativa
      }
    }, 550);
    return () => clearInterval(timer);
  }, [conectado]);

  useEffect(() => {
    if (autoScroll && terminalScrollRef.current) {
      terminalScrollRef.current.scrollToEnd({ animated: true });
    }
  }, [logs, autoScroll]);

  const selecionarPreset = (preset: Preset) => {
    setActiveId(preset.id);
    inicializarCamposPreset(preset);
    setAbaAtiva('console');
  };

  const executarAtual = async () => {
    if (!activePreset) return;
    logOffsetRef.current = 0;
    setLogs([]);
    try {
      const res = await fetch(`${IDE_BASE_URL}/api/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          preset_id: activePreset.id,
          params,
          custom_args: customArgs,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        setLogs([`❌ ${err.error || err.message || 'Erro ao iniciar processo'}`]);
      }
    } catch {
      setConectado(false);
    }
  };

  const pararAtual = async () => {
    try {
      await fetch(`${IDE_BASE_URL}/api/stop`, { method: 'POST' });
    } catch {
      // ignora
    }
  };

  const carregarInspecao = useCallback(
    async (arquivoAlvo?: string) => {
      const alvo = arquivoAlvo ?? arquivoSelecionado;
      if (!alvo) return;
      try {
        const url = `${IDE_BASE_URL}/api/inspect?file=${encodeURIComponent(alvo)}&q=${encodeURIComponent(filtroTexto)}&multi=${apenasMulti ? '1' : '0'}&limit=40`;
        const res = await fetch(url);
        const data = await res.json();
        if (!res.ok) {
          setJsonStats('Erro');
          setJsonItems([{ error: data.error || 'Falha ao inspecionar' }]);
          return;
        }
        setJsonStats(`${data.items.length} de ${data.filtered} (total: ${data.total})`);
        setJsonItems(data.items);
      } catch {
        setJsonStats('Desconectado');
      }
    },
    [arquivoSelecionado, filtroTexto, apenasMulti],
  );

  useEffect(() => {
    if (abaAtiva !== 'inspector' || !arquivoSelecionado) return;
    let ativo = true;
    const url = `${IDE_BASE_URL}/api/inspect?file=${encodeURIComponent(arquivoSelecionado)}&q=${encodeURIComponent(filtroTexto)}&multi=${apenasMulti ? '1' : '0'}&limit=40`;
    fetch(url)
      .then(async (res) => {
        const data = await res.json();
        if (!ativo) return;
        if (!res.ok) {
          setJsonStats('Erro');
          setJsonItems([{ error: data.error || 'Falha ao inspecionar' }]);
          return;
        }
        setJsonStats(`${data.items.length} de ${data.filtered} (total: ${data.total})`);
        setJsonItems(data.items);
      })
      .catch(() => {
        if (ativo) setJsonStats('Desconectado');
      });
    return () => {
      ativo = false;
    };
  }, [abaAtiva, arquivoSelecionado, filtroTexto, apenasMulti]);

  const progressLeft = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['-35%', '100%'],
  });

  const corStatus =
    statusData.status === 'running'
      ? theme.colors.primary
      : statusData.status === 'success'
        ? theme.colors.secondary
        : statusData.status === 'error'
          ? theme.colors.danger
          : statusData.status === 'stopped'
            ? theme.colors.warning
            : theme.colors.surface.card;

  const textoStatus =
    statusData.status === 'running'
      ? 'EXECUTANDO...'
      : statusData.status === 'success'
        ? 'CONCLUÍDO (OK)'
        : statusData.status === 'error'
          ? `ERRO (${statusData.exit_code ?? 1})`
          : statusData.status === 'stopped'
            ? 'INTERROMPIDO'
            : 'PRONTO';

  return (
    <View style={styles.pagina}>
      <Navbar
        onPressLogo={onNavigateHome}
        onPressExplore={onNavigateHome}
        onPressSchedule={onNavigateGrade}
        onPressAbout={onNavigateSobre}
        onPressHowItWorks={onNavigateComoFunciona}
        onPressDonate={onNavigateComoAjudar}
      />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollConteudo}>
        <NotebookBackground style={styles.notebook}>
          <View style={styles.container}>
            {/* Cabeçalho Admin / Scraper IDE */}
            <View style={[styles.headerCard, isCompact && styles.headerCardCompact]}>
              <View style={styles.headerEsquerda}>
                <UnbookLogo width={146} />
                <View style={styles.badgeAdmin}>
                  <Text style={styles.badgeAdminTexto}>ADMIN • SCRAPER IDE (2027.1)</Text>
                </View>
              </View>

              <View style={styles.headerDireita}>
                <View style={styles.tabsRow}>
                  <CartoonButton
                    size="sm"
                    variant={abaAtiva === 'console' ? 'primary' : 'white'}
                    onPress={() => setAbaAtiva('console')}
                  >
                    Console
                  </CartoonButton>
                  <CartoonButton
                    size="sm"
                    variant={abaAtiva === 'inspector' ? 'primary' : 'white'}
                    onPress={() => setAbaAtiva('inspector')}
                  >
                    Inspetor JSON
                  </CartoonButton>
                </View>

                <View style={styles.statusGrupo}>
                  <View style={styles.timerBox}>
                    <Text style={styles.timerTexto}>
                      {formatarTempo(statusData.elapsed_seconds)}
                    </Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: corStatus }]}>
                    {statusData.running && (
                      <Animated.View style={[styles.liveDot, { opacity: pulseAnim }]} />
                    )}
                    <Text
                      style={[
                        styles.statusTexto,
                        (statusData.status === 'running' ||
                          statusData.status === 'success' ||
                          statusData.status === 'error') && { color: theme.colors.white },
                      ]}
                    >
                      {textoStatus}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {!conectado && (
              <View style={styles.avisoOffline}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.avisoTitulo}>
                    Serviço local do Scraper IDE não conectado ({IDE_BASE_URL})
                  </Text>
                  <Text style={styles.avisoTexto}>
                    Para executar os scripts Python pelo navegador, inicie o servidor local em{' '}
                    <Text style={styles.monoInline}>data-pipeline/</Text> com:{' '}
                    <Text style={styles.monoInline}>./venv/bin/python main.py --ide --no-browser</Text>
                  </Text>
                </View>
                <CartoonButton size="sm" variant="warning" onPress={carregarPresets}>
                  Reconectar
                </CartoonButton>
              </View>
            )}

            {/* Fluxo guiado 1 -> 5 */}
            <View style={styles.flowCard}>
              <Text style={styles.flowTitulo}>FLUXO DE OPERAÇÃO:</Text>
              <View style={styles.flowSteps}>
                {PASSOS_FLUXO.map((passo, idx) => {
                  const ativo = activeId === passo.id;
                  const alvo = presets.find((p) => p.id === passo.id);
                  return (
                    <React.Fragment key={passo.id}>
                      <Pressable
                        onPress={() => alvo && selecionarPreset(alvo)}
                        style={[styles.flowBtn, ativo && styles.flowBtnAtivo]}
                      >
                        <Text style={[styles.flowBtnTexto, ativo && styles.flowBtnTextoAtivo]}>
                          {passo.label}
                        </Text>
                      </Pressable>
                      {idx < PASSOS_FLUXO.length - 1 && (
                        <Text style={styles.flowSeta}>→</Text>
                      )}
                    </React.Fragment>
                  );
                })}
              </View>
            </View>

            {/* Corpo principal: Sidebar + Workspace */}
            <View style={[styles.layoutGrid, isCompact && styles.layoutGridCompact]}>
              {/* Sidebar de Presets */}
              <View style={[styles.sidebar, isCompact && styles.sidebarCompact]}>
                {gruposPresets.map(([grupo, itens]) => (
                  <View key={grupo} style={styles.grupoBloco}>
                    <Text style={styles.grupoTitulo}>{grupo}</Text>
                    {itens.map((p) => {
                      const ativo = p.id === activeId;
                      return (
                        <Pressable
                          key={p.id}
                          onPress={() => selecionarPreset(p)}
                          style={[styles.presetBtn, ativo && styles.presetBtnAtivo]}
                        >
                          <Text style={[styles.presetTitulo, ativo && styles.presetTextoAtivo]}>
                            {p.title}
                          </Text>
                          <Text
                            style={[styles.presetScript, ativo && styles.presetScriptAtivo]}
                            numberOfLines={1}
                          >
                            {p.script}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ))}
              </View>

              {/* Área direita */}
              <View style={styles.workspace}>
                {abaAtiva === 'console' ? (
                  <>
                    {/* Card de Configuração */}
                    <View style={styles.configCard}>
                      <View style={styles.configHeader}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.configTitulo}>
                            {activePreset?.title ?? 'Selecione um script'}
                          </Text>
                          <Text style={styles.configDesc}>{activePreset?.description ?? ''}</Text>
                        </View>
                        <CartoonButton
                          size="sm"
                          variant="white"
                          onPress={() => activePreset && inicializarCamposPreset(activePreset)}
                        >
                          ↺ Resetar
                        </CartoonButton>
                      </View>

                      <View style={styles.fieldsGrid}>
                        {(activePreset?.fields ?? []).map((f) => {
                          if (f.type === 'flag' || f.type === 'bool') {
                            const marcado = Boolean(params[f.name]);
                            return (
                              <Pressable
                                key={f.name}
                                onPress={() =>
                                  setParams((prev) => ({ ...prev, [f.name]: !prev[f.name] }))
                                }
                                style={[styles.checkCard, marcado && styles.checkCardAtivo]}
                              >
                                <View style={[styles.checkBox, marcado && styles.checkBoxAtivo]}>
                                  {marcado && <Text style={styles.checkMark}>✓</Text>}
                                </View>
                                <Text style={styles.checkLabel}>{f.label}</Text>
                              </Pressable>
                            );
                          }

                          if (f.type === 'select') {
                            return (
                              <View key={f.name} style={styles.fieldBox}>
                                <Text style={styles.fieldLabel}>{f.label}</Text>
                                <View style={styles.selectRow}>
                                  {(f.options ?? []).map((op) => {
                                    const sel = String(params[f.name] ?? '') === op.value;
                                    return (
                                      <Pressable
                                        key={op.value}
                                        onPress={() =>
                                          setParams((prev) => ({ ...prev, [f.name]: op.value }))
                                        }
                                        style={[styles.selectChip, sel && styles.selectChipAtivo]}
                                      >
                                        <Text
                                          style={[
                                            styles.selectChipTexto,
                                            sel && styles.selectChipTextoAtivo,
                                          ]}
                                        >
                                          {op.label}
                                        </Text>
                                      </Pressable>
                                    );
                                  })}
                                </View>
                              </View>
                            );
                          }

                          return (
                            <View key={f.name} style={styles.fieldBox}>
                              <Text style={styles.fieldLabel}>{f.label}</Text>
                              <TextInput
                                value={String(params[f.name] ?? '')}
                                onChangeText={(txt) =>
                                  setParams((prev) => ({ ...prev, [f.name]: txt }))
                                }
                                placeholder={f.placeholder ?? ''}
                                placeholderTextColor={theme.colors.gray}
                                keyboardType={f.type === 'number' ? 'numeric' : 'default'}
                                style={styles.input}
                              />
                            </View>
                          );
                        })}

                        <View style={styles.fieldBox}>
                          <Text style={styles.fieldLabel}>
                            {activePreset?.id === 'custom'
                              ? 'Comando / Script Python + Flags'
                              : 'Flags Extras (opcional)'}
                          </Text>
                          <TextInput
                            value={customArgs}
                            onChangeText={setCustomArgs}
                            placeholder={
                              activePreset?.id === 'custom'
                                ? 'Ex: src/extractors/sigaa/seed/get_classes.py --limit-depts 2'
                                : 'Ex: --limit 10'
                            }
                            placeholderTextColor={theme.colors.gray}
                            style={styles.input}
                          />
                        </View>
                      </View>

                      <View style={styles.cmdBar}>
                        <View style={styles.cmdPreview}>
                          <Text style={styles.cmdPreviewTexto} numberOfLines={1}>
                            {cmdPreview || '...'}
                          </Text>
                        </View>
                        <CartoonButton
                          size="md"
                          variant="secondary"
                          onPress={statusData.running ? undefined : executarAtual}
                          style={statusData.running ? { opacity: 0.45 } : undefined}
                        >
                          ▶ Executar
                        </CartoonButton>
                        <CartoonButton
                          size="md"
                          variant="danger"
                          onPress={statusData.running ? pararAtual : undefined}
                          style={!statusData.running ? { opacity: 0.45 } : undefined}
                        >
                          ■ Parar
                        </CartoonButton>
                      </View>
                    </View>

                    {/* Terminal Dinâmico & Animado */}
                    <View style={styles.terminalCard}>
                      <View style={styles.terminalHeader}>
                        <View style={styles.terminalDots}>
                          <View style={[styles.dot, { backgroundColor: theme.colors.danger }]} />
                          <View style={[styles.dot, { backgroundColor: '#FAE100' }]} />
                          <View style={[styles.dot, { backgroundColor: theme.colors.secondary }]} />
                          <Text style={styles.terminalTitulo} numberOfLines={1}>
                            {statusData.command || 'Terminal de Saída'}
                          </Text>
                        </View>
                        <View style={styles.terminalTools}>
                          <Text style={styles.terminalMeta}>{logs.length} linhas</Text>
                          <Pressable
                            onPress={() => setAutoScroll((v) => !v)}
                            style={styles.autoScrollBtn}
                          >
                            <Text style={styles.autoScrollTexto}>
                              {autoScroll ? 'Auto-scroll: ON' : 'Auto-scroll: OFF'}
                            </Text>
                          </Pressable>
                          <Pressable onPress={() => setLogs([])} style={styles.limparBtn}>
                            <Text style={styles.limparTexto}>Limpar</Text>
                          </Pressable>
                        </View>
                      </View>

                      {statusData.running && (
                        <View style={styles.progressTrack}>
                          <Animated.View style={[styles.progressBar, { left: progressLeft }]} />
                        </View>
                      )}

                      <ScrollView
                        ref={terminalScrollRef}
                        style={styles.terminalBody}
                        contentContainerStyle={styles.terminalBodyContent}
                      >
                        {logs.length === 0 ? (
                          <Text style={styles.logVazio}>
                            Aguardando execução... Selecione um passo acima e clique em ▶ Executar.
                          </Text>
                        ) : (
                          logs.map((linha, idx) => {
                            const tipo = classificarLinhaLog(linha);
                            return (
                              <View key={`${idx}-${linha.slice(0, 12)}`} style={styles.logLinhaRow}>
                                <Text style={styles.logNumero}>{String(idx + 1).padStart(3, ' ')}</Text>
                                <Text
                                  style={[
                                    styles.logTexto,
                                    tipo === 'cmd' && styles.logCmd,
                                    tipo === 'success' && styles.logSuccess,
                                    tipo === 'warn' && styles.logWarn,
                                    tipo === 'error' && styles.logError,
                                    tipo === 'info' && styles.logInfo,
                                  ]}
                                >
                                  {linha}
                                </Text>
                              </View>
                            );
                          })
                        )}
                      </ScrollView>
                    </View>
                  </>
                ) : (
                  /* Inspetor JSON */
                  <View style={styles.inspectorCard}>
                    <View style={styles.inspectorControles}>
                      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                        <View style={styles.selectRow}>
                          {arquivos.map((arq) => {
                            const sel = arq.path === arquivoSelecionado;
                            return (
                              <Pressable
                                key={arq.path}
                                onPress={() => setArquivoSelecionado(arq.path)}
                                style={[styles.selectChip, sel && styles.selectChipAtivo]}
                              >
                                <Text
                                  style={[
                                    styles.selectChipTexto,
                                    sel && styles.selectChipTextoAtivo,
                                  ]}
                                >
                                  {arq.path.replace('data/', '')} ({arq.size_kb} KB)
                                </Text>
                              </Pressable>
                            );
                          })}
                        </View>
                      </ScrollView>

                      <View style={styles.inspectorFiltrosRow}>
                        <TextInput
                          value={filtroTexto}
                          onChangeText={setFiltroTexto}
                          placeholder="Filtrar (ex: FGA0030 ou 2027.1)..."
                          placeholderTextColor={theme.colors.gray}
                          style={[styles.input, { flex: 1, minWidth: 180 }]}
                        />
                        <Pressable
                          onPress={() => setApenasMulti((v) => !v)}
                          style={[styles.checkCard, apenasMulti && styles.checkCardAtivo]}
                        >
                          <View style={[styles.checkBox, apenasMulti && styles.checkBoxAtivo]}>
                            {apenasMulti && <Text style={styles.checkMark}>✓</Text>}
                          </View>
                          <Text style={styles.checkLabel}>Múltiplos docentes</Text>
                        </Pressable>
                        <CartoonButton size="sm" variant="primary" onPress={() => carregarInspecao()}>
                          Buscar
                        </CartoonButton>
                        <View style={styles.statsPill}>
                          <Text style={styles.statsTexto}>{jsonStats}</Text>
                        </View>
                      </View>
                    </View>

                    <ScrollView style={styles.terminalBody} contentContainerStyle={styles.terminalBodyContent}>
                      <Text style={styles.logTexto}>
                        {JSON.stringify(jsonItems, null, 2)}
                      </Text>
                    </ScrollView>
                  </View>
                )}
              </View>
            </View>
          </View>
        </NotebookBackground>
        <Footer />
      </ScrollView>
    </View>
  );
}

const cursor = Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {};

const styles = StyleSheet.create({
  pagina: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scroll: {
    flex: 1,
  },
  scrollConteudo: {
    flexGrow: 1,
  },
  notebook: {
    flex: 1,
    minHeight: 720,
    paddingVertical: 28,
    paddingHorizontal: 20,
  },
  container: {
    width: '100%',
    maxWidth: 1320,
    alignSelf: 'center',
    gap: 16,
  },
  headerCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 8,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    shadowColor: theme.colors.dark,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  headerCardCompact: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  headerEsquerda: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap',
  },
  badgeAdmin: {
    backgroundColor: '#FAE100',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeAdminTexto: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.6,
  },
  headerDireita: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap',
  },
  tabsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statusGrupo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  timerBox: {
    backgroundColor: theme.colors.surface.cardWarm,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  timerTexto: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FAE100',
  },
  statusTexto: {
    fontSize: 11.5,
    fontWeight: '900',
    color: theme.colors.dark,
    letterSpacing: 0.5,
  },
  avisoOffline: {
    backgroundColor: '#FEF3C7',
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 8,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },
  avisoTitulo: {
    fontSize: 13.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  avisoTexto: {
    fontSize: 12.5,
    color: theme.colors.darkCharcoal,
  },
  monoInline: {
    fontWeight: '800',
    color: theme.colors.primary,
  },
  flowCard: {
    backgroundColor: theme.colors.surface.cardWarm,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 8,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap',
  },
  flowTitulo: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.gray,
    letterSpacing: 0.7,
  },
  flowSteps: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  flowBtn: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    ...cursor,
  },
  flowBtnAtivo: {
    backgroundColor: theme.colors.primary,
  },
  flowBtnTexto: {
    fontSize: 11.5,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  flowBtnTextoAtivo: {
    color: theme.colors.white,
  },
  flowSeta: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.gray,
  },
  layoutGrid: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 16,
  },
  layoutGridCompact: {
    flexDirection: 'column',
  },
  sidebar: {
    width: 290,
    backgroundColor: theme.colors.surface.cardWarm,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 8,
    padding: 14,
    gap: 12,
  },
  sidebarCompact: {
    width: '100%',
  },
  grupoBloco: {
    gap: 6,
  },
  grupoTitulo: {
    fontSize: 10.5,
    fontWeight: '900',
    textTransform: 'uppercase',
    color: theme.colors.gray,
    letterSpacing: 0.7,
    marginBottom: 2,
  },
  presetBtn: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 6,
    padding: 10,
    ...cursor,
  },
  presetBtnAtivo: {
    backgroundColor: theme.colors.secondary,
  },
  presetTitulo: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  presetTextoAtivo: {
    color: theme.colors.white,
  },
  presetScript: {
    fontSize: 11,
    color: theme.colors.gray,
    marginTop: 2,
  },
  presetScriptAtivo: {
    color: 'rgba(255,255,255,0.88)',
  },
  workspace: {
    flex: 1,
    width: '100%',
    gap: 16,
  },
  configCard: {
    backgroundColor: theme.colors.white,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 8,
    padding: 16,
    gap: 14,
  },
  configHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    paddingBottom: 10,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.lightGray,
    borderStyle: 'dashed',
  },
  configTitulo: {
    fontSize: 18,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  configDesc: {
    fontSize: 13,
    color: theme.colors.gray,
    marginTop: 2,
  },
  fieldsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  fieldBox: {
    minWidth: 220,
    flex: 1,
    gap: 4,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    color: theme.colors.darkCharcoal,
  },
  input: {
    backgroundColor: theme.colors.surface.cardWarm,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 5,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.dark,
  },
  checkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: theme.colors.surface.cardWarm,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 5,
    paddingHorizontal: 10,
    paddingVertical: 8,
    alignSelf: 'flex-end',
    ...cursor,
  },
  checkCardAtivo: {
    backgroundColor: '#E6F7F0',
    borderColor: theme.colors.secondary,
  },
  checkBox: {
    width: 18,
    height: 18,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 3,
    backgroundColor: theme.colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBoxAtivo: {
    backgroundColor: theme.colors.secondary,
  },
  checkMark: {
    color: theme.colors.white,
    fontSize: 11,
    fontWeight: '900',
  },
  checkLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.dark,
  },
  selectRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  selectChip: {
    backgroundColor: theme.colors.surface.cardWarm,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    ...cursor,
  },
  selectChipAtivo: {
    backgroundColor: theme.colors.primary,
  },
  selectChipTexto: {
    fontSize: 11.5,
    fontWeight: '800',
    color: theme.colors.dark,
  },
  selectChipTextoAtivo: {
    color: theme.colors.white,
  },
  cmdBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  cmdPreview: {
    flex: 1,
    minWidth: 220,
    backgroundColor: theme.colors.dark,
    borderRadius: 5,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  cmdPreviewTexto: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FAE100',
  },
  terminalCard: {
    backgroundColor: theme.colors.dark,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 8,
    overflow: 'hidden',
    minHeight: 360,
    maxHeight: 520,
  },
  terminalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.darkCharcoal,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderBottomWidth: 2,
    borderBottomColor: '#000000',
    gap: 10,
  },
  terminalDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  terminalTitulo: {
    fontSize: 11.5,
    fontWeight: '700',
    color: theme.colors.white,
    marginLeft: 6,
    flex: 1,
  },
  terminalTools: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  terminalMeta: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.lightGray,
  },
  autoScrollBtn: {
    backgroundColor: theme.colors.dark,
    borderWidth: 1,
    borderColor: theme.colors.gray,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    ...cursor,
  },
  autoScrollTexto: {
    fontSize: 10.5,
    fontWeight: '800',
    color: theme.colors.white,
  },
  limparBtn: {
    backgroundColor: theme.colors.white,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    ...cursor,
  },
  limparTexto: {
    fontSize: 10.5,
    fontWeight: '900',
    color: theme.colors.dark,
  },
  progressTrack: {
    height: 4,
    backgroundColor: '#2E2E2B',
    overflow: 'hidden',
    position: 'relative',
  },
  progressBar: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: '35%',
    backgroundColor: theme.colors.secondary,
  },
  terminalBody: {
    flex: 1,
    backgroundColor: '#141413',
  },
  terminalBodyContent: {
    padding: 14,
    gap: 3,
  },
  logVazio: {
    fontSize: 12.5,
    color: theme.colors.gray,
  },
  logLinhaRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  logNumero: {
    width: 28,
    fontSize: 11,
    color: '#6B7280',
    textAlign: 'right',
  },
  logTexto: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
    color: '#F6F6F5',
    fontFamily: Platform.OS === 'web' ? 'monospace' : undefined,
  },
  logCmd: { color: '#FAE100', fontWeight: '800' },
  logSuccess: { color: '#34D399', fontWeight: '700' },
  logWarn: { color: '#FBBF24' },
  logError: { color: '#F87171', fontWeight: '700' },
  logInfo: { color: '#93C5FD' },
  inspectorCard: {
    backgroundColor: theme.colors.dark,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 8,
    overflow: 'hidden',
    minHeight: 460,
    maxHeight: 620,
  },
  inspectorControles: {
    backgroundColor: theme.colors.white,
    padding: 12,
    gap: 10,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.dark,
  },
  inspectorFiltrosRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  statsPill: {
    backgroundColor: theme.colors.surface.cardWarm,
    borderWidth: 2,
    borderColor: theme.colors.dark,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  statsTexto: {
    fontSize: 11.5,
    fontWeight: '800',
    color: theme.colors.dark,
  },
});
