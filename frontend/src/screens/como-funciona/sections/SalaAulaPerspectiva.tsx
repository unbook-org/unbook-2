import React from 'react';
import { G, Path, Rect, Line, Ellipse } from 'react-native-svg';
import { theme } from '../../../constants/theme';

/**
 * Elementos da sala de aula (anfiteatro do ICC/UnB) desenhados em perspectiva
 * de 1 ponto de fuga, inspirados nas fotos de referência:
 * - Corredor central com degraus que alargam em direção ao observador
 * - Fileiras contínuas de bancadas de madeira clara com divisões por carteira
 * - Pés tubulares brancos alinhados à borda do corredor
 * - Silhuetas estilizadas de alunos olhando para o professor/quadro
 *
 * Coordenadas no espaço do viewBox 1440 x 850 do hero.
 * Usa os gradientes `woodTopGradient`, `woodFrontEdge`, `modestyPanelGrad`
 * e `whiteTubeGrad` definidos no <Defs> do SVG pai.
 */

const VP_X = 720;
const VP_Y = 230;
const BASE_Y = 850;

/** Projeta um x de referência (medido em y = 850) para a altura y, convergindo ao ponto de fuga. */
const projX = (xRef: number, y: number) =>
  VP_X + ((xRef - VP_X) * (y - VP_Y)) / (BASE_Y - VP_Y);

/** Escala de profundidade (0 no ponto de fuga, 1 na borda inferior). */
const depth = (y: number) => (y - VP_Y) / (BASE_Y - VP_Y);

/** Borda do corredor (lado esquerdo) medida em y = 850. */
const AISLE_REF_LEFT = 496;
const AISLE_REF_RIGHT = 1440 - AISLE_REF_LEFT;

/** Linha de fundo de cada fileira (de trás para frente) com perspectiva natural e equilibrada. */
const ROW_BACKS = [450, 488, 536, 600, 684, 792, 930];

/** Divisões entre carteiras (x de referência em y = 850), do corredor para fora. */
const DESK_REFS = [AISLE_REF_LEFT, 260, 24, -212, -448, -684, -920, -1156];

const OUTER_X = -80;
const STROKE = '#2C1E14';

interface Fileira {
  index: number;
  yBack: number;
  yTopFront: number;
  yEdge: number;
  yPanel: number;
  yNext: number;
  s: number;
}

const FILEIRAS: Fileira[] = ROW_BACKS.slice(0, -1).map((yBack, index) => {
  const yNext = ROW_BACKS[index + 1];
  const gap = yNext - yBack;
  const yTopFront = yBack + gap * 0.4;
  const yEdge = yTopFront + gap * 0.05;
  return {
    index,
    yBack,
    yTopFront,
    yEdge,
    yPanel: yEdge + gap * 0.28,
    yNext,
    s: depth(yBack),
  };
});

const f = (n: number) => n.toFixed(1);

interface AlunoSpec {
  row: number;
  seat: number;
  side: 'left' | 'right';
  shirt: string;
  hair: string;
  longHair?: boolean;
  lean?: number;
}

/** Alunos distribuídos naturalmente pelas fileiras, vistos de costas olhando para o professor. */
const ALUNOS: AlunoSpec[] = [
  // Fileira 0 (fundo)
  { row: 0, seat: 0, side: 'left', shirt: '#475569', hair: '#272725' },
  { row: 0, seat: 2, side: 'left', shirt: '#3B6E5C', hair: '#4A3728', longHair: true },
  { row: 0, seat: 1, side: 'right', shirt: '#2E4369', hair: '#272725' },
  { row: 0, seat: 3, side: 'right', shirt: '#8C5239', hair: '#3B281E', longHair: true },
  // Fileira 1
  { row: 1, seat: 1, side: 'left', shirt: '#2D3138', hair: '#3B281E', lean: 0.08 },
  { row: 1, seat: 3, side: 'left', shirt: '#64748B', hair: '#272725', longHair: true },
  { row: 1, seat: 0, side: 'right', shirt: '#3B6E5C', hair: '#272725', lean: -0.06 },
  { row: 1, seat: 2, side: 'right', shirt: '#475569', hair: '#5C4033', longHair: true },
  // Fileira 2
  { row: 2, seat: 0, side: 'left', shirt: '#2E4369', hair: '#272725', lean: 0.05 },
  { row: 2, seat: 2, side: 'left', shirt: '#7C4D3B', hair: '#3B281E', longHair: true },
  { row: 2, seat: 1, side: 'right', shirt: '#2D3138', hair: '#272725' },
  { row: 2, seat: 3, side: 'right', shirt: '#52606D', hair: '#4A3728', longHair: true },
  // Fileira 3
  { row: 3, seat: 0, side: 'left', shirt: '#364152', hair: '#272725', lean: 0.06 },
  { row: 3, seat: 2, side: 'left', shirt: '#3B6E5C', hair: '#4A3728', longHair: true },
  { row: 3, seat: 0, side: 'right', shirt: '#4B5563', hair: '#272725', lean: -0.05 },
  { row: 3, seat: 2, side: 'right', shirt: '#2E4369', hair: '#3B281E' },
  // Fileira 4
  { row: 4, seat: 0, side: 'left', shirt: '#272725', hair: '#3B281E', lean: 0.04 },
  { row: 4, seat: 1, side: 'right', shirt: '#3F5E8C', hair: '#272725', lean: -0.04 },
  // Fileira 5 (primeiro plano)
  { row: 5, seat: 0, side: 'left', shirt: '#2D3138', hair: '#272725', lean: 0.05 },
  { row: 5, seat: 0, side: 'right', shirt: '#3B526B', hair: '#4A3728', longHair: true, lean: -0.05 },
];

/** Silhueta de aluno sentado de costas olhando para o quadro/professor. */
function SilhuetaAluno({ aluno, row }: { aluno: AlunoSpec; row: Fileira }) {
  const seatMidY = (row.yTopFront + row.yNext) / 2;
  const xLeftEdge = projX(DESK_REFS[aluno.seat], seatMidY);
  const xRightEdge = projX(DESK_REFS[aluno.seat + 1], seatMidY);
  const seatW = Math.abs(xLeftEdge - xRightEdge);
  const rawCx = (xLeftEdge + xRightEdge) / 2;
  const baseCx = aluno.side === 'left' ? rawCx : 1440 - rawCx;
  const cx = baseCx + (aluno.lean ?? 0) * seatW;

  if (cx < -60 || cx > 1500) return null;

  const gap = row.yNext - row.yBack;
  const shoulderW = seatW * 0.62;
  const headR = Math.min(seatW * 0.145, gap * 0.24);
  const headCy = row.yTopFront + gap * 0.12;
  const neckY = headCy + headR * 0.78;
  const torsoBottom = row.yNext + 2;
  const sw = 1.1 + row.s * 1.4;

  // Ombros arredondados e tronco descendo até a fileira seguinte
  const torsoPath = [
    `M ${f(cx - shoulderW * 0.5)} ${f(torsoBottom)}`,
    `L ${f(cx - shoulderW * 0.46)} ${f(neckY + headR * 0.9)}`,
    `Q ${f(cx - shoulderW * 0.42)} ${f(neckY + headR * 0.1)} ${f(cx - headR * 0.55)} ${f(neckY)}`,
    `L ${f(cx + headR * 0.55)} ${f(neckY)}`,
    `Q ${f(cx + shoulderW * 0.42)} ${f(neckY + headR * 0.1)} ${f(cx + shoulderW * 0.46)} ${f(neckY + headR * 0.9)}`,
    `L ${f(cx + shoulderW * 0.5)} ${f(torsoBottom)}`,
    'Z',
  ].join(' ');

  return (
    <G>
      {/* Tronco e ombros */}
      <Path d={torsoPath} fill={aluno.shirt} stroke={STROKE} strokeWidth={f(sw)} strokeLinejoin="round" />
      {/* Pescoço discreto */}
      <Rect
        x={f(cx - headR * 0.34)}
        y={f(headCy + headR * 0.55)}
        width={f(headR * 0.68)}
        height={f(headR * 0.55)}
        rx={f(headR * 0.2)}
        fill="#D6A98A"
      />
      {/* Cabelo longo (opcional) caindo sobre os ombros */}
      {aluno.longHair && (
        <Path
          d={`M ${f(cx - headR * 1.05)} ${f(headCy)} Q ${f(cx - headR * 1.15)} ${f(neckY + headR * 1.05)} ${f(cx - headR * 0.6)} ${f(neckY + headR * 1.15)} L ${f(cx + headR * 0.6)} ${f(neckY + headR * 1.15)} Q ${f(cx + headR * 1.15)} ${f(neckY + headR * 1.05)} ${f(cx + headR * 1.05)} ${f(headCy)} Z`}
          fill={aluno.hair}
          stroke={STROKE}
          strokeWidth={f(sw * 0.85)}
        />
      )}
      {/* Cabeça vista de costas */}
      <Ellipse
        cx={f(cx)}
        cy={f(headCy)}
        rx={f(headR * 0.95)}
        ry={f(headR * 1.05)}
        fill={aluno.hair}
        stroke={STROKE}
        strokeWidth={f(sw)}
      />
      {/* Pequeno brilho sutil no topo do cabelo */}
      <Path
        d={`M ${f(cx - headR * 0.42)} ${f(headCy - headR * 0.58)} Q ${f(cx)} ${f(headCy - headR * 0.82)} ${f(cx + headR * 0.42)} ${f(headCy - headR * 0.58)}`}
        fill="none"
        stroke="#FFFFFF"
        strokeWidth={f(0.8 + row.s * 0.7)}
        strokeLinecap="round"
        opacity={0.18}
      />
    </G>
  );
}

/**
 * Uma fileira do lado esquerdo do corredor (o lado direito é espelhado).
 * Cada carteira é uma mesa individual com seu próprio tampo, painel frontal,
 * espaçamento entre mesas e par de pernas tubulares brancas.
 */
function FileiraEsquerda({ row }: { row: Fileira }) {
  const { yBack, yTopFront, yEdge, yPanel, yNext, s } = row;
  const aisleFront = projX(AISLE_REF_LEFT, yTopFront);
  const aisleNext = projX(AISLE_REF_LEFT, yNext);
  const strokeW = 1.2 + s * 1.5;
  const tubeW = 4 + s * 8.5;
  const footH = 2.2 + s * 3.5;

  // Piso claro contínuo sob toda a fileira (mesmo tom do granilite da sala)
  const pisoSobMesa = `M ${OUTER_X} ${f(yEdge)} L ${f(aisleFront)} ${f(yEdge)} L ${f(aisleNext)} ${f(yNext + 1)} L ${OUTER_X} ${f(yNext + 1)} Z`;

  return (
    <G>
      <Path d={pisoSobMesa} fill="#D8DFDB" />

      {/* Cada mesa individual da fileira com suas próprias divisórias e pernas */}
      {DESK_REFS.slice(0, -1).map((refRight, idx) => {
        const refLeft = DESK_REFS[idx + 1];

        const xBackR = projX(refRight, yBack);
        const xBackL = projX(refLeft, yBack);
        const xFrontR = projX(refRight, yTopFront);
        const xFrontL = projX(refLeft, yTopFront);

        // Descarta mesas totalmente fora da tela à esquerda
        if (xFrontR < OUTER_X - 20) return null;

        // Pequeno vão entre mesas individuais para marcar cada carteira separada
        const deskWFront = xFrontR - xFrontL;
        const gapFront = Math.max(2, deskWFront * 0.045);
        const gapBack = Math.max(1.5, (xBackR - xBackL) * 0.045);

        const bR = xBackR - gapBack * 0.5;
        const bL = xBackL + gapBack * 0.5;
        const fR = xFrontR - gapFront * 0.5;
        const fL = xFrontL + gapFront * 0.5;

        const tampo = `M ${f(bL)} ${f(yBack)} L ${f(bR)} ${f(yBack)} L ${f(fR)} ${f(yTopFront)} L ${f(fL)} ${f(yTopFront)} Z`;
        const borda = `M ${f(fL)} ${f(yTopFront)} L ${f(fR)} ${f(yTopFront)} L ${f(fR)} ${f(yEdge)} L ${f(fL)} ${f(yEdge)} Z`;
        const painel = `M ${f(fL + tubeW * 0.45)} ${f(yEdge)} L ${f(fR - tubeW * 0.45)} ${f(yEdge)} L ${f(fR - tubeW * 0.45)} ${f(yPanel)} L ${f(fL + tubeW * 0.45)} ${f(yPanel)} Z`;
        const sombra = `M ${f(fL + tubeW * 0.45)} ${f(yPanel)} L ${f(fR - tubeW * 0.45)} ${f(yPanel)} L ${f(fR - tubeW * 0.45)} ${f(yPanel + (yNext - yPanel) * 0.28)} L ${f(fL + tubeW * 0.45)} ${f(yPanel + (yNext - yPanel) * 0.28)} Z`;

        // Perna esquerda e perna direita de cada mesa individual
        const legL = fL + tubeW * 0.3;
        const legR = fR - tubeW * 0.3;
        const isAisleDesk = idx === 0;

        // Chapa metálica lateral entre as mesas (e na ponta do corredor) sem círculo
        const plateHalfBack = Math.max(1.2, tubeW * 0.28);
        const plateHalfFront = Math.max(1.8, tubeW * 0.42);
        const chapaTopo = `M ${f(xBackR - plateHalfBack)} ${f(yBack)} L ${f(xBackR + plateHalfBack)} ${f(yBack)} L ${f(xFrontR + plateHalfFront)} ${f(yTopFront)} L ${f(xFrontR - plateHalfFront)} ${f(yTopFront)} Z`;
        const chapaFrente = `M ${f(xFrontR - plateHalfFront)} ${f(yTopFront)} L ${f(xFrontR + plateHalfFront)} ${f(yTopFront)} L ${f(xFrontR + plateHalfFront)} ${f(yEdge)} L ${f(xFrontR - plateHalfFront)} ${f(yEdge)} Z`;

        return (
          <G key={`mesa-${row.index}-${idx}`}>
            {/* Sombra suave sob o painel */}
            <Path d={sombra} fill="#C4CDC8" opacity={0.75} />

            {/* Painel frontal individual de madeira */}
            <Path d={painel} fill="url(#modestyPanelGrad)" stroke={STROKE} strokeWidth={f(strokeW * 0.78)} />

            {/* Perna esquerda da mesa (vertical reta até o piso) */}
            <Line
              x1={f(legL)}
              y1={f(yEdge)}
              x2={f(legL)}
              y2={f(yNext - footH)}
              stroke={STROKE}
              strokeWidth={f(tubeW * 0.85 + strokeW * 1.5)}
              strokeLinecap="round"
            />
            <Line
              x1={f(legL)}
              y1={f(yEdge)}
              x2={f(legL)}
              y2={f(yNext - footH)}
              stroke="#EDF1F4"
              strokeWidth={f(tubeW * 0.85)}
              strokeLinecap="round"
            />
            <Rect
              x={f(legL - tubeW * 0.7)}
              y={f(yNext - footH)}
              width={f(tubeW * 1.4)}
              height={f(footH)}
              rx={f(footH / 2)}
              fill="#AEB8BE"
              stroke={STROKE}
              strokeWidth={f(strokeW * 0.65)}
            />

            {/* Perna direita da mesa (vertical reta até o piso) */}
            <Line
              x1={f(legR)}
              y1={f(isAisleDesk ? yTopFront : yEdge)}
              x2={f(legR)}
              y2={f(yNext - footH)}
              stroke={STROKE}
              strokeWidth={f(tubeW + strokeW * 1.6)}
              strokeLinecap="round"
            />
            <Line
              x1={f(legR)}
              y1={f(isAisleDesk ? yTopFront : yEdge)}
              x2={f(legR)}
              y2={f(yNext - footH)}
              stroke="#F4F6F8"
              strokeWidth={f(tubeW)}
              strokeLinecap="round"
            />
            <Line
              x1={f(legR)}
              y1={f(isAisleDesk ? yTopFront : yEdge)}
              x2={f(legR)}
              y2={f(yNext - footH)}
              stroke="#FFFFFF"
              strokeWidth={f(tubeW * 0.28)}
              strokeLinecap="round"
              opacity={0.9}
            />
            <Rect
              x={f(legR - tubeW * 0.8)}
              y={f(yNext - footH)}
              width={f(tubeW * 1.6)}
              height={f(footH)}
              rx={f(footH / 2)}
              fill="#AEB8BE"
              stroke={STROKE}
              strokeWidth={f(strokeW * 0.7)}
            />

            {/* Tampo individual de madeira clara + chanfro frontal */}
            <Path d={tampo} fill="url(#woodTopGradient)" stroke={STROKE} strokeWidth={f(strokeW)} strokeLinejoin="round" />
            <Path d={borda} fill="url(#woodFrontEdge)" stroke={STROKE} strokeWidth={f(strokeW * 0.85)} />

            {/* Chapa metálica divisória entre as mesas e na borda do corredor */}
            <Path d={chapaTopo} fill="#E6ECEF" stroke={STROKE} strokeWidth={f(strokeW * 0.7)} strokeLinejoin="round" />
            <Path d={chapaFrente} fill="#CBD5DC" stroke={STROKE} strokeWidth={f(strokeW * 0.65)} />
          </G>
        );
      })}
    </G>
  );
}

/** Degraus do corredor central (desenhar antes das bancadas). */
export function CorredorDegraus() {
  return (
    <G>
      {ROW_BACKS.slice(0, -1).map((y) => {
        const s = depth(y);
        const xl = projX(AISLE_REF_LEFT, y);
        const xr = projX(AISLE_REF_RIGHT, y);
        const tread = 5 + s * 10;
        return (
          <G key={`degrau-${y}`}>
            {/* Faixa antiderrapante cinza com moldura interna (como na foto) */}
            <Rect x={f(xl)} y={f(y)} width={f(xr - xl)} height={f(tread)} fill="#B7BFBA" />
            <Rect
              x={f(xl + tread * 1.2)}
              y={f(y + tread * 0.25)}
              width={f(xr - xl - tread * 2.4)}
              height={f(tread * 0.5)}
              fill="none"
              stroke="#7C8580"
              strokeWidth={f(0.8 + s * 1.2)}
            />
            <Line x1={f(xl)} y1={f(y)} x2={f(xr)} y2={f(y)} stroke="#5B645F" strokeWidth={f(1.5 + s * 2.5)} />
          </G>
        );
      })}
      {/* Bordas laterais do corredor */}
      <Line
        x1={f(projX(AISLE_REF_LEFT, ROW_BACKS[0]))}
        y1={ROW_BACKS[0]}
        x2={f(projX(AISLE_REF_LEFT, BASE_Y))}
        y2={BASE_Y}
        stroke="#9AA39E"
        strokeWidth="2"
      />
      <Line
        x1={f(projX(AISLE_REF_RIGHT, ROW_BACKS[0]))}
        y1={ROW_BACKS[0]}
        x2={f(projX(AISLE_REF_RIGHT, BASE_Y))}
        y2={BASE_Y}
        stroke="#9AA39E"
        strokeWidth="2"
      />
    </G>
  );
}

/** Centro de uma carteira (fileira i, carteira j a partir do corredor) no lado esquerdo. */
function centroCarteira(i: number, j: number) {
  const row = FILEIRAS[i];
  const y = (row.yBack + row.yTopFront) / 2;
  const x = (projX(DESK_REFS[j], y) + projX(DESK_REFS[j + 1], y)) / 2;
  return { x, y, s: row.s, h: row.yTopFront - row.yBack };
}

function ObjetosNaFileira({ rowIndex }: { rowIndex: number }) {
  if (rowIndex === 2) {
    const livro = centroCarteira(2, 1);
    const lW = 34 * livro.s;
    return (
      <Rect
        x={f(livro.x - lW / 2)}
        y={f(livro.y - livro.h * 0.28)}
        width={f(lW)}
        height={f(livro.h * 0.56)}
        rx="1.5"
        fill={theme.colors.warning}
        stroke={STROKE}
        strokeWidth="1.3"
      />
    );
  }

  if (rowIndex === 3) {
    const notebook = centroCarteira(3, 1);
    const nW = 68 * notebook.s;
    const nH = notebook.h * 0.58;
    return (
      <G>
        <Rect x={f(1440 - notebook.x - nW / 2)} y={f(notebook.y - nH * 1.05)} width={f(nW)} height={f(nH)} rx="2" fill="#475569" stroke={STROKE} strokeWidth="1.6" />
        <Rect x={f(1440 - notebook.x - nW / 2 - 3)} y={f(notebook.y - nH * 0.1)} width={f(nW + 6)} height={f(nH * 0.35)} rx="1.5" fill="#94A3B8" stroke={STROKE} strokeWidth="1.4" />
      </G>
    );
  }

  if (rowIndex === 4) {
    const caderno = centroCarteira(4, 1);
    const mochila = centroCarteira(4, 2);
    const folhas = centroCarteira(4, 0);
    const garrafa = centroCarteira(4, 0);
    const cW = 58 * caderno.s;
    const cH = caderno.h * 0.52;
    const mW = 48 * mochila.s;
    const mH = mochila.h * 1.05;
    return (
      <G>
        {/* Caderno aberto (esquerda) */}
        <Rect x={f(caderno.x - cW / 2)} y={f(caderno.y - cH / 2)} width={f(cW)} height={f(cH)} rx="2" fill={theme.colors.white} stroke={STROKE} strokeWidth="1.6" />
        <Line x1={f(caderno.x)} y1={f(caderno.y - cH / 2)} x2={f(caderno.x)} y2={f(caderno.y + cH / 2)} stroke="#94A3B8" strokeWidth="1.3" />
        <Line x1={f(caderno.x - cW * 0.4)} y1={f(caderno.y - cH * 0.1)} x2={f(caderno.x - cW * 0.1)} y2={f(caderno.y - cH * 0.1)} stroke={theme.colors.primary} strokeWidth="1.3" />
        <Line x1={f(caderno.x + cW * 0.1)} y1={f(caderno.y + cH * 0.15)} x2={f(caderno.x + cW * 0.38)} y2={f(caderno.y + cH * 0.15)} stroke="#94A3B8" strokeWidth="1.3" />

        {/* Mochila apoiada na bancada (esquerda) */}
        <Rect x={f(mochila.x - mW / 2)} y={f(mochila.y - mH * 0.72)} width={f(mW)} height={f(mH)} rx={f(mW * 0.22)} fill={theme.colors.dark} stroke={STROKE} strokeWidth="2" />
        <Rect x={f(mochila.x - mW * 0.3)} y={f(mochila.y - mH * 0.18)} width={f(mW * 0.6)} height={f(mH * 0.34)} rx="3" fill={theme.colors.primary} stroke={STROKE} strokeWidth="1.4" />

        {/* Folhas e garrafinha (direita) */}
        <Rect x={f(1440 - folhas.x - cW * 0.65)} y={f(folhas.y - cH / 2)} width={f(cW * 0.75)} height={f(cH)} rx="2" fill={theme.colors.cream} stroke={STROKE} strokeWidth="1.6" />
        <Rect x={f(1440 - garrafa.x + cW * 0.22)} y={f(garrafa.y - garrafa.h * 0.85)} width="13" height={f(garrafa.h * 1.05)} rx="4" fill={theme.colors.secondary} stroke={STROKE} strokeWidth="1.6" />
        <Rect x={f(1440 - garrafa.x + cW * 0.22 + 2.5)} y={f(garrafa.y - garrafa.h * 0.85 - 5)} width="8" height="5" rx="1.5" fill={theme.colors.dark} />
      </G>
    );
  }

  return null;
}

/** Fileiras de bancadas dos dois lados do corredor, objetos e silhuetas de alunos em ordem de profundidade. */
export function BancadasPerspectiva() {
  return (
    <G>
      {FILEIRAS.map((row) => {
        const alunosDaFileira = ALUNOS.filter((a) => a.row === row.index);
        return (
          <G key={`fileira-${row.yBack}`}>
            <FileiraEsquerda row={row} />
            <G transform="translate(1440, 0) scale(-1, 1)">
              <FileiraEsquerda row={row} />
            </G>
            <ObjetosNaFileira rowIndex={row.index} />
            {alunosDaFileira.map((aluno) => (
              <SilhuetaAluno
                key={`aluno-${aluno.row}-${aluno.side}-${aluno.seat}`}
                aluno={aluno}
                row={row}
              />
            ))}
          </G>
        );
      })}
    </G>
  );
}
