import React from 'react';
import type { PieceType } from '../types/game';

interface PieceMoveDiagramProps {
  type: PieceType;
  size?: number;
}

type CellMark = 'origin' | 'move' | 'capture' | 'both' | 'dash' | 'ranged' | 'empty';

function buildGrid(type: PieceType): { cells: CellMark[][]; gridSize: number } {
  const isRange6 = type === 'heavy_crossbowman';
  const isRange5 = type === 'arquebusier';
  const isRange4 =
    type === 'crossbowman' ||
    type === 'slinger' ||
    type === 'ranger' ||
    type === 'arcane_archer' ||
    type === 'adventurer' ||
    type === 'chariot' ||
    type === 'griffon' ||
    type === 'mortar';
  const gridSize = isRange6 ? 13 : isRange5 ? 11 : isRange4 ? 9 : 7;
  const cells: CellMark[][] = Array.from({ length: gridSize }, () =>
    Array<CellMark>(gridSize).fill('empty')
  );
  const or = isRange6
    ? 6
    : isRange5
      ? 5
      : isRange4
        ? 4
        : type === 'stormtrooper' || type === 'light_infantry' || type === 'lance'
          ? 5
          : type === 'halberdier' || type === 'spearman' || type === 'pikeman'
            ? 4
            : 3;
  const oc = isRange6 ? 6 : isRange5 ? 5 : isRange4 ? 4 : 3;

  const set = (r: number, c: number, m: CellMark) => {
    if (r >= 0 && r < gridSize && c >= 0 && c < gridSize && !(r === or && c === oc)) {
      cells[r][c] = m;
    }
  };
  const slide = (dirs: [number, number][], max: number, mark: CellMark = 'both') => {
    for (const [dr, dc] of dirs) {
      for (let s = 1; s <= max; s++) set(or + dr * s, oc + dc * s, mark);
    }
  };
  const markRangedRing = (radius: number) => {
    for (let dr = -radius; dr <= radius; dr++) {
      for (let dc = -radius; dc <= radius; dc++) {
        if (dr === 0 && dc === 0) continue;
        const r = or + dr;
        const c = oc + dc;
        if (r >= 0 && r < gridSize && c >= 0 && c < gridSize && cells[r][c] === 'empty') {
          cells[r][c] = 'ranged';
        }
      }
    }
  };

  cells[or][oc] = 'origin';

  switch (type) {
    case 'militia':
      set(or - 1, oc, 'move');
      set(or - 1, oc - 1, 'capture');
      set(or - 1, oc + 1, 'capture');
      break;
    case 'recruit':
    case 'pawn':
    case 'shieldbearer':
    case 'medic':
    case 'trapper':
    case 'caravaneer':
    case 'elemental_pawn':
    case 'stone_pawn':
    case 'iron_pawn':
      set(or - 1, oc, 'move');
      set(or - 2, oc, 'dash');
      set(or - 1, oc - 1, 'capture');
      set(or - 1, oc + 1, 'capture');
      break;
    case 'adventurer':
      markRangedRing(4);
      slide([[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]], 1);
      break;
    case 'builder':
      set(or - 1, oc, 'move');
      set(or - 2, oc, 'dash');
      break;
    case 'thief':
      set(or - 1, oc, 'move');
      set(or - 2, oc, 'dash');
      set(or - 1, oc - 1, 'capture');
      set(or - 1, oc + 1, 'capture');
      set(or + 1, oc, 'dash');
      break;
    case 'legionary':
    case 'fire_thrower':
      markRangedRing(2);
      set(or - 1, oc, 'move');
      set(or - 2, oc, 'dash');
      set(or - 1, oc - 1, 'capture');
      set(or - 1, oc + 1, 'capture');
      break;
    case 'archer':
    case 'cossack_plastun':
      markRangedRing(3);
      set(or - 1, oc, 'move');
      set(or - 2, oc, 'dash');
      set(or - 1, oc - 1, 'capture');
      set(or - 1, oc + 1, 'capture');
      break;
    case 'slinger':
    case 'crossbowman':
    case 'ranger':
    case 'arcane_archer':
      markRangedRing(4);
      set(or - 1, oc, 'move');
      set(or - 2, oc, 'dash');
      set(or - 1, oc - 1, 'capture');
      set(or - 1, oc + 1, 'capture');
      break;
    case 'arquebusier':
      markRangedRing(5);
      set(or - 1, oc, 'move');
      set(or - 2, oc, 'dash');
      set(or - 1, oc - 1, 'capture');
      set(or - 1, oc + 1, 'capture');
      break;
    case 'heavy_crossbowman':
      markRangedRing(6);
      set(or - 1, oc, 'move');
      set(or - 2, oc, 'dash');
      set(or - 1, oc - 1, 'capture');
      set(or - 1, oc + 1, 'capture');
      break;
    case 'pikeman':
      set(or - 1, oc, 'both');
      set(or - 2, oc, 'capture');
      break;
    case 'skeleton':
      set(or - 1, oc, 'both');
      set(or + 1, oc, 'move');
      break;
    case 'swordsman':
      set(or - 1, oc, 'both');
      set(or - 2, oc, 'dash');
      break;
    case 'spearman':
      set(or - 1, oc, 'move');
      set(or - 2, oc, 'capture');
      break;
    case 'lance':
      slide([[-1, 0]], 5);
      break;
    case 'shogi_knight':
      set(or - 2, oc - 1, 'both');
      set(or - 2, oc + 1, 'both');
      break;
    case 'xiangqi_soldier':
      set(or - 1, oc, 'both');
      set(or, oc - 1, 'dash');
      set(or, oc + 1, 'dash');
      break;
    case 'soldier':
    case 'doppelsoeldner':
    case 'berserker':
      set(or - 1, oc, 'both');
      set(or - 2, oc, 'dash');
      set(or - 1, oc - 1, 'capture');
      set(or - 1, oc + 1, 'capture');
      break;
    case 'light_infantry':
      set(or - 1, oc, 'move');
      set(or - 2, oc, 'dash');
      set(or - 3, oc, 'dash');
      set(or - 1, oc - 1, 'capture');
      set(or - 1, oc + 1, 'capture');
      break;
    case 'stormtrooper':
      set(or - 1, oc, 'move');
      set(or - 2, oc, 'dash');
      set(or - 3, oc, 'dash');
      set(or - 4, oc, 'dash');
      set(or - 1, oc - 1, 'capture');
      set(or - 1, oc + 1, 'capture');
      break;
    case 'halberdier':
      set(or - 1, oc, 'move');
      set(or - 2, oc - 1, 'capture');
      set(or - 2, oc, 'capture');
      set(or - 2, oc + 1, 'capture');
      break;
    case 'alfil':
    case 'xiangqi_elephant':
      for (const [dr, dc] of [[-2, -2], [-2, 2], [2, -2], [2, 2]]) set(or + dr, oc + dc, 'both');
      break;
    case 'advisor':
      slide([[-1, -1], [-1, 1], [1, -1], [1, 1]], 1);
      set(or - 2, oc, 'dash');
      break;
    case 'jester':
      slide([[-1, 0], [1, 0], [0, -1], [0, 1]], 1);
      set(or - 2, oc, 'dash');
      break;
    case 'vizier':
    case 'general':
      slide([[-1, 0], [1, 0], [0, -1], [0, 1]], 1);
      break;
    case 'silver_general':
      slide([[-1, 0], [-1, -1], [-1, 1], [1, -1], [1, 1]], 1);
      break;
    case 'gold_general':
      slide([[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1]], 1);
      break;
    case 'philosopher':
      slide([[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]], 1);
      set(or + 2, oc, 'dash');
      break;
    case 'guard':
    case 'cleric':
    case 'mann':
    case 'prince':
    case 'archmage':
    case 'alchemist':
    case 'king':
    case 'necromancer':
    case 'elementalist':
    case 'illusionist':
    case 'mage':
    case 'warlock':
    case 'ward_mage':
    case 'sculptor':
    case 'telepath':
    case 'pyromancer':
    case 'storm_mage':
    case 'druid':
    case 'spellbreaker':
    case 'rift_mage':
    case 'chronomancer':
    case 'geomancer':
    case 'blood_mage':
    case 'inquisitor':
    case 'merchant':
    case 'digger':
    case 'engineer':
      slide([[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]], 1);
      break;
    case 'knight':
    case 'xiangqi_horse':
      for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
        set(or + dr, oc + dc, 'both');
      }
      break;
    case 'cannon':
      slide([[-1, 0], [1, 0], [0, -1], [0, 1]], 2, 'move');
      set(or - 3, oc, 'capture');
      set(or + 3, oc, 'capture');
      set(or, oc - 3, 'capture');
      set(or, oc + 3, 'capture');
      break;
    case 'dragon_horse':
      slide([[-1, -1], [-1, 1], [1, -1], [1, 1]], 6);
      slide([[-1, 0], [1, 0], [0, -1], [0, 1]], 1);
      break;
    case 'dragon_king':
      slide([[-1, 0], [1, 0], [0, -1], [0, 1]], 6);
      slide([[-1, -1], [-1, 1], [1, -1], [1, 1]], 1);
      break;
    case 'bishop':
      slide([[-1, -1], [-1, 1], [1, -1], [1, 1]], 6);
      break;
    case 'rook':
      slide([[-1, 0], [1, 0], [0, -1], [0, 1]], 6);
      break;
    case 'paladin':
      slide([[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]], 3);
      break;
    case 'queen':
      slide([[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]], 6);
      break;
    case 'skirmisher':
      set(or - 1, oc - 1, 'move');
      set(or - 1, oc + 1, 'move');
      set(or - 2, oc - 2, 'dash');
      set(or - 2, oc + 2, 'dash');
      set(or - 1, oc, 'capture');
      break;
    case 'grenadier':
      slide([[-1, 0], [1, 0], [0, -1], [0, 1]], 1, 'move');
      slide([[-1, -1], [-1, 1], [1, -1], [1, 1]], 1, 'capture');
      break;
    case 'dragoon':
      slide([[-1, 0], [1, 0], [0, -1], [0, 1]], 1, 'move');
      slide([[-1, -1], [-1, 1], [1, -1], [1, 1]], 1, 'capture');
      for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
        set(or + dr, oc + dc, 'both');
      }
      break;
    case 'camel_rider':
      for (const [dr, dc] of [[-3, -1], [-3, 1], [-1, -3], [-1, 3], [1, -3], [1, 3], [3, -1], [3, 1]]) {
        set(or + dr, oc + dc, 'both');
      }
      break;
    case 'jaeger_rider':
      for (const [dr, dc] of [[-3, -2], [-3, 2], [-2, -3], [-2, 3], [2, -3], [2, 3], [3, -2], [3, 2]]) {
        set(or + dr, oc + dc, 'both');
      }
      break;
    case 'nightrider':
      for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
        set(or + dr, oc + dc, 'both');
        set(or + dr * 2, oc + dc * 2, 'dash');
        set(or + dr * 3, oc + dc * 3, 'dash');
      }
      break;
    case 'mameluke':
      for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
        set(or + dr, oc + dc, 'both');
        for (const [dr2, dc2] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
          const nr = or + dr + dr2;
          const nc = oc + dc + dc2;
          if (nr >= 0 && nr < gridSize && nc >= 0 && nc < gridSize && cells[nr][nc] === 'empty') {
            set(nr, nc, 'dash');
          }
        }
      }
      break;
    case 'foot_guard':
      slide([[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]], 2);
      break;
    case 'marshal':
      slide([[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]], 6, 'move');
      slide([[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]], 1, 'both');
      break;
    case 'archbishop':
      slide([[-1, -1], [-1, 1], [1, -1], [1, 1]], 6);
      for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
        set(or + dr, oc + dc, 'both');
      }
      break;
    case 'chancellor':
      slide([[-1, 0], [1, 0], [0, -1], [0, 1]], 6);
      for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
        set(or + dr, oc + dc, 'both');
      }
      break;
    case 'amazon':
      slide([[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]], 6);
      for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
        set(or + dr, oc + dc, 'both');
      }
      break;
    case 'illusory_queen':
      slide([[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]], 6, 'move');
      break;
    case 'chariot':
      slide([[-1, 0], [1, 0], [0, -1], [0, 1]], 4);
      slide([[-1, -1], [-1, 1], [1, -1], [1, 1]], 1);
      break;
    case 'griffon':
      slide([[-1, -1], [-1, 1], [1, -1], [1, 1]], 1);
      for (const [dr, dc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
        const sr = or + dr;
        const sc = oc + dc;
        for (let s = 1; s <= 3; s++) {
          set(sr + dr * s, sc, 'dash');
          set(sr, sc + dc * s, 'dash');
        }
      }
      break;
    case 'siege_golem':
      slide([[-1, 0], [1, 0], [0, -1], [0, 1]], 2);
      slide([[-1, -1], [-1, 1], [1, -1], [1, 1]], 1);
      break;
    case 'executioner':
      slide([[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]], 2);
      break;
    case 'shadow_assassin':
      for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
        set(or + dr, oc + dc, 'both');
      }
      slide([[-1, -1], [-1, 1], [1, -1], [1, 1]], 1);
      break;
    case 'mortar':
      slide([[-1, 0], [1, 0], [0, -1], [0, 1]], 1, 'move');
      for (let dr = -4; dr <= 4; dr++) {
        for (let dc = -4; dc <= 4; dc++) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc));
          if (dist >= 3 && dist <= 4) {
            set(or + dr, oc + dc, 'ranged');
          }
        }
      }
      break;
    case 'battering_ram':
      slide([[-1, 0], [1, 0], [0, -1], [0, 1]], 3);
      break;
    case 'banner_bearer':
    case 'hornblower':
      slide([[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]], 1);
      break;
  }

  return { cells, gridSize };
}

export const PieceMoveDiagram: React.FC<PieceMoveDiagramProps> = ({ type, size = 76 }) => {
  const { cells, gridSize } = buildGrid(type);
  const step = 10;
  const total = gridSize * step;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${total} ${total}`}
      className="shrink-0 rounded-sm border border-[#3B3228]"
      aria-label="Схема руху та удару"
    >
      {cells.map((row, r) =>
        row.map((mark, c) => {
          const isLight = (r + c) % 2 === 0;
          const x = c * step;
          const y = r * step;
          return (
            <g key={`${r}-${c}`}>
              <rect x={x} y={y} width={step} height={step} fill={isLight ? '#4A3F33' : '#2D251E'} />
              {mark === 'origin' && (
                <circle cx={x + 5} cy={y + 5} r={3} fill="#F3E7CE" stroke="#18120D" strokeWidth={0.9} />
              )}
              {mark === 'move' && <circle cx={x + 5} cy={y + 5} r={2} fill="#DFC082" />}
              {mark === 'dash' && (
                <circle cx={x + 5} cy={y + 5} r={1.8} fill="none" stroke="#DFC082" strokeWidth={1.1} />
              )}
              {mark === 'both' && <circle cx={x + 5} cy={y + 5} r={2.2} fill="#C99D4B" />}
              {mark === 'ranged' && (
                <circle cx={x + 5} cy={y + 5} r={1.5} fill="none" stroke="#7BC6E8" strokeWidth={1} />
              )}
              {mark === 'capture' && (
                <path
                  d={`M ${x + 5} ${y + 2.2} L ${x + 7.8} ${y + 5} L ${x + 5} ${y + 7.8} L ${x + 2.2} ${y + 5} Z`}
                  fill="#D65252"
                />
              )}
            </g>
          );
        })
      )}
    </svg>
  );
};
