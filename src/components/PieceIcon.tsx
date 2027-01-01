import React, { useId } from 'react';
import type { PieceType, Side } from '../types/game';

interface PieceIconProps {
  type: PieceType;
  side?: Side;
  className?: string;
  size?: number;
}

export const PieceIcon: React.FC<PieceIconProps> = React.memo(
  ({ type, side = 'player', className = '', size }) => {
    const rawId = useId();
    const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
    const isPlayer = side === 'player';

    const bodyGradId = `vb-${uid}`;
    const baseGradId = `vp-${uid}`;
    const faceGradId = `vf-${uid}`;
    const hairGradId = `vh-${uid}`;
    const accentGradId = `va-${uid}`;
    const healGradId = `vl-${uid}`;
    const magicGradId = `vm-${uid}`;
    const sheenGradId = `vs-${uid}`;

    const stroke = isPlayer ? '#1D140C' : '#DFB868';
    const carveLine = isPlayer ? '#46321F' : '#E6C275';
    const eyeFill = isPlayer ? '#1B120B' : '#F3D68A';
    const eyeWhite = isPlayer ? '#FFFDF8' : '#2C231C';
    const specularColor = isPlayer ? 'rgba(255, 253, 245, 0.68)' : 'rgba(246, 223, 170, 0.25)';
    const deepShadowColor = isPlayer ? 'rgba(72, 50, 26, 0.30)' : 'rgba(0, 0, 0, 0.50)';

    const bodyFill = `url(#${bodyGradId})`;
    const baseFill = `url(#${baseGradId})`;
    const faceFill = `url(#${faceGradId})`;
    const hairFill = `url(#${hairGradId})`;
    const accentFill = `url(#${accentGradId})`;
    const healFill = `url(#${healGradId})`;
    const magicFill = `url(#${magicGradId})`;
    const sheenFill = `url(#${sheenGradId})`;

    const outline = {
      stroke,
      strokeWidth: isPlayer ? 1.3 : 1.2,
      strokeLinecap: 'round' as const,
      strokeLinejoin: 'round' as const,
    };

    const carve = {
      fill: 'none',
      stroke: carveLine,
      strokeWidth: 1.05,
      strokeLinecap: 'round' as const,
      strokeLinejoin: 'round' as const,
    };

    // Carved Norse turned-bone / bog-oak plinth
    const renderPedestal = (compact = false) => {
      if (compact) {
        return (
          <g>
            <ellipse cx="22.5" cy="41.6" rx="13.5" ry="2" fill="rgba(0,0,0,0.36)" />
            <path
              d="M11 38.2 C11 36.8 34 36.8 34 38.2 L34.6 40.5 C27.5 41.8 17.5 41.8 10.4 40.5 Z"
              fill={baseFill}
              {...outline}
            />
            <path
              d="M12.8 35.6 C16 34.4 29 34.4 32.2 35.6 L33.4 38 C26.8 39.1 18.2 39.1 11.6 38 Z"
              fill={bodyFill}
              {...outline}
            />
          </g>
        );
      }
      return (
        <g>
          <ellipse cx="22.5" cy="41.8" rx="15.2" ry="2.2" fill="rgba(0,0,0,0.38)" />
          <path
            d="M9.5 38.2 C9.5 36.7 35.5 36.7 35.5 38.2 L36.2 40.6 C28 42 17 42 8.8 40.6 Z"
            fill={baseFill}
            {...outline}
          />
          <path
            d="M11.6 35.2 C15 33.9 30 33.9 33.4 35.2 L34.8 38 C27.5 39.3 17.5 39.3 10.2 38 Z"
            fill={bodyFill}
            {...outline}
          />
          <path d="M14 37.2 L16 36.4 L18 37.2 M27 37.2 L29 36.4 L31 37.2" {...carve} opacity={0.75} />
        </g>
      );
    };

    // Expressive carved Norse eyes + stern brow
    const renderEyes = (cx: number, y: number, spread = 3.1, fierce = true) => (
      <g>
        <ellipse cx={cx - spread} cy={y} rx="1.45" ry="1.05" fill={eyeWhite} stroke={carveLine} strokeWidth={0.65} />
        <ellipse cx={cx + spread} cy={y} rx="1.45" ry="1.05" fill={eyeWhite} stroke={carveLine} strokeWidth={0.65} />
        <circle cx={cx - spread} cy={y} r="0.82" fill={eyeFill} />
        <circle cx={cx + spread} cy={y} r="0.82" fill={eyeFill} />
        {fierce ? (
          <path
            d={`M${cx - spread - 1.7} ${y - 1.8} L${cx - 0.8} ${y - 1.1} M${cx + spread + 1.7} ${y - 1.8} L${cx + 0.8} ${y - 1.1}`}
            stroke={carveLine}
            strokeWidth={1.1}
            strokeLinecap="round"
          />
        ) : (
          <path
            d={`M${cx - spread - 1.6} ${y - 1.5} Q${cx - spread} ${y - 2.1} ${cx - 0.8} ${y - 1.4} M${cx + 0.8} ${y - 1.4} Q${cx + spread} ${y - 2.1} ${cx + spread + 1.6} ${y - 1.5}`}
            fill="none"
            stroke={carveLine}
            strokeWidth={1.0}
            strokeLinecap="round"
          />
        )}
      </g>
    );

    return (
      <svg
        viewBox="0 0 45 45"
        width={size}
        height={size}
        className={`select-none shrink-0 ${className}`}
        aria-hidden="true"
      >
        <defs>
          {/* Main carved ivory / bog-oak body gradient */}
          <linearGradient id={bodyGradId} x1="12%" y1="6%" x2="90%" y2="88%">
            {isPlayer ? (
              <>
                <stop offset="0%" stopColor="#FFFDF7" />
                <stop offset="30%" stopColor="#F1DFBD" />
                <stop offset="72%" stopColor="#CFAF7B" />
                <stop offset="100%" stopColor="#977544" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#655649" />
                <stop offset="28%" stopColor="#382F27" />
                <stop offset="70%" stopColor="#1C1612" />
                <stop offset="100%" stopColor="#0B0807" />
              </>
            )}
          </linearGradient>

          {/* Steel / Bronze / Base plinth gradient */}
          <linearGradient id={baseGradId} x1="10%" y1="0%" x2="90%" y2="100%">
            {isPlayer ? (
              <>
                <stop offset="0%" stopColor="#E6CFA7" />
                <stop offset="48%" stopColor="#C29E68" />
                <stop offset="100%" stopColor="#7E5E33" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#4D4036" />
                <stop offset="50%" stopColor="#251E19" />
                <stop offset="100%" stopColor="#090706" />
              </>
            )}
          </linearGradient>

          {/* Sculpted face / helmet dome radial gradient */}
          <radialGradient id={faceGradId} cx="35%" cy="30%" r="68%">
            {isPlayer ? (
              <>
                <stop offset="0%" stopColor="#FFFDF9" />
                <stop offset="45%" stopColor="#F3E1BF" />
                <stop offset="85%" stopColor="#CCA872" />
                <stop offset="100%" stopColor="#9A7643" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#766556" />
                <stop offset="45%" stopColor="#3E332B" />
                <stop offset="85%" stopColor="#1A1410" />
                <stop offset="100%" stopColor="#0B0807" />
              </>
            )}
          </radialGradient>

          {/* Carved beard / fur mantle gradient */}
          <linearGradient id={hairGradId} x1="15%" y1="0%" x2="85%" y2="100%">
            {isPlayer ? (
              <>
                <stop offset="0%" stopColor="#E5C898" />
                <stop offset="50%" stopColor="#C59C62" />
                <stop offset="100%" stopColor="#856132" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#594A3E" />
                <stop offset="50%" stopColor="#2C231D" />
                <stop offset="100%" stopColor="#120E0B" />
              </>
            )}
          </linearGradient>

          {/* Norse gold / crimson-amber accent */}
          <linearGradient id={accentGradId} x1="15%" y1="10%" x2="85%" y2="90%">
            {isPlayer ? (
              <>
                <stop offset="0%" stopColor="#FBE4A8" />
                <stop offset="50%" stopColor="#C8933A" />
                <stop offset="100%" stopColor="#7D561B" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#EA7E74" />
                <stop offset="55%" stopColor="#9D342C" />
                <stop offset="100%" stopColor="#561511" />
              </>
            )}
          </linearGradient>

          {/* Healer emerald rune */}
          <linearGradient id={healGradId} x1="15%" y1="10%" x2="85%" y2="90%">
            {isPlayer ? (
              <>
                <stop offset="0%" stopColor="#5EC18E" />
                <stop offset="55%" stopColor="#2D7E55" />
                <stop offset="100%" stopColor="#164A30" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#84E2B2" />
                <stop offset="55%" stopColor="#399768" />
                <stop offset="100%" stopColor="#1C5A3B" />
              </>
            )}
          </linearGradient>

          {/* Arcane ice-rune / eldritch violet accent */}
          <linearGradient id={magicGradId} x1="15%" y1="10%" x2="85%" y2="90%">
            {isPlayer ? (
              <>
                <stop offset="0%" stopColor="#B8F0FF" />
                <stop offset="55%" stopColor="#4F9AD0" />
                <stop offset="100%" stopColor="#234C7C" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#F0A5F2" />
                <stop offset="55%" stopColor="#9D3FA8" />
                <stop offset="100%" stopColor="#4C1557" />
              </>
            )}
          </linearGradient>

          <linearGradient id={sheenGradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={specularColor} />
            <stop offset="100%" stopColor="rgba(255,255,255,0)" />
          </linearGradient>
        </defs>

        {/* 1. MILITIA (Ополченець): Bearded Bondi Freeman with fur cap & pitchfork */}
        {type === 'militia' && (
          <g>
            {/* Pitchfork */}
            <path d="M34 9.5 L34 36.5" stroke={stroke} strokeWidth={1.9} strokeLinecap="round" />
            <path
              d="M31 7.2 L31 12.8 C31 14.5 37 14.5 37 12.8 L37 7.2 M34 6.2 L34 14"
              fill="none"
              stroke={stroke}
              strokeWidth={1.45}
              strokeLinecap="round"
            />
            {renderPedestal(true)}
            {/* Tunic */}
            <path d="M13 35.4 C13.8 29 15.5 25.5 20.5 25.5 C25.5 25.5 27.2 29 28 35.4 Z" fill={bodyFill} {...outline} />
            <path d="M14.8 34.4 C15.4 29.8 16.5 27 18.5 26.5 L20 26.5 C18.5 28.5 17.8 31.2 17.5 34.4 Z" fill={sheenFill} />
            {/* Face & Nose */}
            <path d="M14.5 16.5 C14.5 12 26.5 12 26.5 16.5 L26.5 22.8 C26.5 26.5 14.5 26.5 14.5 22.8 Z" fill={faceFill} {...outline} />
            {renderEyes(20.5, 18.2, 2.7, false)}
            {/* Thick Norse Mustache & Beard */}
            <path
              d="M14.6 21.5 C16.5 20.5 19.2 20.8 20.5 22 C21.8 20.8 24.5 20.5 26.4 21.5 C26.8 26.2 24 29.8 20.5 30.2 C17 29.8 14.2 26.2 14.6 21.5 Z"
              fill={hairFill}
              {...outline}
            />
            <path d="M18.2 24.8 L18.2 28.2 M20.5 24.5 L20.5 29 M22.8 24.8 L22.8 28.2" {...carve} />
            {/* Peasant Fur Cap */}
            <path d="M13.5 16.5 C13.8 10.5 27.2 10.5 27.5 16.5 C24 15.2 17 15.2 13.5 16.5 Z" fill={baseFill} {...outline} />
          </g>
        )}

        {/* 2. PAWN (Пішак): Carved Lewis-style Viking Hirdman with Spangenhelm & Full Beard */}
        {type === 'pawn' && (
          <g>
            {renderPedestal()}
            {/* Fur-trimmed tunic */}
            <path d="M12.5 35 C13.5 28.5 16 25.2 22.5 25.2 C29 25.2 31.5 28.5 32.5 35 Z" fill={bodyFill} {...outline} />
            <path d="M14.5 34 C15.4 29 17 26.5 19.2 26 L21 26 C19.5 28 18.6 31 18 34 Z" fill={sheenFill} />
            {/* Face */}
            <path d="M15.8 15.5 L29.2 15.5 L29.2 23.2 C29.2 27 15.8 27 15.8 23.2 Z" fill={faceFill} {...outline} />
            {renderEyes(22.5, 18.4, 3.0, true)}
            {/* Nasal guard */}
            <path d="M22.5 15 L22.5 20.5" stroke={stroke} strokeWidth={1.6} strokeLinecap="round" />
            {/* Full Carved Beard */}
            <path
              d="M15.5 21.8 C17.8 20.5 21 21 22.5 22.2 C24 21 27.2 20.5 29.5 21.8 C29.5 27.2 26.2 31.4 22.5 32 C18.8 31.4 15.5 27.2 15.5 21.8 Z"
              fill={hairFill}
              {...outline}
            />
            <path d="M19.5 25.2 L19.5 29.5 M22.5 25 L22.5 30.8 M25.5 25.2 L25.5 29.5" {...carve} />
            {/* Conical Spangenhelm */}
            <path d="M14.5 15.8 C15 9.2 22.5 6.8 22.5 6.8 C22.5 6.8 30 9.2 30.5 15.8 Z" fill={baseFill} {...outline} />
            <path d="M22.5 7 L22.5 15.6" {...carve} />
          </g>
        )}

        {/* 3. SWORDSMAN (Мечник): Fierce Norse Warrior with Spectacle Helm & Ulfberht Broadsword */}
        {type === 'swordsman' && (
          <g>
            {renderPedestal()}
            {/* Tunic & Shoulders */}
            <path d="M12.2 35 C13.2 28.5 15.8 25 22.5 25 C29.2 25 31.8 28.5 32.8 35 Z" fill={bodyFill} {...outline} />
            {/* Face & Beard */}
            <path d="M16 14.8 L29 14.8 L29 22.5 L16 22.5 Z" fill={faceFill} {...outline} />
            {renderEyes(22.5, 17.5, 2.9, true)}
            <path
              d="M15.8 20.5 C18.5 19.6 26.5 19.6 29.2 20.5 C28.8 25.5 25.8 29 22.5 29.6 C19.2 29 16.2 25.5 15.8 20.5 Z"
              fill={hairFill}
              {...outline}
            />
            {/* Gjermundbu Dome */}
            <path d="M15 15.2 C15.2 9.5 29.8 9.5 30 15.2 Z" fill={baseFill} {...outline} />
            {/* Upright 3D Beveled Broadsword in front */}
            <path d="M16.5 29.5 L28.5 29.5 L27.5 31.8 L17.5 31.8 Z" fill={accentFill} {...outline} />
            <circle cx="22.5" cy="34.2" r="1.8" fill={accentFill} {...outline} />
            <path d="M22.5 18.8 L24.6 22.2 L24.3 29.5 L20.7 29.5 L20.4 22.2 Z" fill={bodyFill} {...outline} />
            <path d="M22.5 18.8 L24.6 22.2 L24.3 29.5 L22.5 29.5 Z" fill={deepShadowColor} />
          </g>
        )}

        {/* 4. SPEARMAN (Списник): Grim Spear-Thane with Winged Gungnir Pike */}
        {type === 'spearman' && (
          <g>
            {/* Long Winged Spear on right */}
            <path d="M34 14.5 L34 36.5" stroke={stroke} strokeWidth={2} strokeLinecap="round" />
            <path d="M34 4.2 L37.2 12 L34 15.2 L30.8 12 Z" fill={faceFill} {...outline} />
            <path d="M34 4.2 L37.2 12 L34 15.2 Z" fill={deepShadowColor} />
            <path d="M31 15 L37 15" stroke={stroke} strokeWidth={1.5} strokeLinecap="round" />
            {renderPedestal()}
            {/* Body */}
            <path d="M12 35 C13 28.5 15.5 25 21.5 25 C27.5 25 30 28.5 31 35 Z" fill={bodyFill} {...outline} />
            <path d="M14 34 C14.8 29.5 16.5 26.8 18.6 26 L20.2 26 C18.8 28.5 17.8 31.2 17.2 34 Z" fill={sheenFill} />
            {/* Face & Forked Beard */}
            <path d="M15 15.5 L28 15.5 L28 23 L15 23 Z" fill={faceFill} {...outline} />
            {renderEyes(21.5, 18.2, 2.8, true)}
            <path d="M21.5 15 L21.5 20.5" stroke={stroke} strokeWidth={1.5} strokeLinecap="round" />
            <path
              d="M14.8 21.2 C18 20 25 20 28.2 21.2 L26.5 30.8 L22.5 27.5 L20.5 27.5 L16.5 30.8 Z"
              fill={hairFill}
              {...outline}
            />
            {/* Conical Helm */}
            <path d="M13.8 15.8 C14.5 9 21.5 7 21.5 7 C21.5 7 28.5 9 29.2 15.8 Z" fill={baseFill} {...outline} />
          </g>
        )}

        {/* 5. SOLDIER (Солдат): Heavy Gjermundbu Spectacle-Helm Hirdman */}
        {type === 'soldier' && (
          <g>
            {renderPedestal()}
            {/* Scale Tunic */}
            <path d="M12 35 C13 28.2 15.8 24.5 22.5 24.5 C29.2 24.5 32 28.2 33 35 Z" fill={bodyFill} {...outline} />
            <path d="M17.5 28.5 L22.5 32.5 L27.5 28.5" {...carve} strokeWidth={1.3} />
            {/* Face */}
            <path d="M15.4 14.8 L29.6 14.8 L29.6 22.5 L15.4 22.5 Z" fill={faceFill} {...outline} />
            {renderEyes(22.5, 17.8, 3.1, true)}
            {/* Spectacle Guard */}
            <path
              d="M16 15.2 C17.5 19.8 21 19.8 22.5 17.5 C24 19.8 27.5 19.8 29 15.2"
              fill="none"
              stroke={stroke}
              strokeWidth={1.45}
            />
            <path d="M22.5 14.8 L22.5 20.5" stroke={stroke} strokeWidth={1.65} />
            {/* Square-cut Heavy Beard */}
            <path
              d="M15.2 21.2 C18.5 20.2 26.5 20.2 29.8 21.2 L28.2 29.8 L16.8 29.8 Z"
              fill={hairFill}
              {...outline}
            />
            <path d="M19.5 23.5 L19.5 28.8 M22.5 23.2 L22.5 29 M25.5 23.5 L25.5 28.8" {...carve} />
            {/* Rounded Iron Helm with Crest */}
            <path d="M14.2 15.2 C14.5 8.5 30.5 8.5 30.8 15.2 Z" fill={baseFill} {...outline} />
            <path d="M21 8.5 L24 8.5 L24 15.2 L21 15.2 Z" fill={accentFill} {...outline} />
          </g>
        )}

        {/* 6. LIGHT INFANTRY (Легка піхота): Wolf-hooded Skald Scout with Raven Feather */}
        {type === 'light_infantry' && (
          <g>
            {renderPedestal()}
            {/* Dynamic Raven Plume */}
            <path d="M24 10.5 C30 5 37 6.5 38 13 C34 11.2 29.8 12.2 27 15.2 Z" fill={accentFill} {...outline} />
            {/* Cloak */}
            <path d="M12.5 35 C13.5 28.5 16 25 22.5 25 C29 25 31.5 28.5 32.5 35 Z" fill={bodyFill} {...outline} />
            {/* Sharp Scout Face */}
            <path d="M15.8 15.2 L29.2 15.2 L28.5 23.5 C26.5 26 18.5 26 16.5 23.5 Z" fill={faceFill} {...outline} />
            {renderEyes(22.5, 18, 3.0, true)}
            {/* Trim Pointed Beard & Braids */}
            <path d="M17.2 21.5 C20 20.5 25 20.5 27.8 21.5 L22.5 29.8 Z" fill={hairFill} {...outline} />
            {/* Fur-rimmed Scout Cap */}
            <path d="M14 15.6 C14.8 9.2 29.5 9.2 30.5 15.6 C26.5 14.2 18.5 14.2 14 15.6 Z" fill={baseFill} {...outline} />
          </g>
        )}

        {/* 7. SHIELDBEARER (Щитник): Stern Norse Warrior behind 3D Round Wooden Viking Shield */}
        {type === 'shieldbearer' && (
          <g>
            {renderPedestal()}
            {/* Helmet & Fierce Eyes peeking above Shield */}
            <path d="M15.5 13.5 C16 7.8 29 7.8 29.5 13.5 Z" fill={baseFill} {...outline} />
            <path d="M16 13.2 L29 13.2 L29 18.5 L16 18.5 Z" fill={faceFill} {...outline} />
            {renderEyes(22.5, 15.6, 2.9, true)}
            <path d="M22.5 12.8 L22.5 17.5" stroke={stroke} strokeWidth={1.6} strokeLinecap="round" />
            {/* Large 3D Round Wooden Viking Shield */}
            <circle cx="22.5" cy="26.2" r="10.2" fill={bodyFill} {...outline} />
            <path d="M22.5 16 A10.2 10.2 0 0 1 22.5 36.4 Z" fill={deepShadowColor} />
            {/* Iron Rim & Quadrant Carvings */}
            <circle cx="22.5" cy="26.2" r="8.2" {...carve} strokeWidth={1.1} />
            <path d="M14.3 26.2 L30.7 26.2 M22.5 18 L22.5 34.4" {...carve} />
            {/* Raised Iron Boss (Umbo) */}
            <circle cx="22.5" cy="26.2" r="3.1" fill={accentFill} {...outline} />
          </g>
        )}

        {/* 7b. PIKEMAN (Пікінер): Tercio Morion-Helm Soldier with Long Pike */}
        {type === 'pikeman' && (
          <g>
            {/* Tall Tercio Pike diagonally behind/beside */}
            <path d="M10.5 6.8 L10.5 36.8" stroke={stroke} strokeWidth={2.1} strokeLinecap="round" />
            <path d="M10.5 2.4 L13.4 9 L10.5 7.8 L7.6 9 Z" fill={faceFill} {...outline} strokeWidth={0.95} />
            <path d="M10.5 9.2 L10.5 13" stroke={accentFill} strokeWidth={2.2} />
            {renderPedestal()}
            {/* Steel Cuirass & Tassets */}
            <path d="M14 35 C15 27.6 17.6 24.4 24 24.4 C30.4 24.4 33 27.6 34 35 Z" fill={bodyFill} {...outline} />
            <path d="M24 25 L24 34 M17.5 28.5 L30.5 28.5" {...carve} strokeWidth={1.15} />
            {/* Face & Goatee */}
            <path d="M17.2 14.8 L30.8 14.8 L30.8 22.8 L17.2 22.8 Z" fill={faceFill} {...outline} />
            {renderEyes(24, 17.8, 2.8, true)}
            <path d="M21 20.8 Q24 22.2 27 20.8 L25.6 25 L22.4 25 Z" fill={hairFill} {...outline} strokeWidth={0.9} />
            {/* Curved Spanish Morion Helmet */}
            <path d="M13 15.2 C16.5 16.5 31.5 16.5 35 15.2 L31.2 12 C29.8 6.8 18.2 6.8 16.8 12 Z" fill={baseFill} {...outline} />
            <path d="M24 5.2 C25.6 7.4 25.6 10.6 24 12.8 C22.4 10.6 22.4 7.4 24 5.2 Z" fill={accentFill} {...outline} strokeWidth={0.9} />
          </g>
        )}

        {/* 8. HALBERDIER (Алебардщик): Varangian Dane-Axe Warrior */}
        {type === 'halberdier' && (
          <g>
            {/* Heavy Dane Axe on left */}
            <path d="M13 10.5 L13 36.5" stroke={stroke} strokeWidth={2.1} strokeLinecap="round" />
            <path
              d="M13 10.5 C8.5 9.5 6 13 6 18.5 C9 19 11.2 18.2 13 16.5 Z"
              fill={faceFill}
              {...outline}
            />
            <path d="M13 5.2 L15 10.5 L11 10.5 Z" fill={baseFill} {...outline} />
            {renderPedestal()}
            {/* Tunic */}
            <path d="M14 35 C15 28.8 17.5 25.2 23.5 25.2 C29.5 25.2 31.8 28.8 32.8 35 Z" fill={bodyFill} {...outline} />
            {/* Face & Braided Beard */}
            <path d="M17.2 15.2 L30.2 15.2 L30.2 23 L17.2 23 Z" fill={faceFill} {...outline} />
            {renderEyes(23.7, 18, 2.8, true)}
            <path
              d="M17 21 C19.5 20 27.5 20 30.4 21 L29 29.8 L24.5 28 L23.7 31 L22.8 28 L18.4 29.8 Z"
              fill={hairFill}
              {...outline}
            />
            {/* Riveted Helm */}
            <path d="M16.2 15.5 C16.6 9.5 30.8 9.5 31.2 15.5 Z" fill={baseFill} {...outline} />
          </g>
        )}

        {/* 9. STORMTROOPER (Штурмовик): Wild Horned Viking Berserker */}
        {type === 'stormtrooper' && (
          <g>
            {renderPedestal()}
            {/* Curved Viking Horns */}
            <path d="M15.8 14 C10.5 13 8.2 8.5 10.5 5 C11.5 8.5 13.5 10.2 17 10.8 Z" fill={faceFill} {...outline} />
            <path d="M29.2 14 C34.5 13 36.8 8.5 34.5 5 C33.5 8.5 31.5 10.2 28 10.8 Z" fill={faceFill} {...outline} />
            {/* Bear-fur Mantle */}
            <path d="M11.8 35 C12.8 28 15.8 24.5 22.5 24.5 C29.2 24.5 32.2 28 33.2 35 Z" fill={hairFill} {...outline} />
            {/* Fierce Berserker Face */}
            <path d="M15.5 14.5 L29.5 14.5 L29.5 23 L15.5 23 Z" fill={faceFill} {...outline} />
            {renderEyes(22.5, 17.5, 3.1, true)}
            {/* Gritted Teeth & Twin-Braided Beard */}
            <rect x="19.5" y="20.4" width="6" height="2.2" rx="0.6" fill={eyeWhite} stroke={carveLine} strokeWidth={0.7} />
            <path d="M21.2 20.4 L21.2 22.6 M23.8 20.4 L23.8 22.6" stroke={carveLine} strokeWidth={0.65} />
            <path
              d="M15 21.8 L18.5 22.6 L19.8 31.5 L16.2 30.5 Z M30 21.8 L26.5 22.6 L25.2 31.5 L28.8 30.5 Z"
              fill={accentFill}
              {...outline}
            />
            {/* Berserker Iron Helm */}
            <path d="M14.5 14.8 C15 8.8 30 8.8 30.5 14.8 Z" fill={baseFill} {...outline} />
          </g>
        )}

        {/* 10. MEDIC (Медик): Hooded Nordic Healer with Calm Face & Emerald Cross */}
        {type === 'medic' && (
          <g>
            {renderPedestal()}
            {/* Cloak */}
            <path d="M12.2 35 C13.2 27.8 16 24 22.5 24 C29 24 31.8 27.8 32.8 35 Z" fill={bodyFill} {...outline} />
            {/* Calm Hooded Head */}
            <path d="M14.5 15.2 C14.5 8.8 30.5 8.8 30.5 15.2 L29.5 24 C26.5 26 18.5 26 15.5 24 Z" fill={baseFill} {...outline} />
            <path d="M16.5 14.5 C16.5 10.5 28.5 10.5 28.5 14.5 L28 21.8 C25.5 23.8 19.5 23.8 17 21.8 Z" fill={faceFill} {...outline} />
            {renderEyes(22.5, 16.8, 2.7, false)}
            <path d="M20.5 20 Q22.5 21 24.5 20" {...carve} />
            {/* Emerald Rune Cross */}
            <path
              d="M20.8 25.5 L24.2 25.5 L24.2 28.2 L27 28.2 L27 31.6 L24.2 31.6 L24.2 34.2 L20.8 34.2 L20.8 31.6 L18 31.6 L18 28.2 L20.8 28.2 Z"
              fill={healFill}
              {...outline}
              strokeWidth={1.05}
            />
          </g>
        )}

        {/* 11. ALFIL (Алфіл): Carved Nordic Mammoth / War-Elephant with Viking Round-Shield Howdah */}
        {type === 'alfil' && (
          <g>
            {renderPedestal()}
            {/* Viking Howdah Turret with Shield */}
            <path d="M16.5 12.2 L16.5 7.5 L28.5 7.5 L28.5 12.2 Z" fill={baseFill} {...outline} />
            <circle cx="22.5" cy="9.8" r="2.2" fill={accentFill} {...outline} />
            {/* Shaggy Mammoth / Elephant Head & Curled Trunk */}
            <path
              d="M14.2 35 C14.8 28.8 16.5 24.2 18.2 22 C14 22.5 11.4 26 11.8 29.8 C12.1 32 14 32.5 15 30.8 C14.2 29 14.5 26.8 16.6 26.2 C17.5 28.5 17.5 32 17.5 35 L30.8 35 C31.8 27 32.2 18.2 28 13 C26 11 20 11 17 13.5 C14.5 15.8 13.8 19.5 14.2 22.8 Z"
              fill={bodyFill}
              {...outline}
            />
            {/* Fur Ear Flap */}
            <path d="M23.5 14.8 C28 14.6 30.6 18.5 29 24.5 C26.8 25.8 24 25.2 22.8 22.8 Z" fill={hairFill} {...outline} />
            {/* Ivory Tusk */}
            <path d="M15.8 22.5 C12.2 23 10 21.5 9 18.8 C11.2 20.2 13.6 20.8 16.2 20.2 Z" fill={faceFill} {...outline} />
            <ellipse cx="18.2" cy="17.2" rx="1.4" ry="1" fill={eyeWhite} stroke={carveLine} strokeWidth={0.6} />
            <circle cx="18.2" cy="17.2" r="0.75" fill={eyeFill} />
          </g>
        )}

        {/* 12. GENERAL (Генерал): Broad-shouldered Norse Hersir with Winged Helm & Stern Face */}
        {type === 'general' && (
          <g>
            {renderPedestal()}
            {/* Fur & Iron Pauldrons */}
            <path d="M9.5 22.5 L16.5 19.5 L16.5 27 L10.2 26 Z" fill={baseFill} {...outline} />
            <path d="M35.5 22.5 L28.5 19.5 L28.5 27 L34.8 26 Z" fill={baseFill} {...outline} />
            {/* Torso with Marshal Bars */}
            <path d="M14 35 L15.5 23.5 L29.5 23.5 L31 35 Z" fill={bodyFill} {...outline} />
            <path d="M18 29.8 L27 29.8 M17.5 32.8 L27.5 32.8" stroke={carveLine} strokeWidth={1.5} />
            {/* Face & Heavy Beard */}
            <path d="M15.8 14.5 L29.2 14.5 L29.2 22.5 L15.8 22.5 Z" fill={faceFill} {...outline} />
            {renderEyes(22.5, 17.2, 2.9, true)}
            <path
              d="M15.5 20.5 C18.5 19.5 26.5 19.5 29.5 20.5 L27.5 28.5 L22.5 29.5 L17.5 28.5 Z"
              fill={hairFill}
              {...outline}
            />
            {/* Winged War-Crown Helm */}
            <path d="M14.8 14.8 L13.5 8.5 L19.5 11 L22.5 6.8 L25.5 11 L31.5 8.5 L30.2 14.8 Z" fill={accentFill} {...outline} />
          </g>
        )}

        {/* 13. ADVISOR (Радник): Elder Norse Lawspeaker with Long Sage Beard & Runic Diadem */}
        {type === 'advisor' && (
          <g>
            {renderPedestal()}
            {/* Lawspeaker Mantle */}
            <path d="M12.2 35 C13.2 28 16 24.5 22.5 24.5 C29 24.5 31.8 28 32.8 35 Z" fill={bodyFill} {...outline} />
            {/* Aged Wise Face */}
            <path d="M15.5 14.5 L29.5 14.5 L29.5 22.5 L15.5 22.5 Z" fill={faceFill} {...outline} />
            {renderEyes(22.5, 17.4, 2.9, false)}
            {/* Long Forked Sage Beard */}
            <path
              d="M15.2 20.5 C18.5 19.5 26.5 19.5 29.8 20.5 L28 32.2 L22.5 28.8 L17 32.2 Z"
              fill={hairFill}
              {...outline}
            />
            {/* Amber Diamond Brooch */}
            <path d="M22.5 27 L25.2 30.8 L22.5 34.5 L19.8 30.8 Z" fill={accentFill} {...outline} strokeWidth={1} />
            {/* Carved 3-Lobed Diadem */}
            <path
              d="M14.2 14.8 C13.2 10.5 16.5 8 20 9.2 C21.2 7.5 23.8 7.5 25 9.2 C28.5 8 31.8 10.5 30.8 14.8 Z"
              fill={baseFill}
              {...outline}
            />
            <circle cx="22.5" cy="6.8" r="1.8" fill={accentFill} {...outline} />
          </g>
        )}

        {/* 14. VIZIER (Візир): Varangian Grand Captain in Fur-Trimmed Conical Eastern-Norse Helm */}
        {type === 'vizier' && (
          <g>
            {renderPedestal()}
            {/* Fur-Trimmed Coat */}
            <path d="M12 35 C13 28.2 15.8 24.5 22.5 24.5 C29.2 24.5 32 28.2 33 35 Z" fill={bodyFill} {...outline} />
            <path d="M22.5 26.5 L22.5 33.8 M19.2 30 L25.8 30" {...carve} strokeWidth={1.4} />
            {/* Face & Handlebar Mustache */}
            <path d="M15.8 15.5 L29.2 15.5 L29.2 23 L15.8 23 Z" fill={faceFill} {...outline} />
            {renderEyes(22.5, 18.2, 2.9, true)}
            <path
              d="M14.8 21.8 C17.5 20 20.5 20.5 22.5 22 C24.5 20.5 27.5 20 30.2 21.8 C29.2 26.5 25.8 28.8 22.5 29 C19.2 28.8 15.8 26.5 14.8 21.8 Z"
              fill={hairFill}
              {...outline}
            />
            {/* Ornate Varangian Turban-Helm & Jewel */}
            <path d="M13.5 15.8 C11.8 10.5 16.5 7.5 22.5 7.5 C28.5 7.5 33.2 10.5 31.5 15.8 Z" fill={baseFill} {...outline} />
            <circle cx="22.5" cy="6.4" r="2" fill={accentFill} {...outline} />
          </g>
        )}

        {/* 15. GUARD (Гвардієць): Massive Housecarl in Barrel Spectacle-Helm & Heavy Beard */}
        {type === 'guard' && (
          <g>
            {renderPedestal()}
            {/* Broad Mail Mantle */}
            <path d="M11.8 35 C12.8 28.5 15.8 25 22.5 25 C29.2 25 32.2 28.5 33.2 35 Z" fill={bodyFill} {...outline} />
            {/* Heavy Barrel Helm with Face Visor Opening */}
            <path
              d="M14 12.2 C14 8.2 31 8.2 31 12.2 L30 24.5 C30 28.5 26.5 31.5 22.5 32.5 C18.5 31.5 15 28.5 15 24.5 Z"
              fill={baseFill}
              {...outline}
            />
            {/* Glowing Eyes behind Visor Slit */}
            <rect x="16.2" y="15.2" width="12.6" height="4.2" rx="1.2" fill={faceFill} stroke={stroke} strokeWidth={0.9} />
            {renderEyes(22.5, 17.3, 2.8, true)}
            {/* Cross Brass Reinforcement & Heavy Beard beneath helm */}
            <path d="M22.5 9.2 L22.5 30.5" stroke={carveLine} strokeWidth={1.8} />
            <path d="M16.5 23 C19 26.5 26 26.5 28.5 23 L26.8 31.8 L18.2 31.8 Z" fill={hairFill} {...outline} />
            <path d="M20 8.5 L21.2 5.2 L23.8 5.2 L25 8.5 Z" fill={accentFill} {...outline} />
          </g>
        )}

        {/* 16. CLERIC (Клірик): Solemn Nordic High Priest with Mitred Hood & Emerald Sun-Cross */}
        {type === 'cleric' && (
          <g>
            {renderPedestal()}
            {/* Tall Vestments */}
            <path d="M12 35 C13 28 15.8 24.5 22.5 24.5 C29.2 24.5 32 28 33 35 Z" fill={bodyFill} {...outline} />
            <path d="M22.5 26 L22.5 34.2" {...carve} strokeWidth={1.25} />
            {/* Face & Flowing Priest Beard */}
            <path d="M15.8 15 L29.2 15 L29.2 22.8 L15.8 22.8 Z" fill={faceFill} {...outline} />
            {renderEyes(22.5, 17.6, 2.8, false)}
            <path
              d="M15.6 20.8 C18.5 19.8 26.5 19.8 29.4 20.8 L27.5 31.2 L22.5 32.8 L17.5 31.2 Z"
              fill={hairFill}
              {...outline}
            />
            {/* Ceremonial Hood & Emerald Cross Finial */}
            <path d="M14.8 15.2 C14.8 9.8 30.2 9.8 30.2 15.2 Z" fill={baseFill} {...outline} />
            <path d="M22.5 3.6 L22.5 10.2 M19 6.6 L26 6.6" stroke={stroke} strokeWidth={2.2} strokeLinecap="round" />
            <circle cx="22.5" cy="6.6" r="2.1" fill={healFill} {...outline} strokeWidth={1} />
          </g>
        )}

        {/* 17. KNIGHT (Кінь): Carved Nordic War-Steed with Runic Bridle & Fierce Eye */}
        {type === 'knight' && (
          <g>
            {renderPedestal()}
            {/* Sculpted Norse Stallion Neck & Head facing left */}
            <path
              d="M12.8 35 C13.2 27.6 17 23.2 19.4 20.2 C16 20.8 13 21.6 10.8 19.5 C9.4 18 10.4 15 13.5 12.2 C15.8 10.2 17.8 8.8 19 6.5 L21.4 9.4 L24.2 6 C27 8.8 29.8 11.4 31.8 16 C34 20.8 33.8 28.5 32.4 35 Z"
              fill={bodyFill}
              {...outline}
            />
            <path
              d="M24.2 6 C27 8.8 29.8 11.4 31.8 16 C34 20.8 33.8 28.5 32.4 35 L27.6 35 C28.6 28.2 28.6 20.8 26.8 15.8 C25.6 12.2 24.5 9 24.2 6 Z"
              fill={deepShadowColor}
            />
            {/* Carved Braided Mane & Bridle */}
            <path
              d="M25.2 9.5 C27.6 12 29.2 14.8 30 17.5 M26.2 14.5 C28.4 17 29.6 20 30 23 M26.5 19.8 C28.2 22.5 29 25.8 29 29"
              {...carve}
              strokeWidth={1.2}
            />
            <path d="M14.5 13.2 L19.5 19.5 M11.8 16.8 L16.2 19.2" stroke={accentFill} strokeWidth={1.3} />
            {/* Fierce Stallion Eye & Flared Nostril */}
            <ellipse cx="17" cy="14" rx="1.6" ry="1.05" fill={eyeWhite} stroke={carveLine} strokeWidth={0.65} />
            <circle cx="16.8" cy="14" r="0.85" fill={eyeFill} />
            <path d="M12.2 17.8 L14 17.2" {...carve} strokeWidth={1.3} />
          </g>
        )}

        {/* 18. BISHOP (Слон): Hooded Norse Seer / Völva with Tall Runic Mitre & Beard */}
        {type === 'bishop' && (
          <g>
            {renderPedestal()}
            {/* Seer's Cloak */}
            <path d="M12.5 35 C13.5 28.2 16 24.5 22.5 24.5 C29 24.5 31.5 28.2 32.5 35 Z" fill={bodyFill} {...outline} />
            {/* Face & Long Mystic Beard */}
            <path d="M16 15.5 L29 15.5 L29 23 L16 23 Z" fill={faceFill} {...outline} />
            {renderEyes(22.5, 18.2, 2.8, false)}
            <path
              d="M15.8 21.2 C18.5 20 26.5 20 29.2 21.2 L26.8 32.8 L22.5 30.2 L18.2 32.8 Z"
              fill={hairFill}
              {...outline}
            />
            {/* Tall Mitred Seer Hood with Cleft & Finial Orb */}
            <path d="M14.8 15.8 C13.5 11.2 16.8 7.5 22.5 6.8 C28.2 7.5 31.5 11.2 30.2 15.8 Z" fill={baseFill} {...outline} />
            <path d="M25.5 8.8 L29 12.6" stroke={stroke} strokeWidth={1.65} strokeLinecap="round" />
            <circle cx="22.5" cy="5.2" r="2" fill={accentFill} {...outline} />
          </g>
        )}

        {/* 19. PRINCE (Принц): Fierce Young Norse Jarl with 3-Point Circlet & Braided Beard */}
        {type === 'prince' && (
          <g>
            {renderPedestal()}
            {/* Wolf-cloak & Tunic */}
            <path d="M12 35 C13 28 15.8 24.5 22.5 24.5 C29.2 24.5 32 28 33 35 Z" fill={bodyFill} {...outline} />
            {/* Face & Braided Beard */}
            <path d="M15.6 14.8 L29.4 14.8 L29.4 22.8 L15.6 22.8 Z" fill={faceFill} {...outline} />
            {renderEyes(22.5, 17.5, 3.0, true)}
            <path
              d="M15.5 21 C18.5 20 26.5 20 29.5 21 L27 29.5 L22.5 32 L18 29.5 Z"
              fill={hairFill}
              {...outline}
            />
            {/* 3-Peak Norse Coronet */}
            <path
              d="M14 15.2 L11.5 7.5 L18 11.8 L22.5 5.8 L27 11.8 L33.5 7.5 L31 15.2 Z"
              fill={accentFill}
              {...outline}
            />
            <circle cx="22.5" cy="5.2" r="1.7" fill={faceFill} {...outline} />
          </g>
        )}

        {/* 20. ROOK (Тура): Lewis Chessmen Warder — Fierce Berserker Biting His Round Shield in Turret Helm */}
        {type === 'rook' && (
          <g>
            {renderPedestal()}
            {/* Armored Torso */}
            <path d="M12.2 35 L13.8 22.5 L31.2 22.5 L32.8 35 Z" fill={bodyFill} {...outline} />
            {/* Fierce Lewis Berserker Face */}
            <path d="M15.2 13.5 L29.8 13.5 L29.8 23.5 L15.2 23.5 Z" fill={faceFill} {...outline} />
            {renderEyes(22.5, 16.5, 3.1, true)}
            {/* Crenelated Turret Crown / Battlement Helm */}
            <path
              d="M13 13.5 L13 7.8 L17 7.8 L17 10.6 L20.4 10.6 L20.4 7.8 L24.6 7.8 L24.6 10.6 L28 10.6 L28 7.8 L32 7.8 L32 13.5 Z"
              fill={baseFill}
              {...outline}
            />
            {/* Iconic Lewis Berserker Biting Top Edge of Shield */}
            <rect x="19" y="19.6" width="7" height="2.6" rx="0.6" fill={eyeWhite} stroke={carveLine} strokeWidth={0.8} />
            <path d="M21 19.6 L21 22.2 M22.5 19.6 L22.5 22.2 M24 19.6 L24 22.2" stroke={carveLine} strokeWidth={0.7} />
            <path
              d="M13.8 22.4 C18 21.2 27 21.2 31.2 22.4 L31.2 29.8 C31.2 32.8 26.8 34.8 22.5 35.6 C18.2 34.8 13.8 32.8 13.8 29.8 Z"
              fill={accentFill}
              {...outline}
            />
            <circle cx="22.5" cy="28.6" r="2.4" fill={baseFill} {...outline} />
          </g>
        )}

        {/* 21. PALADIN (Паладин): Winged Valhalla Einherjar with Noble Face & Cross Shield */}
        {type === 'paladin' && (
          <g>
            {renderPedestal()}
            {/* Sweeping Valkyrie / Einherjar Wings */}
            <path d="M14.8 22 C7.2 18.2 6.5 9.5 10.8 6 C11.8 10.8 13.6 13.8 16.4 15.2 Z" fill={baseFill} {...outline} />
            <path d="M30.2 22 C37.8 18.2 38.5 9.5 34.2 6 C33.2 10.8 31.4 13.8 28.6 15.2 Z" fill={baseFill} {...outline} />
            {/* Face & Noble Beard */}
            <path d="M16 12.2 L29 12.2 L29 20.5 L16 20.5 Z" fill={faceFill} {...outline} />
            {renderEyes(22.5, 15, 2.8, true)}
            {/* Winged Helmet Dome & Cross */}
            <path d="M15.2 12.4 C15.8 7.5 29.2 7.5 29.8 12.4 Z" fill={accentFill} {...outline} />
            <path d="M22.5 3.8 L22.5 9 M20 6.2 L25 6.2" stroke={stroke} strokeWidth={1.9} strokeLinecap="round" />
            {/* Sacred Shield Front */}
            <path
              d="M14.5 20.2 C18.5 19.2 26.5 19.2 30.5 20.2 L30.5 26.8 C30.5 31.2 26.5 34 22.5 35.2 C18.5 34 14.5 31.2 14.5 26.8 Z"
              fill={bodyFill}
              {...outline}
            />
            <path d="M22.5 21.8 L22.5 32.5 M18.2 25.8 L26.8 25.8" stroke={carveLine} strokeWidth={1.8} strokeLinecap="round" />
          </g>
        )}

        {/* 22. QUEEN (Ферзь): Lewis Shieldmaiden Queen — Braided Hair, 5-Point Crown & Horn */}
        {type === 'queen' && (
          <g>
            {renderPedestal()}
            {/* Royal Mantle */}
            <path d="M11.8 35 C12.8 28 15.6 24.5 22.5 24.5 C29.4 24.5 32.2 28 33.2 35 Z" fill={bodyFill} {...outline} />
            {/* Braided Tresses down shoulders */}
            <path d="M14.2 16.5 L12.5 31.5 L16 31.5 L16.8 21.5 Z" fill={hairFill} {...outline} />
            <path d="M30.8 16.5 L32.5 31.5 L29 31.5 L28.2 21.5 Z" fill={hairFill} {...outline} />
            {/* Sculpted Noble Queen Face */}
            <path d="M16 14.5 L29 14.5 L28.5 23.5 C26.2 26 18.8 26 16.5 23.5 Z" fill={faceFill} {...outline} />
            {renderEyes(22.5, 17.8, 2.9, false)}
            <path d="M20.2 21.6 Q22.5 22.8 24.8 21.6" {...carve} strokeWidth={1.15} />
            {/* Royal Brooches & Drinking Horn across lap */}
            <circle cx="17.5" cy="28.2" r="1.7" fill={accentFill} {...outline} />
            <circle cx="27.5" cy="28.2" r="1.7" fill={accentFill} {...outline} />
            <path d="M17.5 32 C21 33.5 25.5 32 28 29.5" stroke={carveLine} strokeWidth={1.4} fill="none" />
            {/* 5-Point Norse Coronet */}
            <path
              d="M14 14.8 L11.8 7.5 L16.5 11.2 L18.5 6.2 L21 11 L22.5 5.2 L24 11 L26.5 6.2 L28.5 11.2 L33.2 7.5 L31 14.8 Z"
              fill={accentFill}
              {...outline}
            />
          </g>
        )}

        {/* 23. KING (Король): Lewis Konung — Enthroned Viking King with Crown, Royal Beard & Broadsword */}
        {type === 'king' && (
          <g>
            {renderPedestal()}
            {/* Royal Fur-Trimmed Mantle */}
            <path d="M11.5 35 C12.5 28 15.5 24.5 22.5 24.5 C29.5 24.5 32.5 28 33.5 35 Z" fill={bodyFill} {...outline} />
            {/* Stern Konung Face */}
            <path d="M15.4 13.8 L29.6 13.8 L29.6 22.5 L15.4 22.5 Z" fill={faceFill} {...outline} />
            {renderEyes(22.5, 16.8, 3.1, true)}
            {/* Braided Royal Beard */}
            <path
              d="M15.2 20.5 C18.5 19.5 26.5 19.5 29.8 20.5 L28.2 29.2 L22.5 31.2 L16.8 29.2 Z"
              fill={hairFill}
              {...outline}
            />
            <path d="M19.2 23.5 L19.2 28.5 M22.5 23.2 L22.5 29.8 M25.8 23.5 L25.8 28.5" {...carve} />
            {/* Royal Sword Held Across Chest (Lewis King iconic pose!) */}
            <path d="M13 31.8 L32 29.5" stroke={accentFill} strokeWidth={2.5} strokeLinecap="round" />
            <path d="M15.5 29 L16.2 34.5" stroke={stroke} strokeWidth={1.9} strokeLinecap="round" />
            {/* Closed Norse Royal Crown with Cross Finial */}
            <path
              d="M14 14 L12.5 8.5 L17.8 10.8 L22.5 7.5 L27.2 10.8 L32.5 8.5 L31 14 Z"
              fill={accentFill}
              {...outline}
            />
            <path
              d="M21.2 3.2 L23.8 3.2 L23.8 5.2 L25.8 5.2 L25.8 7.5 L23.8 7.5 L23.8 9.2 L21.2 9.2 L21.2 7.5 L19.2 7.5 L19.2 5.2 L21.2 5.2 Z"
              fill={accentFill}
              {...outline}
            />
          </g>
        )}

        {/* 24. ARCHER (Лучник): Hooded Norse Hunter with Recurve Bow & Arrow */}
        {type === 'archer' && (
          <g>
            {/* Quiver peeking over left shoulder */}
            <path d="M12 9.5 L16 12.5 L14.5 23 L10.5 21 Z" fill={baseFill} {...outline} />
            <path d="M11.8 6.8 L12.8 10.5 M14 7.2 L14.5 11" stroke={accentFill} strokeWidth={1.3} strokeLinecap="round" />
            {renderPedestal()}
            {/* Hunter Cloak */}
            <path d="M12 35 C13 28.5 15.6 25 21.5 25 C27.4 25 30 28.5 31 35 Z" fill={bodyFill} {...outline} />
            {/* Face & Short Beard */}
            <path d="M15.2 15.2 L27.8 15.2 L27.8 22.8 L15.2 22.8 Z" fill={faceFill} {...outline} />
            {renderEyes(21.5, 18, 2.7, true)}
            <path
              d="M15 21 C17.5 20 25.5 20 28 21 L26.2 28.5 L21.5 30.2 L16.8 28.5 Z"
              fill={hairFill}
              {...outline}
            />
            {/* Ranger Hood */}
            <path d="M14 15.6 C14.4 9.5 21.5 7.5 21.5 7.5 C21.5 7.5 28.6 9.5 29 15.6 Z" fill={baseFill} {...outline} />
            {/* Carved Norse Recurve Bow & Nocked Arrow on Right */}
            <path d="M31 7.5 C36.5 13.5 36.5 28.5 31 34.5" fill="none" stroke={accentFill} strokeWidth={2.2} strokeLinecap="round" />
            <path d="M31 7.5 L31 34.5" stroke={carveLine} strokeWidth={0.9} />
            <path d="M26 21 L38.5 21" stroke={stroke} strokeWidth={1.4} strokeLinecap="round" />
            <path d="M36.2 19.4 L39.2 21 L36.2 22.6 Z" fill={faceFill} {...outline} strokeWidth={0.8} />
          </g>
        )}

        {/* 25. CROSSBOWMAN (Арбалетчик): Kettle-Helm Arbalestier with Heavy Crossbow */}
        {type === 'crossbowman' && (
          <g>
            {renderPedestal()}
            {/* Brigandine Coat */}
            <path d="M12 35 C13 28.2 15.8 24.8 22.5 24.8 C29.2 24.8 32 28.2 33 35 Z" fill={bodyFill} {...outline} />
            {/* Face & Mustache */}
            <path d="M15.8 14.8 L29.2 14.8 L29.2 22.5 L15.8 22.5 Z" fill={faceFill} {...outline} />
            {renderEyes(22.5, 17.5, 2.9, true)}
            <path d="M22.5 14.5 L22.5 19.5" stroke={stroke} strokeWidth={1.4} />
            <path d="M15.6 20.8 C18.5 19.8 26.5 19.8 29.4 20.8 L27.5 27 L17.5 27 Z" fill={hairFill} {...outline} />
            {/* Wide-Brimmed Norse Kettle Helm */}
            <path d="M11.5 15.2 L33.5 15.2 L30.2 12.2 C29.2 7.8 15.8 7.8 14.8 12.2 Z" fill={baseFill} {...outline} />
            {/* Heavy Crossbow in Front */}
            <path d="M12.5 26.2 C16.5 22.5 28.5 22.5 32.5 26.2" fill="none" stroke={accentFill} strokeWidth={2.3} strokeLinecap="round" />
            <path d="M12.5 26.2 L22.5 29.8 L32.5 26.2" fill="none" stroke={carveLine} strokeWidth={1} />
            <rect x="21" y="21.5" width="3" height="12.5" rx="1" fill={baseFill} {...outline} />
            <path d="M22.5 18.8 L24.5 22 L20.5 22 Z" fill={faceFill} {...outline} strokeWidth={0.8} />
          </g>
        )}

        {/* 25b. HEAVY CROSSBOWMAN (Тяжкий арбалетчик): Armoured Pavise Arbalestier */}
        {type === 'heavy_crossbowman' && (
          <g>
            {/* Bolt Quiver on Back Right */}
            <path d="M31.5 14 L36.5 11.5 L37.8 18 L32.5 21 Z" fill={accentFill} {...outline} strokeWidth={1.1} />
            <path d="M34 10.5 L35.2 14 M36.2 9.8 L37 13.4" stroke={faceFill} strokeWidth={1.2} strokeLinecap="round" />
            {renderPedestal()}
            {/* Tall Grounded Pavise Shield on Left */}
            <path
              d="M6.8 13.8 L15.6 13.8 L15.6 35.6 C13.2 37 9.2 37 6.8 35.6 Z"
              fill={accentFill}
              {...outline}
            />
            <path d="M11.2 15.2 L11.2 34.4 M8 23.5 L14.4 23.5" {...carve} strokeWidth={1.15} />
            {/* Heavy Brigandine & Pauldrons */}
            <path d="M14.2 35 C15 27.5 17.5 24 24.2 24 C30.5 24 33 27.5 34 35 Z" fill={bodyFill} {...outline} />
            {/* Reinforced Visored Helm & Face Slit */}
            <path d="M17.2 15.2 L30.8 15.2 L30.8 22.8 L17.2 22.8 Z" fill={faceFill} {...outline} />
            {renderEyes(24, 17.8, 2.7, true)}
            <path d="M17 20.5 L31 20.5 L29.2 24.8 L18.8 24.8 Z" fill={baseFill} {...outline} />
            <path
              d="M14.8 15.6 L33.2 15.6 L31.2 11.6 C29.8 6.8 18.2 6.8 16.8 11.6 Z"
              fill={baseFill}
              {...outline}
            />
            <path d="M24 7.8 L24 15.2" {...carve} strokeWidth={1.1} />
            {/* Heavy Steel Windlass Arbalest */}
            <path d="M14.2 27.2 C18.2 22.6 30.2 22.6 34.2 27.2" fill="none" stroke={accentFill} strokeWidth={2.7} strokeLinecap="round" />
            <path d="M14.2 27.2 L24.2 31.2 L34.2 27.2" fill="none" stroke={carveLine} strokeWidth={1.05} />
            <rect x="22.6" y="21.4" width="3.2" height="13.2" rx="1" fill={baseFill} {...outline} />
            <path d="M24.2 18.2 L26.6 22 L21.8 22 Z" fill={faceFill} {...outline} strokeWidth={0.85} />
          </g>
        )}

        {/* 25c. SLINGER (Пращник): Light Skirmisher with Whirling Stone Sling */}
        {type === 'slinger' && (
          <g>
            {/* Whirling Sling Arc & Stone */}
            <path d="M11 16 C10.5 6.5 29 5 34.5 11.5" fill="none" stroke={accentFill} strokeWidth={1.4} strokeLinecap="round" strokeDasharray="2 1.6" />
            <circle cx="35.8" cy="12.5" r="2.7" fill={faceFill} {...outline} strokeWidth={1} />
            <path d="M33.2 13 L27.5 18.5" stroke={carveLine} strokeWidth={1.1} />
            {renderPedestal()}
            {/* Tunic & Stone Pouch */}
            <path d="M13 35 C14 28.2 16.5 24.8 22.5 24.8 C28.5 24.8 31 28.2 32 35 Z" fill={bodyFill} {...outline} />
            <rect x="24.2" y="27.2" width="6.2" height="5.4" rx="1.4" fill={accentFill} {...outline} strokeWidth={0.9} />
            {/* Face & Headband */}
            <path d="M16 14.5 L29 14.5 L29 22.8 L16 22.8 Z" fill={faceFill} {...outline} />
            {renderEyes(22.5, 17.5, 2.8, false)}
            <path d="M15.2 12.2 L29.8 12.2 L29.8 15.2 L15.2 15.2 Z" fill={accentFill} {...outline} strokeWidth={0.9} />
            <path d="M15.5 12.2 C16.5 7.8 28.5 7.8 29.5 12.2 Z" fill={hairFill} {...outline} />
            <path d="M19.8 21.2 Q22.5 22.4 25.2 21.2" {...carve} strokeWidth={1.05} />
          </g>
        )}

        {/* 25d. ARQUEBUSIER (Аркебузир): Renaissance Matchlock Gunner */}
        {type === 'arquebusier' && (
          <g>
            {/* Bandolier Flasks across chest */}
            {renderPedestal()}
            <path d="M12.5 35 C13.5 28 16.2 24.6 22.5 24.6 C28.8 24.6 31.5 28 32.5 35 Z" fill={bodyFill} {...outline} />
            <path d="M16 25.2 L29.2 33.4" stroke={accentFill} strokeWidth={1.8} />
            <circle cx="19" cy="27.2" r="1.2" fill={faceFill} {...outline} strokeWidth={0.6} />
            <circle cx="22.5" cy="29.4" r="1.2" fill={faceFill} {...outline} strokeWidth={0.6} />
            <circle cx="26" cy="31.5" r="1.2" fill={faceFill} {...outline} strokeWidth={0.6} />
            {/* Face & Mustache */}
            <path d="M15.8 14.8 L29.2 14.8 L29.2 22.6 L15.8 22.6 Z" fill={faceFill} {...outline} />
            {renderEyes(22.5, 17.5, 2.8, true)}
            <path d="M16.2 20.6 C19 19.6 26 19.6 28.8 20.6 L26.8 25.2 L18.2 25.2 Z" fill={hairFill} {...outline} />
            {/* Wide-Brimmed Hat with Plume */}
            <path d="M10.5 15 L34.5 15 L29.5 12.2 C28.5 7.4 16.5 7.4 15.5 12.2 Z" fill={baseFill} {...outline} />
            <path d="M29 12 C33.5 9.5 34.5 6.2 30.8 4.8 C30.8 8 29.8 10 27.6 11.4 Z" fill={accentFill} {...outline} strokeWidth={0.85} />
            {/* Matchlock Arquebus Barrel diagonally up-right */}
            <path d="M12.5 30 L34.5 17.5" stroke={stroke} strokeWidth={3} strokeLinecap="round" />
            <path d="M13 29.8 L34.8 17.3" stroke={faceFill} strokeWidth={1.15} strokeLinecap="round" />
            <circle cx="35.6" cy="16.8" r="1.7" fill={magicFill} />
          </g>
        )}

        {/* 25e. COSSACK PLASTUN (Козацький пластун): Zaporozhian Scout with Chub & Samopal */}
        {type === 'cossack_plastun' && (
          <g>
            {/* Long Samopal Flintlock slung on Left */}
            <path d="M10 10.5 L15 35.5" stroke={stroke} strokeWidth={2.3} strokeLinecap="round" />
            <path d="M9.6 9.8 L11.5 18" stroke={faceFill} strokeWidth={1.2} strokeLinecap="round" />
            {renderPedestal()}
            {/* Cossack Kaftan & Wide Sash */}
            <path d="M12.5 35 C13.5 27.8 16.2 24.4 22.8 24.4 C29.4 24.4 32.2 27.8 33.2 35 Z" fill={bodyFill} {...outline} />
            <path d="M13.8 30.8 L31.8 30.8" stroke={accentFill} strokeWidth={2.6} />
            {/* Face & Classic Drooping Mustache */}
            <path d="M16 14 L29.6 14 L29.6 22.6 L16 22.6 Z" fill={faceFill} {...outline} />
            {renderEyes(22.8, 17.2, 2.8, true)}
            <path
              d="M15.6 20.6 C18.5 19 27.1 19 30 20.6 L30.6 26.2 L26.5 23.2 C24.4 21.8 21.2 21.8 19.1 23.2 L15 26.2 Z"
              fill={hairFill}
              {...outline}
            />
            {/* Shaved Crown with Long Chub Lock & Fur Papakha */}
            <path d="M15.2 14.2 C15.8 9.2 29.8 9.2 30.4 14.2 Z" fill={baseFill} {...outline} />
            <path d="M22.8 9.4 C27.8 6.8 32.2 9.6 31.4 15.8 C29.8 12.6 27.4 11.4 24.4 11.8 Z" fill={hairFill} {...outline} strokeWidth={0.95} />
          </g>
        )}

        {/* 25f. LEGIONARY (Легіонер): Plumed Galea, Scutum Shield & Pilum */}
        {type === 'legionary' && (
          <g>
            {/* Pilum Javelin on Right */}
            <path d="M35 16 L35 35.5" stroke={stroke} strokeWidth={2.0} strokeLinecap="round" />
            <path d="M35 7.5 L35 16.5" stroke={faceFill} strokeWidth={1.3} strokeLinecap="round" />
            <polygon points="35,4.8 32.8,10 35,9 37.2,10" fill={accentFill} stroke={stroke} strokeWidth={0.9} />
            {renderPedestal()}
            {/* Lorica Segmentata Torso */}
            <path d="M13 35 C14 27 17 24.2 23 24.2 C29 24.2 32 27 33 35 Z" fill={bodyFill} {...outline} />
            <path d="M14.2 28.4 L31.8 28.4 M13.8 31.6 L32.2 31.6" {...carve} strokeWidth={1.0} />
            {/* Face & Roman Galea Helmet with Transverse Crest */}
            <path d="M16.5 14.5 L29.5 14.5 L29.5 22.8 L16.5 22.8 Z" fill={faceFill} {...outline} />
            {renderEyes(23, 17.6, 2.7, true)}
            <path d="M15.4 15.2 C15.8 9.2 30.2 9.2 30.6 15.2 Z" fill={baseFill} {...outline} />
            <path d="M14.5 10.6 C18 4.8 28 4.8 31.5 10.6 L28.5 11.4 C25.5 8 20.5 8 17.5 11.4 Z" fill={accentFill} {...outline} />
            {/* Rectangular Curved Scutum Shield on Left */}
            <rect x="6.5" y="18.2" width="11.2" height="17.8" rx="1.4" fill={baseFill} {...outline} />
            <path d="M12.1 18.6 L12.1 35.6 M6.9 27.1 L17.3 27.1" stroke={accentFill} strokeWidth={1.2} />
            <circle cx="12.1" cy="27.1" r="2.3" fill={faceFill} stroke={stroke} strokeWidth={1.0} />
          </g>
        )}

        {/* 25g. DOPPELSOELDNER (Дворучник): Landsknecht Feathered Beret & Zweihänder */}
        {type === 'doppelsoeldner' && (
          <g>
            {/* Tall Zweihänder Greatsword behind right shoulder */}
            <path d="M35.5 6 L33.5 31" stroke={faceFill} strokeWidth={2.5} strokeLinecap="round" />
            <path d="M35.5 5.2 L34.2 10 L36.8 10 Z" fill={faceFill} {...outline} strokeWidth={0.9} />
            <path d="M29.2 26.8 L38.2 25.8" stroke={accentFill} strokeWidth={2.2} strokeLinecap="round" />
            <path d="M33.5 26.4 L32.8 35" stroke={stroke} strokeWidth={2.1} strokeLinecap="round" />
            {renderPedestal()}
            {/* Slashed Landsknecht Doublet */}
            <path d="M11.5 35 C12.5 26.8 15.8 24 22 24 C28.2 24 31.5 26.8 32.5 35 Z" fill={bodyFill} {...outline} />
            <path d="M15.2 26 L16.2 33.8 M22 24.4 L22 34.4 M28.8 26 L27.8 33.8" stroke={accentFill} strokeWidth={1.4} />
            {/* Face & Beard */}
            <path d="M15.8 14.5 L28.2 14.5 L28.2 23 L15.8 23 Z" fill={faceFill} {...outline} />
            {renderEyes(22, 17.8, 2.7, true)}
            <path d="M16 20.6 C18.5 22.8 25.5 22.8 28 20.6 L26.5 25 L17.5 25 Z" fill={hairFill} {...outline} />
            {/* Wide Landsknecht Beret & Tall Plume */}
            <path d="M11.8 13.8 C12.8 9.4 31.2 9.4 32.2 13.8 Z" fill={baseFill} {...outline} />
            <path d="M15.5 10.6 C11 5.5 8 7.5 9.8 12.2 C12 9.8 14.5 9.8 16.5 11 Z" fill={accentFill} {...outline} strokeWidth={0.95} />
          </g>
        )}

        {/* 25h. BERSERKER (Берсерк): Wolf-Pelt Brow & Twin Bearded Axes */}
        {type === 'berserker' && (
          <g>
            {/* Left Bearded Axe */}
            <path d="M9.8 11 L13.6 34.5" stroke={stroke} strokeWidth={2.0} strokeLinecap="round" />
            <path d="M10.2 10.6 C4.8 9.2 4.2 15.8 8.2 19.8 L11 16 Z" fill={faceFill} {...outline} />
            {/* Right Bearded Axe */}
            <path d="M36.2 11 L32.4 34.5" stroke={stroke} strokeWidth={2.0} strokeLinecap="round" />
            <path d="M35.8 10.6 C41.2 9.2 41.8 15.8 37.8 19.8 L35 16 Z" fill={faceFill} {...outline} />
            {renderPedestal(true)}
            {/* Fur Cloak & Broad Chest */}
            <path d="M12.2 35 C13.2 26.2 16.4 23.6 23 23.6 C29.6 23.6 32.8 26.2 33.8 35 Z" fill={bodyFill} {...outline} />
            <path d="M13 26.4 L17 29.2 L20 26.6 L23 29.4 L26 26.6 L29 29.2 L33 26.4" stroke={hairFill} strokeWidth={2.0} fill="none" strokeLinejoin="round" />
            {/* Fierce Face & Braided Beard */}
            <path d="M16.2 13.8 L29.8 13.8 L29.8 22.8 L16.2 22.8 Z" fill={faceFill} {...outline} />
            {renderEyes(23, 17, 2.8, true)}
            <path d="M15.8 19.8 L30.2 19.8 L28 27.2 L23 29.6 L18 27.2 Z" fill={hairFill} {...outline} />
            {/* Wolf-Pelt Cap with Short Iron Horns */}
            <path d="M14.8 14 C15.4 8.2 30.6 8.2 31.2 14 Z" fill={baseFill} {...outline} />
            <path d="M16 10.6 C12.5 8 11.8 5.2 13.8 4.8 C15 6.4 16 8.2 17.4 9.6 Z" fill={faceFill} {...outline} strokeWidth={0.95} />
            <path d="M30 10.6 C33.5 8 34.2 5.2 32.2 4.8 C31 6.4 30 8.2 28.6 9.6 Z" fill={faceFill} {...outline} strokeWidth={0.95} />
          </g>
        )}

        {/* 25i. FIRE THROWER (Смоляник): Masked Alchemical Sapper & Pitch Amphora */}
        {type === 'fire_thrower' && (
          <g>
            {/* Glowing Burning Pitch Amphora raised on Right */}
            <path d="M32.5 14.5 C32.5 10.5 34.5 7 35.8 5.6 C36.5 8 38.6 10.4 38 14.5 Z" fill="#F29938" stroke={stroke} strokeWidth={1.0} />
            <path d="M34.2 14 C34.6 11.6 35.5 9.8 36 8.8 C36.6 10.4 37.2 12 36.8 14 Z" fill="#FFF0A8" />
            <path d="M31 15.8 C31 14 39.2 14 39.2 15.8 L38.6 22.8 C38.6 25 31.6 25 31.6 22.8 Z" fill={baseFill} {...outline} />
            <path d="M32.2 19.2 L38 19.2" stroke={accentFill} strokeWidth={1.3} />
            {renderPedestal()}
            {/* Heavy Leather Apron & Cross-Belt */}
            <path d="M12.2 35 C13.2 27.2 16 24.4 22.4 24.4 C28.8 24.4 31.6 27.2 32.6 35 Z" fill={bodyFill} {...outline} />
            <path d="M15 26 L29.4 33.4" stroke={accentFill} strokeWidth={2.0} />
            {/* Hooded Cowl & Bronze Visor Mask */}
            <path d="M14.2 15.2 C14.6 8.6 30.2 8.6 30.6 15.2 L29.6 24.2 L15.2 24.2 Z" fill={baseFill} {...outline} />
            <path d="M16.8 14.8 L28 14.8 L28 22.6 L16.8 22.6 Z" fill={faceFill} {...outline} />
            <rect x="17.8" y="16.2" width="9.2" height="2.4" rx="1" fill={stroke} />
            <circle cx="20.2" cy="17.4" r="0.9" fill="#F29938" />
            <circle cx="24.6" cy="17.4" r="0.9" fill="#F29938" />
            <path d="M19.5 20.6 L25.3 20.6" stroke={stroke} strokeWidth={1.2} strokeLinecap="round" />
          </g>
        )}

        {/* 26. SKELETON (Скелет): Raised Norse Draugr Skull Warrior */}
        {type === 'skeleton' && (
          <g>
            {/* Notched Short Cleaver on Right */}
            <path d="M33.8 13 L33.8 35.5" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" />
            <path d="M33.8 12 C37.5 12 38.5 16.5 36.2 19.5 L33.8 19.5 Z" fill={faceFill} {...outline} />
            {renderPedestal(true)}
            {/* Ribcage Torso */}
            <path d="M14.5 35 L15.8 25.5 L27.2 25.5 L28.5 35 Z" fill={baseFill} {...outline} />
            <path d="M21.5 26 L21.5 34.2 M17.2 27.8 L25.8 27.8 M16.8 30.5 L26.2 30.5 M17.2 33 L25.8 33" {...carve} strokeWidth={1.2} />
            {/* Carved Norse Skull */}
            <path
              d="M15.2 14.5 C15.2 9 27.8 9 27.8 14.5 L27.2 20.5 L25.2 21.8 L25.2 25 L17.8 25 L17.8 21.8 L15.8 20.5 Z"
              fill={faceFill}
              {...outline}
            />
            {/* Hollow Eye Sockets & Pinpoint Glow */}
            <circle cx="19" cy="16.5" r="2.1" fill={eyeWhite} stroke={carveLine} strokeWidth={0.8} />
            <circle cx="24" cy="16.5" r="2.1" fill={eyeWhite} stroke={carveLine} strokeWidth={0.8} />
            <circle cx="19" cy="16.5" r="0.9" fill={magicFill} />
            <circle cx="24" cy="16.5" r="0.9" fill={magicFill} />
            {/* Nasal Cavity & Jaw Teeth */}
            <path d="M21.5 18.6 L20.6 20.5 L22.4 20.5 Z" fill={carveLine} />
            <path d="M18.8 22.8 L24.2 22.8 M20 22 L20 24.8 M21.5 22 L21.5 24.8 M23 22 L23 24.8" {...carve} strokeWidth={0.85} />
            {/* Cracked Iron Cap */}
            <path d="M14.5 13.5 C15.2 8.2 27.8 8.2 28.5 13.5 Z" fill={baseFill} {...outline} />
          </g>
        )}

        {/* 27. ELEMENTAL PAWN (Елементальний пішак): Carved Runic Stone-Flame Golem Pawn */}
        {type === 'elemental_pawn' && (
          <g>
            {renderPedestal(true)}
            {/* Swirling Flame Aura Crest */}
            <path
              d="M15.5 14.5 C14.5 9.5 18 7.5 19.8 9.2 C21 5.5 22.5 4 22.5 4 C22.5 4 24 5.5 25.2 9.2 C27 7.5 30.5 9.5 29.5 14.5 Z"
              fill={magicFill}
              {...outline}
            />
            {/* Runic Monolith Body */}
            <path d="M13 35 L15 24.5 L30 24.5 L32 35 Z" fill={bodyFill} {...outline} />
            <path d="M22.5 26.5 L25.5 30 L22.5 33.5 L19.5 30 Z" fill={magicFill} {...outline} strokeWidth={1} />
            {/* Carved Stone Mask Face */}
            <path d="M16 14.5 L29 14.5 L28 24.2 L22.5 26 L17 24.2 Z" fill={faceFill} {...outline} />
            <ellipse cx="19.6" cy="18" rx="1.6" ry="1.05" fill={magicFill} stroke={carveLine} strokeWidth={0.65} />
            <ellipse cx="25.4" cy="18" rx="1.6" ry="1.05" fill={magicFill} stroke={carveLine} strokeWidth={0.65} />
            <path d="M18.5 21.8 L22.5 23.2 L26.5 21.8" {...carve} strokeWidth={1.2} />
          </g>
        )}

        {/* 28. NECROMANCER (Некромант): Horned-Skull Seer with Dread Staff */}
        {type === 'necromancer' && (
          <g>
            {/* Skull-Topped Galdr Staff on Right */}
            <path d="M35.5 12.5 L35.5 36.5" stroke={stroke} strokeWidth={2} strokeLinecap="round" />
            <circle cx="35.5" cy="9.5" r="3" fill={faceFill} {...outline} />
            <circle cx="34.5" cy="9.2" r="0.7" fill={carveLine} />
            <circle cx="36.5" cy="9.2" r="0.7" fill={carveLine} />
            {renderPedestal()}
            {/* Dark Mantle & Bone Clasp */}
            <path d="M11.5 35 C12.5 28 15.2 24.5 21.5 24.5 C27.8 24.5 30.5 28 31.5 35 Z" fill={bodyFill} {...outline} />
            <path d="M19 28.5 L24 31.5 M24 28.5 L19 31.5" stroke={magicFill} strokeWidth={1.6} strokeLinecap="round" />
            {/* Face & Grim Forked Beard */}
            <path d="M15 15 L28 15 L28 22.8 L15 22.8 Z" fill={faceFill} {...outline} />
            {renderEyes(21.5, 17.8, 2.8, true)}
            <path
              d="M14.8 21 C17.5 20 25.5 20 28.2 21 L26.5 30.8 L21.5 28.2 L16.5 30.8 Z"
              fill={hairFill}
              {...outline}
            />
            {/* Horned Skull Crown */}
            <path d="M14.2 14.5 C10 12 9 8.2 11.2 5.2 C12 8.2 13.8 10 16 11 Z" fill={baseFill} {...outline} />
            <path d="M28.8 14.5 C33 12 34 8.2 31.8 5.2 C31 8.2 29.2 10 27 11 Z" fill={baseFill} {...outline} />
            <path d="M14.2 15.2 C14.8 9.2 28.2 9.2 28.8 15.2 Z" fill={baseFill} {...outline} />
            <circle cx="21.5" cy="11.5" r="1.8" fill={magicFill} {...outline} strokeWidth={0.9} />
          </g>
        )}

        {/* 29. ELEMENTALIST (Елементаліст): Storm-Crowned Norse Runemaster with Elemental Orb */}
        {type === 'elementalist' && (
          <g>
            {/* Swirling Orb Staff on Left */}
            <path d="M9.5 14 L9.5 36.5" stroke={stroke} strokeWidth={1.9} strokeLinecap="round" />
            <circle cx="9.5" cy="10.2" r="3.4" fill={magicFill} {...outline} />
            <path d="M7.5 10.2 Q9.5 7.8 11.5 10.2 Q9.5 12.6 7.5 10.2" fill="none" stroke="#FFFDF8" strokeWidth={0.9} />
            {renderPedestal()}
            {/* Runic Vestments */}
            <path d="M13 35 C14 28 16.5 24.5 22.8 24.5 C29 24.5 31.5 28 32.5 35 Z" fill={bodyFill} {...outline} />
            {/* Face & Braided Beard */}
            <path d="M16 14.8 L29.5 14.8 L29.5 22.8 L16 22.8 Z" fill={faceFill} {...outline} />
            {renderEyes(22.8, 17.6, 2.8, true)}
            <path
              d="M15.8 21 C18.5 20 27 20 29.8 21 L27.5 31.2 L22.8 32.8 L18 31.2 Z"
              fill={hairFill}
              {...outline}
            />
            {/* Elemental Flame/Lightning Diadem */}
            <path
              d="M14.8 15.2 L13.5 8.5 L18.8 11.2 L22.8 5.2 L26.8 11.2 L32 8.5 L30.8 15.2 Z"
              fill={magicFill}
              {...outline}
            />
          </g>
        )}

        {/* 30. ILLUSIONIST (Ілюзіоніст): Twin-Mask Loki Trickster with Mirror Prism */}
        {type === 'illusionist' && (
          <g>
            {renderPedestal()}
            {/* Layered Cloak */}
            <path d="M12 35 C13 28 15.8 24.5 22.5 24.5 C29.2 24.5 32 28 33 35 Z" fill={bodyFill} {...outline} />
            <path d="M22.5 25 L26 30 L22.5 34.5 L19 30 Z" fill={magicFill} {...outline} strokeWidth={1} />
            {/* Half-Shadowed Trickster Face */}
            <path d="M15.6 14.8 L29.4 14.8 L28.8 23.2 C26.2 26 18.8 26 16.2 23.2 Z" fill={faceFill} {...outline} />
            <path d="M22.5 14.8 L29.4 14.8 L28.8 23.2 C26.2 25.5 24 25.5 22.5 25.5 Z" fill={deepShadowColor} />
            {renderEyes(22.5, 17.8, 2.9, false)}
            <path d="M19.8 21.8 Q22.5 23.2 25.2 21.8" {...carve} strokeWidth={1.15} />
            {/* Crescent Trickster Horns / Hood */}
            <path
              d="M14.5 15.2 C11.5 11.5 12 6.8 16.5 5.2 C16.5 8.8 18.8 10.5 22.5 10.5 C26.2 10.5 28.5 8.8 28.5 5.2 C33 6.8 33.5 11.5 30.5 15.2 Z"
              fill={baseFill}
              {...outline}
            />
          </g>
        )}

        {/* 31. MAGE (Маг): Elder Norse Arch-Vitki in Pointed Hat with Storm Staff */}
        {type === 'mage' && (
          <g>
            {/* Storm Crystal Staff */}
            <path d="M35.5 13 L35.5 36.5" stroke={stroke} strokeWidth={2} strokeLinecap="round" />
            <path d="M35.5 5.2 L38.5 9.5 L35.5 13.8 L32.5 9.5 Z" fill={magicFill} {...outline} />
            {renderPedestal()}
            {/* Robes */}
            <path d="M11.8 35 C12.8 28 15.5 24.5 21.5 24.5 C27.5 24.5 30.2 28 31.2 35 Z" fill={bodyFill} {...outline} />
            {/* Elder Face & Long Wizard Beard */}
            <path d="M15 15.2 L28 15.2 L28 22.8 L15 22.8 Z" fill={faceFill} {...outline} />
            {renderEyes(21.5, 18, 2.8, true)}
            <path
              d="M14.8 21.2 C17.8 20.2 25.2 20.2 28.2 21.2 L26 33.2 L21.5 34.4 L17 33.2 Z"
              fill={hairFill}
              {...outline}
            />
            {/* Tall Pointed Norse Vitki Hat */}
            <path d="M10.5 15.5 L32.5 15.5 L28 13 L23 4.2 L15.2 13 Z" fill={baseFill} {...outline} />
            <path d="M16.2 12.8 L26.8 12.8" stroke={magicFill} strokeWidth={1.6} strokeLinecap="round" />
          </g>
        )}

        {/* 32. WARLOCK (Чаклун): Shadow-Horned Galdr Warlock with 3 Arcane Bolts */}
        {type === 'warlock' && (
          <g>
            {renderPedestal()}
            {/* 3 Hovering Arcane Bolts */}
            <path d="M8.5 8.5 L11 11.5 L8.5 14.5 L6 11.5 Z" fill={magicFill} {...outline} strokeWidth={0.9} />
            <path d="M22.5 2.8 L24.8 5.8 L22.5 8.8 L20.2 5.8 Z" fill={magicFill} {...outline} strokeWidth={0.9} />
            <path d="M36.5 8.5 L39 11.5 L36.5 14.5 L34 11.5 Z" fill={magicFill} {...outline} strokeWidth={0.9} />
            {/* Jagged Collar & Robe */}
            <path d="M11.8 35 C12.8 28 15.8 24.2 22.5 24.2 C29.2 24.2 32.2 28 33.2 35 Z" fill={bodyFill} {...outline} />
            <path d="M12.8 25.5 L17.5 29 L22.5 25.8 L27.5 29 L32.2 25.5" {...carve} strokeWidth={1.3} />
            {/* Grim Face & Pointed Beard */}
            <path d="M15.6 15.2 L29.4 15.2 L29.4 22.8 L15.6 22.8 Z" fill={faceFill} {...outline} />
            {renderEyes(22.5, 17.8, 3.0, true)}
            <path
              d="M15.8 21.2 C18.8 20 26.2 20 29.2 21.2 L25.5 31.2 L22.5 33.2 L19.5 31.2 Z"
              fill={hairFill}
              {...outline}
            />
            {/* Jagged Warlock Helm */}
            <path d="M14.2 15.4 L12 9.8 L18.5 12.2 L22.5 9.2 L26.5 12.2 L33 9.8 L30.8 15.4 Z" fill={baseFill} {...outline} />
          </g>
        )}

        {/* 33. ILLUSORY QUEEN (Ілюзорний ферзь): Spectral Mirage Shieldmaiden Queen */}
        {type === 'illusory_queen' && (
          <g opacity={0.9}>
            {renderPedestal(true)}
            {/* Spectral Veil Aura */}
            <path
              d="M10.5 34.5 C11.5 24 14.5 16.5 22.5 15.5 C30.5 16.5 33.5 24 34.5 34.5 Z"
              fill={magicFill}
              fillOpacity={0.34}
              stroke={magicFill}
              strokeWidth={1.2}
              strokeDasharray="2.5 1.8"
            />
            {/* Phantom Queen Silhouette & Braids */}
            <path d="M13 35 C14 28.2 16.5 24.8 22.5 24.8 C28.5 24.8 31 28.2 32 35 Z" fill={bodyFill} {...outline} />
            <path d="M14.5 16.5 L13.2 30.5 L16.2 30.5 L17 21.5 Z" fill={magicFill} {...outline} strokeWidth={1} />
            <path d="M30.5 16.5 L31.8 30.5 L28.8 30.5 L28 21.5 Z" fill={magicFill} {...outline} strokeWidth={1} />
            {/* Face & Luminous Eyes */}
            <path d="M16.2 14.5 L28.8 14.5 L28.2 23.2 C26 25.8 19 25.8 16.8 23.2 Z" fill={faceFill} {...outline} />
            <ellipse cx="19.6" cy="17.8" rx="1.45" ry="1" fill={magicFill} stroke={carveLine} strokeWidth={0.65} />
            <ellipse cx="25.4" cy="17.8" rx="1.45" ry="1" fill={magicFill} stroke={carveLine} strokeWidth={0.65} />
            <path d="M20.2 21.5 Q22.5 22.6 24.8 21.5" {...carve} strokeWidth={1.1} />
            {/* 5-Point Phantom Coronet */}
            <path
              d="M14.2 14.8 L12.2 8 L16.8 11.4 L18.8 6.8 L21 11.2 L22.5 5.6 L24 11.2 L26.2 6.8 L28.2 11.4 L32.8 8 L30.8 14.8 Z"
              fill={magicFill}
              {...outline}
            />
          </g>
        )}

        {/* 34. CARAVANEER (Караванщик): Norse Merchant Traveler with Fur Hat, Gold Satchel & Walking Staff */}
        {type === 'caravaneer' && (
          <g>
            {/* Walking Staff on Left */}
            <path d="M10.5 10.5 L10.5 36.5" stroke={stroke} strokeWidth={1.9} strokeLinecap="round" />
            <circle cx="10.5" cy="8.8" r="2.2" fill={accentFill} {...outline} />
            {renderPedestal()}
            {/* Fur-Trimmed Merchant Cloak & Chest Pack */}
            <path d="M13 35 C14 28 16.8 24.5 23 24.5 C29.2 24.5 32 28 33 35 Z" fill={bodyFill} {...outline} />
            <path d="M16 25.5 L30 25.5 L29 33.8 L17 33.8 Z" fill={baseFill} {...outline} />
            <circle cx="23" cy="29.6" r="2.4" fill={accentFill} {...outline} />
            {/* Face & Merchant Beard */}
            <path d="M16.4 14.8 L29.6 14.8 L29.6 22.5 L16.4 22.5 Z" fill={faceFill} {...outline} />
            {renderEyes(23, 17.6, 2.8, false)}
            <path
              d="M16.2 20.8 C19 19.8 27 19.8 29.8 20.8 L27.6 27.5 L23 28.8 L18.4 27.5 Z"
              fill={hairFill}
              {...outline}
            />
            {/* Wide-Brimmed Norse Traveler Fur Cap */}
            <path d="M12.5 15.2 L33.5 15.2 C32.2 10.2 28 8 23 8 C18 8 13.8 10.2 12.5 15.2 Z" fill={baseFill} {...outline} />
            <path d="M15.5 13.2 L30.5 13.2" stroke={accentFill} strokeWidth={1.5} strokeLinecap="round" />
          </g>
        )}

        {/* 35. THIEF (Злодій): Hooded Norse Rogue with Lower Mask, Dagger & Gold Coin Sack */}
        {type === 'thief' && (
          <g>
            {/* Curved Dagger on Right */}
            <path d="M34 25 L34 35.5" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" />
            <path d="M31.5 25 L36.5 25" stroke={accentFill} strokeWidth={1.6} strokeLinecap="round" />
            <path d="M34 12.5 L36.6 19.5 L35.2 25 L32.8 25 L32.5 18.8 Z" fill={faceFill} {...outline} />
            {renderPedestal()}
            {/* Cloaked Rogue Torso & Loot Sack */}
            <path d="M11.8 35 C12.8 28 15.6 24.5 22 24.5 C28.4 24.5 31.2 28 32.2 35 Z" fill={bodyFill} {...outline} />
            <circle cx="15.8" cy="30.2" r="3.6" fill={accentFill} {...outline} />
            <path d="M14.5 27.2 L17.1 27.2" stroke={carveLine} strokeWidth={1.1} />
            {/* Cowl / Mask Covering Lower Face */}
            <path d="M14.5 15.2 C14.5 8.8 29.5 8.8 29.5 15.2 L28.8 24.2 C25.8 26 18.2 26 15.2 24.2 Z" fill={baseFill} {...outline} />
            <rect x="16.2" y="14.8" width="11.6" height="4.8" rx="1.2" fill={faceFill} stroke={stroke} strokeWidth={0.85} />
            {renderEyes(22, 17.2, 2.7, true)}
            {/* Cloth Mask Fold */}
            <path d="M16 20.2 L28 20.2 L27 24.8 L17 24.8 Z" fill={hairFill} {...outline} />
          </g>
        )}

        {/* 36. RANGER (Рейнджер): Wolf-Hooded Norse Hunter with Longbow & Quiver */}
        {type === 'ranger' && (
          <g>
            {/* Longbow Arch on Right */}
            <path d="M32.5 6.5 Q39.5 20.5 32.5 34.5" fill="none" stroke={accentFill} strokeWidth={2.2} strokeLinecap="round" />
            <path d="M32.5 7 L32.5 34" stroke={stroke} strokeWidth={1} />
            {/* Quiver Fletching */}
            <path d="M12.5 9.5 L15.8 14.5 M10.2 11.2 L14.5 15.5" stroke={accentFill} strokeWidth={1.8} strokeLinecap="round" />
            {renderPedestal()}
            {/* Forest Cloak */}
            <path d="M12 35 C13 28 15.5 24.5 22 24.5 C28.5 24.5 31 28 32 35 Z" fill={bodyFill} {...outline} />
            <path d="M16.5 25 L22 33.5 L27.5 25" {...carve} strokeWidth={1.3} />
            {/* Face & Hunter Beard */}
            <path d="M15.8 15 L28.2 15 L28.2 22.8 L15.8 22.8 Z" fill={faceFill} {...outline} />
            {renderEyes(22, 17.8, 2.8, true)}
            <path d="M15.8 21.2 C18.5 20.2 25.5 20.2 28.2 21.2 L25.5 28.5 L22 29.8 L18.5 28.5 Z" fill={hairFill} {...outline} />
            {/* Wolf-Eared Ranger Hood */}
            <path d="M14.2 15.5 L13 8.2 L18.2 11 L22 9.2 L25.8 11 L31 8.2 L29.8 15.5 Z" fill={baseFill} {...outline} />
          </g>
        )}

        {/* 37. ARCANE ARCHER (Чарівний стрілок): Runic Bowmaster with Glowing Arrow */}
        {type === 'arcane_archer' && (
          <g>
            {/* Glowing Arcane Bow on Right */}
            <path d="M32 6.5 Q40 20.5 32 34.5" fill="none" stroke={magicFill} strokeWidth={2.4} strokeLinecap="round" />
            <path d="M32 7 L32 34" stroke={magicFill} strokeWidth={1.1} />
            {/* Floating Arcane Arrow */}
            <path d="M7.5 14.5 L14.5 9.5" stroke={magicFill} strokeWidth={2} strokeLinecap="round" />
            <path d="M13 8 L16.2 8.5 L15 11.6 Z" fill={magicFill} {...outline} strokeWidth={0.8} />
            {renderPedestal(true)}
            {/* Rune Chestplate */}
            <path d="M12 35 C13 28 15.5 24.5 22 24.5 C28.5 24.5 31 28 32 35 Z" fill={bodyFill} {...outline} />
            <path d="M22 26 L24.5 29.8 L22 33.5 L19.5 29.8 Z" fill={magicFill} {...outline} strokeWidth={0.9} />
            {/* Face & Crowned Hood */}
            <path d="M15.8 15 L28.2 15 L28.2 22.8 L15.8 22.8 Z" fill={faceFill} {...outline} />
            {renderEyes(22, 17.8, 2.8, true)}
            <path d="M16 21.2 C18.5 20.2 25.5 20.2 28 21.2 L25.2 28.2 L22 29.6 L18.8 28.2 Z" fill={hairFill} {...outline} />
            <path d="M14.2 15.4 L15.5 8.5 L22 10.6 L28.5 8.5 L29.8 15.4 Z" fill={baseFill} {...outline} />
            <circle cx="22" cy="12" r="1.7" fill={magicFill} {...outline} strokeWidth={0.8} />
          </g>
        )}

        {/* 38. TRAPPER (Трапер): Norse Stalker with Fur Cap & Bear-Trap Claws */}
        {type === 'trapper' && (
          <g>
            {renderPedestal()}
            {/* Fur-Lined Trapper Coat */}
            <path d="M11.8 35 C12.8 28 15.6 24.5 22.5 24.5 C29.4 24.5 32.2 28 33.2 35 Z" fill={bodyFill} {...outline} />
            {/* Toothed Iron Trap Emblem on Chest */}
            <path d="M17.5 31.5 C18.5 27.5 26.5 27.5 27.5 31.5 Z" fill={baseFill} {...outline} strokeWidth={1} />
            <path d="M19 29.5 L20.2 27.5 L21.4 29.5 L22.5 27.2 L23.6 29.5 L24.8 27.5 L26 29.5" {...carve} strokeWidth={1.1} />
            {/* Face & Scruffy Beard */}
            <path d="M16 15 L29 15 L29 22.5 L16 22.5 Z" fill={faceFill} {...outline} />
            {renderEyes(22.5, 17.6, 2.8, true)}
            <path d="M15.8 20.8 C18.5 19.8 26.5 19.8 29.2 20.8 L27.2 26.5 L22.5 27.5 L17.8 26.5 Z" fill={hairFill} {...outline} />
            {/* Thick Fur Pelt Hat with Tail */}
            <path d="M13.5 15.5 C14.5 9.2 30.5 9.2 31.5 15.5 Z" fill={hairFill} {...outline} />
            <path d="M11.5 14 L14.5 14 L13 21.5 L10.2 19.5 Z" fill={hairFill} {...outline} />
            <circle cx="22.5" cy="11.5" r="1.8" fill={accentFill} {...outline} strokeWidth={0.85} />
          </g>
        )}

        {/* 39. BUILDER (Будівельник): Norse Carpenter with Heavy Hammer & Timber Shield */}
        {type === 'builder' && (
          <g>
            {/* Carpenter Mallet on Right */}
            <path d="M34.5 14 L34.5 36" stroke={stroke} strokeWidth={2} strokeLinecap="round" />
            <rect x="30.5" y="9" width="8" height="5.2" rx="1" fill={accentFill} {...outline} />
            {renderPedestal()}
            {/* Apron & Torso */}
            <path d="M11.8 35 C12.8 28 15.5 24.5 21.8 24.5 C28.1 24.5 30.8 28 31.8 35 Z" fill={bodyFill} {...outline} />
            <rect x="17.2" y="25.5" width="9.2" height="9" rx="1" fill={baseFill} {...outline} strokeWidth={1} />
            {/* Face & Broad Beard */}
            <path d="M15.4 14.8 L28.2 14.8 L28.2 22.5 L15.4 22.5 Z" fill={faceFill} {...outline} />
            {renderEyes(21.8, 17.5, 2.7, false)}
            <path d="M15.2 20.8 C18 19.8 25.6 19.8 28.4 20.8 L26.6 28.5 L21.8 29.8 L17 28.5 Z" fill={hairFill} {...outline} />
            {/* Iron-Banded Work Cap */}
            <path d="M14 15 C14.5 9.8 29.1 9.8 29.6 15 Z" fill={baseFill} {...outline} />
            <path d="M13 15 L30.6 15" stroke={accentFill} strokeWidth={1.8} strokeLinecap="round" />
          </g>
        )}

        {/* 40. STONE PAWN (Кам'яний пішак): Chiseled Runestone Golem Pawn */}
        {type === 'stone_pawn' && (
          <g>
            {renderPedestal()}
            {/* Blocky Carved Stone Torso */}
            <path d="M12.5 35 L14.5 24 L30.5 24 L32.5 35 Z" fill={baseFill} {...outline} />
            <path d="M17.5 27.5 L27.5 27.5 M22.5 25 L22.5 33.5" stroke={accentFill} strokeWidth={1.4} />
            {/* Blocky Stone Golem Head */}
            <path d="M15.5 11 L29.5 11 L30.5 23.5 L22.5 25.2 L14.5 23.5 Z" fill={bodyFill} {...outline} />
            <path d="M16 11 L22.5 6.5 L29 11 Z" fill={accentFill} {...outline} />
            {/* Deep-Set Golem Eyes & Crack */}
            <rect x="17.5" y="15.2" width="3.2" height="2" rx="0.5" fill={accentFill} stroke={carveLine} strokeWidth={0.7} />
            <rect x="24.3" y="15.2" width="3.2" height="2" rx="0.5" fill={accentFill} stroke={carveLine} strokeWidth={0.7} />
            <path d="M18.5 20.8 L26.5 20.8" {...carve} strokeWidth={1.3} />
          </g>
        )}

        {/* 41. IRON PAWN (Залізний пішак): Riveted Ironclad Colossus Pawn */}
        {type === 'iron_pawn' && (
          <g>
            {renderPedestal(true)}
            {/* Heavy Riveted Shoulder & Chest Armor */}
            <path d="M11 35 L13.5 23.5 L31.5 23.5 L34 35 Z" fill={bodyFill} {...outline} />
            <path d="M16 25.5 L29 25.5 L27 33.5 L18 33.5 Z" fill={accentFill} {...outline} />
            <circle cx="17.5" cy="28" r="0.9" fill={carveLine} />
            <circle cx="27.5" cy="28" r="0.9" fill={carveLine} />
            {/* Iron Greathelm Faceplate */}
            <path d="M14.8 11 C15.2 6.2 29.8 6.2 30.2 11 L30.2 23.2 L22.5 25.5 L14.8 23.2 Z" fill={baseFill} {...outline} />
            <path d="M16.5 14.8 L28.5 14.8 L28.5 18.2 L16.5 18.2 Z" fill={deepShadowColor} stroke={stroke} strokeWidth={0.9} />
            <circle cx="19.5" cy="16.5" r="1.2" fill={magicFill} />
            <circle cx="25.5" cy="16.5" r="1.2" fill={magicFill} />
            <path d="M22.5 8.5 L22.5 24" stroke={accentFill} strokeWidth={1.4} />
          </g>
        )}

        {/* 42. WARD MAGE (Маг захисту): Aegis Rune-Seer with Protective Shield & Staff */}
        {type === 'ward_mage' && (
          <g>
            {/* Aegis Staff on Left */}
            <path d="M9.5 13 L9.5 36.5" stroke={stroke} strokeWidth={1.9} strokeLinecap="round" />
            <path d="M9.5 5.5 L13.5 8.5 L12 13.2 L7 13.2 L5.5 8.5 Z" fill={magicFill} {...outline} />
            {renderPedestal()}
            {/* Robe & Glowing Ward Emblem */}
            <path d="M13 35 C14 28 16.5 24.5 22.8 24.5 C29 24.5 31.5 28 32.5 35 Z" fill={bodyFill} {...outline} />
            <path d="M22.8 26 L26.2 28.2 L25.2 32.8 L22.8 34.4 L20.4 32.8 L19.4 28.2 Z" fill={magicFill} {...outline} strokeWidth={1} />
            {/* Elder Face & Beard */}
            <path d="M16 14.8 L29.5 14.8 L29.5 22.8 L16 22.8 Z" fill={faceFill} {...outline} />
            {renderEyes(22.8, 17.6, 2.8, false)}
            <path d="M16 21 C18.8 20 26.8 20 29.6 21 L27 29.5 L22.8 31 L18.6 29.5 Z" fill={hairFill} {...outline} />
            {/* Runic Ward Circlet Crown */}
            <path d="M14.5 15.2 L15 9.8 L19.2 12 L22.8 7.2 L26.4 12 L30.6 9.8 L31.1 15.2 Z" fill={baseFill} {...outline} />
            <circle cx="22.8" cy="11.5" r="1.5" fill={magicFill} />
          </g>
        )}

        {/* 43. SCULPTOR (Скульптор): Stone-Carving Master with Chisel, Hammer & Golem Crest */}
        {type === 'sculptor' && (
          <g>
            {/* Sculpting Chisel on Left */}
            <path d="M9.5 14 L9.5 36" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" />
            <path d="M7.5 14 L11.5 14 L10.2 7.5 L8.8 7.5 Z" fill={accentFill} {...outline} />
            {/* Sculptor Hammer on Right */}
            <path d="M35.5 14 L35.5 36" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" />
            <rect x="32" y="9" width="7" height="4.8" rx="0.8" fill={baseFill} {...outline} />
            {renderPedestal()}
            {/* Craftsman Vestments */}
            <path d="M12.5 35 C13.5 28 16.2 24.5 22.5 24.5 C28.8 24.5 31.5 28 32.5 35 Z" fill={bodyFill} {...outline} />
            <path d="M17.5 26.5 L27.5 26.5 L26 33.8 L19 33.8 Z" fill={accentFill} {...outline} strokeWidth={1} />
            {/* Face & Braided Artisan Beard */}
            <path d="M16 14.8 L29 14.8 L29 22.5 L16 22.5 Z" fill={faceFill} {...outline} />
            {renderEyes(22.5, 17.6, 2.8, false)}
            <path d="M16 20.8 C18.8 19.8 26.2 19.8 29 20.8 L26.8 29.8 L22.5 31.2 L18.2 29.8 Z" fill={hairFill} {...outline} />
            {/* Runic Artisan Beret / Crown */}
            <path d="M13.5 15 C14.5 8.5 30.5 8.5 31.5 15 Z" fill={baseFill} {...outline} />
            <rect x="19" y="10.2" width="7" height="2.4" rx="0.8" fill={accentFill} {...outline} strokeWidth={0.8} />
          </g>
        )}

        {/* 44. MERCHANT (Торговець): Gilded Norse Guildmaster with Crowned Fur Hat & Gold Scales */}
        {type === 'merchant' && (
          <g>
            {/* Guild Scale Staff on Left */}
            <path d="M9.5 10.5 L9.5 36.5" stroke={stroke} strokeWidth={1.9} strokeLinecap="round" />
            <path d="M5.5 10.5 L13.5 10.5" stroke={accentFill} strokeWidth={1.8} strokeLinecap="round" />
            <circle cx="6.2" cy="14" r="1.8" fill={accentFill} {...outline} strokeWidth={0.8} />
            <circle cx="12.8" cy="14" r="1.8" fill={accentFill} {...outline} strokeWidth={0.8} />
            {renderPedestal()}
            {/* Rich Fur-Collared Mantle & Gold Coin Chest */}
            <path d="M12.5 35 C13.5 27.5 16.5 24 23 24 C29.5 24 32.5 27.5 33.5 35 Z" fill={bodyFill} {...outline} />
            <path d="M16 25 L30 25 L29.2 34 L16.8 34 Z" fill={accentFill} {...outline} />
            <path d="M18 28.5 L28 28.5" {...carve} strokeWidth={1.1} />
            <circle cx="23" cy="30.8" r="2.2" fill={baseFill} {...outline} strokeWidth={0.9} />
            {/* Face & Noble Merchant Beard */}
            <path d="M16.2 14.5 L29.8 14.5 L29.8 22.5 L16.2 22.5 Z" fill={faceFill} {...outline} />
            {renderEyes(23, 17.5, 2.8, false)}
            <path
              d="M16 20.8 C19 19.6 27 19.6 30 20.8 L27.8 27.8 L23 29.2 L18.2 27.8 Z"
              fill={hairFill}
              {...outline}
            />
            {/* Gilded Guildmaster Fur Cap with Crown Crest */}
            <path d="M13 15 L33 15 C31.8 9.2 28 7 23 7 C18 7 14.2 9.2 13 15 Z" fill={baseFill} {...outline} />
            <path d="M18.5 7.5 L20.5 4.2 L23 6.8 L25.5 4.2 L27.5 7.5 Z" fill={accentFill} {...outline} />
            <path d="M15 13 L31 13" stroke={accentFill} strokeWidth={1.6} strokeLinecap="round" />
          </g>
        )}

        {/* 45. DIGGER (Копач): Norse Miner with Pickaxe, Iron-Banded Lantern Helm & Gold Ore */}
        {type === 'digger' && (
          <g>
            {/* Mining Pickaxe on Right */}
            <path d="M35 12 L35 36.2" stroke={stroke} strokeWidth={2} strokeLinecap="round" />
            <path
              d="M29.2 10.8 Q35 7.2 40.2 12.2 L38.6 13.6 Q34.8 10.5 30.2 12.6 Z"
              fill={accentFill}
              {...outline}
            />
            {renderPedestal()}
            {/* Sturdy Miner Tunic & Leather Apron */}
            <path d="M11.5 35 C12.5 28 15.2 24.5 21.8 24.5 C28.4 24.5 31.1 28 32.1 35 Z" fill={bodyFill} {...outline} />
            <path d="M16.5 25.5 L27.1 25.5 L26.3 34 L17.3 34 Z" fill={baseFill} {...outline} strokeWidth={1} />
            {/* Face & Thick Miner Beard */}
            <path d="M15.2 14.8 L28.4 14.8 L28.4 22.5 L15.2 22.5 Z" fill={faceFill} {...outline} />
            {renderEyes(21.8, 17.6, 2.7, true)}
            <path
              d="M15 20.8 C17.8 19.8 25.8 19.8 28.6 20.8 L26.8 28.2 L21.8 29.6 L16.8 28.2 Z"
              fill={hairFill}
              {...outline}
            />
            {/* Iron-Rimmed Miner Helmet with Glowing Lantern Gem */}
            <path d="M13.5 15 C14.2 8.2 29.4 8.2 30.1 15 Z" fill={baseFill} {...outline} />
            <path d="M12.6 15 L31 15" stroke={accentFill} strokeWidth={1.7} strokeLinecap="round" />
            <circle cx="21.8" cy="11.4" r="2.1" fill={accentFill} {...outline} strokeWidth={0.9} />
          </g>
        )}

        {/* 46. RECRUIT (Рекрут): Young Norse Initiate with Practice Spear, Wool Cape & Potential Crest */}
        {type === 'recruit' && (
          <g>
            {/* Practice Spear on Right */}
            <path d="M35.2 10 L35.2 36.2" stroke={stroke} strokeWidth={1.7} strokeLinecap="round" />
            <path d="M33.2 11.2 L35.2 5.2 L37.2 11.2 Z" fill={baseFill} {...outline} />
            {renderPedestal(true)}
            {/* Simple Tunic & Diagonal Leather Strap */}
            <path d="M12.4 35 C13.4 28.4 16 25 22 25 C28 25 30.6 28.4 31.6 35 Z" fill={bodyFill} {...outline} />
            <path d="M15.5 25.8 L28 34.4" stroke={accentFill} strokeWidth={2} strokeLinecap="round" />
            {/* Buckler Crest on Chest */}
            <circle cx="22" cy="30" r="2.3" fill={accentFill} {...outline} strokeWidth={0.9} />
            {/* Youthful Clean-Shaven Face */}
            <path d="M15.8 14.8 L28.2 14.8 L28.2 23.6 C26.2 25.4 17.8 25.4 15.8 23.6 Z" fill={faceFill} {...outline} />
            {renderEyes(22, 18.6, 2.7, false)}
            <path d="M19.8 21.8 Q22 22.8 24.2 21.8" {...carve} strokeWidth={0.9} />
            {/* Open Leather Recruit Cap */}
            <path d="M14.2 15.5 C15 9.2 29 9.2 29.8 15.5 Z" fill={hairFill} {...outline} />
            <path d="M14.2 15.5 L29.8 15.5" stroke={accentFill} strokeWidth={1.4} strokeLinecap="round" />
          </g>
        )}

        {/* 47. ADVENTURER (Шукач пригод): Hooded Wanderer with Shortbow, Quiver & Arcane Runestone */}
        {type === 'adventurer' && (
          <g>
            {/* Shortbow Arc on Left */}
            <path d="M9.8 8.5 Q4.2 21 9.8 33.5" fill="none" stroke={accentFill} strokeWidth={2} strokeLinecap="round" />
            <path d="M9.8 8.5 L9.8 33.5" stroke={carveLine} strokeWidth={0.85} opacity={0.85} />
            {/* Quiver & Arcane Runeblade Tip on Right */}
            <path d="M31.5 11 L36.5 8.5 L34.2 22 L30.2 21 Z" fill={baseFill} {...outline} />
            <path d="M32.8 9 L35.2 6.8" stroke={magicFill} strokeWidth={1.6} strokeLinecap="round" />
            {renderPedestal()}
            {/* Traveler Cloak & Compass Brooch */}
            <path d="M12.2 35 C13.2 27.5 16 24 22.5 24 C29 24 31.8 27.5 32.8 35 Z" fill={bodyFill} {...outline} />
            <path d="M15.8 25.5 L22.5 34 L29.2 25.5" fill="none" stroke={accentFill} strokeWidth={1.6} strokeLinejoin="round" />
            <polygon points="22.5,25.5 24.4,28.5 22.5,31.5 20.6,28.5" fill={magicFill} {...outline} strokeWidth={0.85} />
            {/* Face & Traveler Beard */}
            <path d="M16 14.8 L29 14.8 L29 22.4 L16 22.4 Z" fill={faceFill} {...outline} />
            {renderEyes(22.5, 17.6, 2.8, true)}
            <path d="M16 20.8 C18.8 19.8 26.2 19.8 29 20.8 L26.6 27.6 L22.5 28.8 L18.4 27.6 Z" fill={hairFill} {...outline} />
            {/* Hooded Ranger Cowl with Feather / Arcane Spark */}
            <path d="M13 15.8 L16.2 8.2 L22.5 6.4 L28.8 8.2 L32 15.8 Z" fill={baseFill} {...outline} />
            <circle cx="22.5" cy="11.2" r="1.5" fill={magicFill} />
          </g>
        )}

        {/* 48. LANCE (Кьося): Shogi Ashigaru Lancer with Long Vertical Yari Spear & Jingasa Helm */}
        {type === 'lance' && (
          <g>
            {/* Long Yari Spear on Right */}
            <path d="M35.5 11.5 L35.5 36.2" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" />
            <path d="M33.2 12 L35.5 4.2 L37.8 12 L35.5 13.8 Z" fill={accentFill} {...outline} />
            <path d="M32.5 14 L38.5 14" stroke={accentFill} strokeWidth={1.6} strokeLinecap="round" />
            {renderPedestal(true)}
            {/* Lamellar Armor */}
            <path d="M12.2 35 C13.2 28 16 24.5 22 24.5 C28 24.5 30.8 28 31.8 35 Z" fill={bodyFill} {...outline} />
            <path d="M14.5 28.5 L29.5 28.5 M13.8 32 L30.2 32" {...carve} strokeWidth={1} />
            {/* Face & Determined Eyes */}
            <path d="M15.8 15 L28.2 15 L28.2 23.2 C26.4 24.8 17.6 24.8 15.8 23.2 Z" fill={faceFill} {...outline} />
            {renderEyes(22, 18.4, 2.7, true)}
            {/* Conical Jingasa Lacquer War Hat */}
            <path d="M10 15.8 L22 7.5 L34 15.8 Z" fill={baseFill} {...outline} />
            <path d="M13 14.8 L31 14.8" stroke={accentFill} strokeWidth={1.4} />
          </g>
        )}

        {/* 49. SHOGI KNIGHT (Кейма): Forward-Leaping Steed Crest & Sashimono Banner */}
        {type === 'shogi_knight' && (
          <g>
            {/* Tall Sashimono Banner on Left */}
            <path d="M8.5 8 L8.5 36.2" stroke={stroke} strokeWidth={1.6} strokeLinecap="round" />
            <path d="M8.5 8 L16.5 8 L16.5 19 L8.5 19 Z" fill={accentFill} {...outline} />
            <path d="M11 11.5 L14 11.5 M11 15 L14 15" {...carve} strokeWidth={1} />
            {renderPedestal(true)}
            {/* Horse Head & Forward Crest */}
            <path
              d="M16 35 L18.5 23.5 L14.5 17.5 L19.2 11.5 L23.5 7.2 L26.5 11.2 L32.5 13.8 L31 18.5 L26 19.5 L29.5 27.5 L29 35 Z"
              fill={baseFill}
              {...outline}
            />
            <path d="M20.5 11.5 L24 9 L25 13" fill={accentFill} {...outline} strokeWidth={0.9} />
            <circle cx="24.2" cy="14.2" r="1.15" fill={stroke} />
            <path d="M18.2 25.5 L28.2 25.5" stroke={accentFill} strokeWidth={1.8} strokeLinecap="round" />
          </g>
        )}

        {/* 50. XIANGQI SOLDIER (Воїн сяньці / Бін): Domed Bronze-Rimmed Helm, Plume & Dao Sabre */}
        {type === 'xiangqi_soldier' && (
          <g>
            {/* Curved Dao Sabre on Right */}
            <path d="M35.5 11.5 Q39.5 19 36.2 29.5 L33.2 28.8 Q35.6 19.5 33 12.2 Z" fill={accentFill} {...outline} />
            <path d="M34.6 29 L34.6 36" stroke={stroke} strokeWidth={1.9} strokeLinecap="round" />
            {renderPedestal(true)}
            {/* Padded Brigandine Tunic */}
            <path d="M12.2 35 C13.2 27.8 16 24.5 22 24.5 C28 24.5 30.8 27.8 31.8 35 Z" fill={bodyFill} {...outline} />
            <circle cx="22" cy="29.5" r="2.6" fill={accentFill} {...outline} strokeWidth={0.9} />
            {/* Face */}
            <path d="M15.8 15 L28.2 15 L28.2 23.2 C26.2 24.8 17.8 24.8 15.8 23.2 Z" fill={faceFill} {...outline} />
            {renderEyes(22, 18.4, 2.7, true)}
            {/* Domed Xiangqi Infantry Helm with Top Spear Plume */}
            <path d="M13.5 15.6 C14.5 8.8 29.5 8.8 30.5 15.6 Z" fill={baseFill} {...outline} />
            <path d="M12.5 15.6 L31.5 15.6" stroke={accentFill} strokeWidth={1.7} strokeLinecap="round" />
            <path d="M22 9.4 L22 5.4" stroke={accentFill} strokeWidth={1.7} strokeLinecap="round" />
            <circle cx="22" cy="5.4" r="1.6" fill={accentFill} {...outline} strokeWidth={0.8} />
          </g>
        )}

        {/* 51. XIANGQI ELEPHANT (Слон сяньці / Сян): Armored War Elephant with Ivory Tusks */}
        {type === 'xiangqi_elephant' && (
          <g>
            {renderPedestal()}
            {/* Broad Armored Elephant Ears & Head */}
            <path d="M10.2 17.5 C7.2 19 7.8 27.5 13 28.5 L15.5 21 Z" fill={bodyFill} {...outline} />
            <path d="M35.8 17.5 C38.8 19 38.2 27.5 33 28.5 L30.5 21 Z" fill={bodyFill} {...outline} />
            {/* Elephant Head & Hanging Trunk */}
            <path
              d="M14.2 16 C14.5 9.2 31.5 9.2 31.8 16 L31 24.8 C30 27.5 27 28 25.5 28.5 L25.5 34.8 C25.5 36.6 22 36.8 20.5 35.2 L20.5 28.2 C17.5 27.8 15 26 14.2 23.5 Z"
              fill={baseFill}
              {...outline}
            />
            {/* Curved Ivory Tusks */}
            <path d="M16.8 24.5 Q12 29.5 16.5 32.5 Q15.2 28.5 18.8 25.8 Z" fill={faceFill} {...outline} strokeWidth={0.9} />
            <path d="M29.2 24.5 Q34 29.5 29.5 32.5 Q30.8 28.5 27.2 25.8 Z" fill={faceFill} {...outline} strokeWidth={0.9} />
            {/* Forehead Crown Plate & Eyes */}
            <polygon points="23,9.2 26.2,13.5 23,17.2 19.8,13.5" fill={accentFill} {...outline} strokeWidth={0.9} />
            {renderEyes(23, 18.8, 3.2, false)}
          </g>
        )}

        {/* 52. SILVER GENERAL (Срібний генерал): Crescent Kabuto Helm, Silver Diamond Crest & Katana */}
        {type === 'silver_general' && (
          <g>
            {/* Katana on Right */}
            <path d="M35.2 8.5 L37.2 34.5 L34.6 34.5 Z" fill={baseFill} {...outline} />
            <path d="M32.4 27.2 L38.6 27.2" stroke={accentFill} strokeWidth={1.7} strokeLinecap="round" />
            {renderPedestal()}
            {/* Silver-Trimmed Yoroi Armor */}
            <path d="M12 35 C13 27.6 15.8 24.2 22.5 24.2 C29.2 24.2 32 27.6 33 35 Z" fill={bodyFill} {...outline} />
            <polygon points="22.5,25.5 25.6,29.5 22.5,33.5 19.4,29.5" fill={baseFill} {...outline} strokeWidth={0.95} />
            {/* Face & Fierce Eyes */}
            <path d="M15.8 14.8 L29.2 14.8 L29.2 23.2 C27 24.8 18 24.8 15.8 23.2 Z" fill={faceFill} {...outline} />
            {renderEyes(22.5, 18.2, 2.8, true)}
            {/* Silver Crescent-Horned Kabuto */}
            <path d="M12.5 15.5 C13.5 9 31.5 9 32.5 15.5 Z" fill={baseFill} {...outline} />
            <path d="M15.5 11.2 Q22.5 5.5 29.5 11.2 L27.5 12.6 Q22.5 8.5 17.5 12.6 Z" fill={faceFill} {...outline} strokeWidth={0.9} />
          </g>
        )}

        {/* 53. GOLD GENERAL (Золотий генерал): Gilded Antler Kuwagata Helm & Gunbai War Fan */}
        {type === 'gold_general' && (
          <g>
            {/* Gunbai War Fan on Left */}
            <path d="M9.5 24 L9.5 36.2" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" />
            <ellipse cx="9.5" cy="17.5" rx="4.4" ry="6.2" fill={accentFill} {...outline} />
            <circle cx="9.5" cy="17.5" r="1.4" fill={baseFill} {...outline} strokeWidth={0.7} />
            {renderPedestal()}
            {/* Ornate Gold Cuirass */}
            <path d="M13 35 C14 27.6 16.8 24.2 23.5 24.2 C30.2 24.2 33 27.6 34 35 Z" fill={bodyFill} {...outline} />
            <path d="M17 25.5 L30 25.5 L28.5 33.8 L18.5 33.8 Z" fill={accentFill} {...outline} />
            <path d="M19.5 29.5 L27.5 29.5" {...carve} strokeWidth={1.1} />
            {/* Face & Noble Mustache */}
            <path d="M16.8 14.8 L30.2 14.8 L30.2 23 C28 24.8 19 24.8 16.8 23 Z" fill={faceFill} {...outline} />
            {renderEyes(23.5, 18.2, 2.8, true)}
            {/* Gold Kuwagata Horned Kabuto */}
            <path d="M14 15.5 C15 9.2 32 9.2 33 15.5 Z" fill={baseFill} {...outline} />
            <path d="M23.5 11.5 L15.8 5 L19.2 11.8 Z" fill={accentFill} {...outline} strokeWidth={0.9} />
            <path d="M23.5 11.5 L31.2 5 L27.8 11.8 Z" fill={accentFill} {...outline} strokeWidth={0.9} />
            <circle cx="23.5" cy="11.2" r="1.7" fill={accentFill} {...outline} strokeWidth={0.8} />
          </g>
        )}

        {/* 54. XIANGQI HORSE (Кінь сяньці / Ма): Armored Eastern Warhorse with Forehead Crest */}
        {type === 'xiangqi_horse' && (
          <g>
            {renderPedestal()}
            {/* Steed Neck, Armored Chanfron & Mane */}
            <path
              d="M14.5 35 L16.2 22.8 L13.8 15.5 L18.2 9.2 L23.8 7 L26 10.6 L33.5 14.5 L31.8 19.6 L25.8 19.2 L27.8 27.2 L29.2 35 Z"
              fill={baseFill}
              {...outline}
            />
            {/* Red/Gold Eastern Bridle Harness & Forehead Crest */}
            <path d="M17.8 11 L24 8.2 L24.8 12.2" fill={accentFill} {...outline} strokeWidth={0.9} />
            <path d="M16.2 23.2 L27.5 23.2" stroke={accentFill} strokeWidth={2} strokeLinecap="round" />
            <circle cx="25.5" cy="14.2" r="1.2" fill={stroke} />
            <circle cx="21.8" cy="28.5" r="2.1" fill={accentFill} {...outline} strokeWidth={0.85} />
          </g>
        )}

        {/* 55. CANNON (Гармата Пао): Heavy Bronze Siege Cannon Barrel on Wheeled Carriage */}
        {type === 'cannon' && (
          <g>
            {renderPedestal()}
            {/* Wooden Carriage & Spoked Wheel */}
            <path d="M13.5 28.5 L34.5 28.5 L32 34.5 L14.5 34.5 Z" fill={bodyFill} {...outline} />
            {/* Bronze Cannon Barrel */}
            <path
              d="M11 22 L33.5 15 L36.2 22.5 L13.5 27.8 Z"
              fill={baseFill}
              {...outline}
            />
            {/* Reinforced Barrel Rings & Muzzle */}
            <path d="M18.5 19.6 L20.5 26 M26.5 17.2 L28.5 24.2" stroke={accentFill} strokeWidth={1.8} strokeLinecap="round" />
            <ellipse cx="34.8" cy="18.7" rx="1.6" ry="3.8" transform="rotate(-18 34.8 18.7)" fill={accentFill} {...outline} />
            {/* Lit Fuse Spark */}
            <path d="M12.2 22.5 L9.5 18.5" stroke={accentFill} strokeWidth={1.4} strokeLinecap="round" />
            <circle cx="9.2" cy="17.8" r="2" fill={magicFill} {...outline} strokeWidth={0.8} />
          </g>
        )}

        {/* 56. DRAGON HORSE (Кінь-дракон / Рюма): Winged Horned Kirin-Steed */}
        {type === 'dragon_horse' && (
          <g>
            {renderPedestal()}
            {/* Swept Diagonal Wing Fins */}
            <path d="M12.5 23.5 L6.8 14.5 L14.5 17 L10.5 11.2 L17.5 15.5 Z" fill={accentFill} {...outline} />
            {/* Dragon-Horse Head & Armored Neck */}
            <path
              d="M16 35 L17.8 22.5 L20.2 12.2 L24.5 7.5 L27.5 10.5 L34.8 13.5 L33.2 18.8 L27.2 19 L29.2 27.2 L30.2 35 Z"
              fill={baseFill}
              {...outline}
            />
            {/* Swept Dragon Horn */}
            <path d="M23.5 9.2 L18.5 4.2 L25.5 7.6 Z" fill={magicFill} {...outline} strokeWidth={0.85} />
            <circle cx="27" cy="14" r="1.2" fill={stroke} />
            <path d="M18.2 26.2 L28.5 26.2" stroke={accentFill} strokeWidth={1.9} strokeLinecap="round" />
          </g>
        )}

        {/* 57. DRAGON KING (Король-дракон / Рюо): Crowned Imperial Dragon Crest & Twin-Edged Blade */}
        {type === 'dragon_king' && (
          <g>
            {/* Imperial Dragon Halberd on Right */}
            <path d="M36.5 11 L36.5 36.2" stroke={stroke} strokeWidth={1.9} strokeLinecap="round" />
            <path d="M33.8 12.5 L36.5 4.5 L39.2 12.5 L36.5 14.8 Z" fill={accentFill} {...outline} />
            {renderPedestal()}
            {/* Armored Dragon-Scaled Torso */}
            <path d="M11.5 35 C12.5 27.2 15.8 23.8 22.5 23.8 C29.2 23.8 32.5 27.2 33.5 35 Z" fill={bodyFill} {...outline} />
            <polygon points="22.5,24.8 26.2,29 22.5,33.5 18.8,29" fill={accentFill} {...outline} strokeWidth={0.95} />
            {/* Dragon-Visor Face */}
            <path d="M15.6 15 L29.4 15 L29.4 23 C27 24.8 18 24.8 15.6 23 Z" fill={faceFill} {...outline} />
            {renderEyes(22.5, 18.4, 2.8, true)}
            {/* Imperial Dragon Crown & Antler Horns */}
            <path d="M12.5 15.5 L15.5 8.8 L19.2 12 L22.5 6.8 L25.8 12 L29.5 8.8 L32.5 15.5 Z" fill={accentFill} {...outline} />
            <path d="M14 9.5 L10 5 M31 9.5 L35 5" stroke={baseFill} strokeWidth={2} strokeLinecap="round" />
            <circle cx="22.5" cy="11.2" r="1.5" fill={magicFill} />
          </g>
        )}

        {/* 58. TELEPATH (Телепат): Hooded Norse Mind-Seer with Third-Eye Rune & Psionic Halo */}
        {type === 'telepath' && (
          <g>
            {/* Psionic Wave Arcs */}
            <path
              d="M9 12 C6.5 9 6.5 5 9.5 3.5 M36 12 C38.5 9 38.5 5 35.5 3.5"
              fill="none"
              stroke={magicFill}
              strokeWidth={1.35}
              strokeLinecap="round"
            />
            {/* Twin-Ring Mind Staff on Left */}
            <path d="M9.5 14 L9.5 36.5" stroke={stroke} strokeWidth={1.85} strokeLinecap="round" />
            <circle cx="9.5" cy="10.2" r="2.9" fill={magicFill} {...outline} strokeWidth={0.9} />
            <circle cx="9.5" cy="10.2" r="1.1" fill={faceFill} />
            {renderPedestal(true)}
            {/* Mystic Robes & Mind Eye Sigil */}
            <path d="M12.5 35 C13.5 27.8 16.2 24.2 22.8 24.2 C29.4 24.2 32.1 27.8 33.1 35 Z" fill={bodyFill} {...outline} />
            <ellipse cx="22.8" cy="29.8" rx="4.2" ry="2.2" fill={magicFill} {...outline} strokeWidth={0.95} />
            <circle cx="22.8" cy="29.8" r="1.1" fill={carveLine} />
            {/* Serene Seer Face */}
            <path d="M16 14.8 L29.6 14.8 L29.6 22.8 L16 22.8 Z" fill={faceFill} {...outline} />
            {renderEyes(22.8, 18.2, 2.8, false)}
            {/* Flowing Beard */}
            <path
              d="M16.2 21 C19 20 26.6 20 29.4 21 L26.8 27.5 L22.8 28.8 L18.8 27.5 Z"
              fill={hairFill}
              {...outline}
            />
            {/* Hooded Cowl & Glowing Third-Eye Diadem */}
            <path
              d="M13.5 15.6 C14 9 18 5.2 22.8 4.8 C27.6 5.2 31.6 9 32.1 15.6 Z"
              fill={baseFill}
              {...outline}
            />
            <polygon
              points="22.8,7.4 25.2,10.5 22.8,13.6 20.4,10.5"
              fill={magicFill}
              {...outline}
              strokeWidth={0.85}
            />
          </g>
        )}

        {/* 59. MANN (Мудрець): Wise Courier-Chess Elder Holding Rolled Parchment & Gold Buckle */}
        {type === 'mann' && (
          <g>
            {/* Rolled Counsel Scroll on Left */}
            <path d="M9 17 L9 36" stroke={stroke} strokeWidth={2.3} strokeLinecap="round" />
            <rect x="7" y="15.5" width="4" height="7" rx="1.2" fill={faceFill} {...outline} strokeWidth={0.9} />
            <circle cx="9" cy="14.2" r="1.4" fill={accentFill} {...outline} strokeWidth={0.8} />
            {renderPedestal(true)}
            {/* Elder Mantle & Gold Clasp */}
            <path d="M12.5 35 C13.5 27.8 16.5 24 22.8 24 C29.1 24 32.1 27.8 33.1 35 Z" fill={bodyFill} {...outline} />
            <circle cx="22.8" cy="28.5" r="2.1" fill={accentFill} {...outline} strokeWidth={0.9} />
            {/* Face & Broad Sage Beard */}
            <path d="M16 15 L29.6 15 L29.6 23 L16 23 Z" fill={faceFill} {...outline} />
            {renderEyes(22.8, 18.2, 2.8, false)}
            <path
              d="M15.8 21 C18.8 19.8 26.8 19.8 29.8 21 L27.2 31 L22.8 33 L18.4 31 Z"
              fill={hairFill}
              {...outline}
            />
            {/* Flat Scholar Beret / Sage Cap with Gold Rim */}
            <path d="M13 15.2 L15 9.2 L30.6 9.2 L32.6 15.2 Z" fill={baseFill} {...outline} />
            <rect x="14.5" y="13.4" width="16.6" height="2" rx="0.7" fill={accentFill} {...outline} strokeWidth={0.8} />
          </g>
        )}

        {/* 60. JESTER (Блазень / Шпигун): Two-Horned Fool's Cap with Bells & Bauble Scepter */}
        {type === 'jester' && (
          <g>
            {/* Jester Bauble Staff on Left */}
            <path d="M9.5 16 L9.5 36.5" stroke={stroke} strokeWidth={1.85} strokeLinecap="round" />
            <circle cx="9.5" cy="12.5" r="2.6" fill={accentFill} {...outline} strokeWidth={0.9} />
            <circle cx="9.5" cy="12.5" r="0.9" fill={faceFill} />
            {renderPedestal(true)}
            {/* Harlequin Tunic */}
            <path d="M12.6 35 L14.8 24.4 L30.8 24.4 L33 35 Z" fill={bodyFill} {...outline} />
            <path d="M16.2 24.4 L22.8 30.2 L29.4 24.4 Z" fill={accentFill} {...outline} strokeWidth={0.9} />
            {/* Grinning Spy Face */}
            <path d="M16.2 15.2 L29.4 15.2 L29.4 23.4 C27 25.2 18.6 25.2 16.2 23.4 Z" fill={faceFill} {...outline} />
            {renderEyes(22.8, 18.2, 2.7, true)}
            <path d="M19.8 21.8 Q22.8 23.6 25.8 21.8" fill="none" stroke={carveLine} strokeWidth={1.1} strokeLinecap="round" />
            {/* Two-Horned Jester Cap with Bells */}
            <path
              d="M14.6 15.8 C13.2 10 10.5 7.5 11.5 5.6 C14.5 6.8 18.2 9.8 22.8 11.2 C27.4 9.8 31.1 6.8 34.1 5.6 C35.1 7.5 32.4 10 31 15.8 Z"
              fill={baseFill}
              {...outline}
            />
            <circle cx="11.2" cy="5.8" r="1.8" fill={accentFill} {...outline} strokeWidth={0.85} />
            <circle cx="34.4" cy="5.8" r="1.8" fill={accentFill} {...outline} strokeWidth={0.85} />
          </g>
        )}

        {/* 61. PHILOSOPHER (Філософ): Lantern-Bearing Thinker with Owl Cowl & Star Astrolabe */}
        {type === 'philosopher' && (
          <g>
            {/* Hanging Lantern Staff on Left */}
            <path d="M9 12 L9 36.5" stroke={stroke} strokeWidth={1.9} strokeLinecap="round" />
            <path d="M9 12 L13.2 12 L13.2 15.2" fill="none" stroke={stroke} strokeWidth={1.4} strokeLinecap="round" />
            <polygon points="13.2,15 15.6,18 14.8,21.5 11.6,21.5 10.8,18" fill={accentFill} {...outline} strokeWidth={0.9} />
            {renderPedestal(true)}
            {/* Scholar Mantle & Astrolabe Ring */}
            <path d="M12.5 35 C13.5 27.8 16.4 24 22.8 24 C29.2 24 32.1 27.8 33.1 35 Z" fill={bodyFill} {...outline} />
            <circle cx="22.8" cy="29.4" r="2.6" fill={accentFill} {...outline} strokeWidth={0.95} />
            <circle cx="22.8" cy="29.4" r="1" fill={faceFill} />
            {/* Face & Contemplative Beard */}
            <path d="M16 15 L29.6 15 L29.6 22.8 L16 22.8 Z" fill={faceFill} {...outline} />
            {renderEyes(22.8, 18.2, 2.8, false)}
            <path
              d="M15.8 21 C18.8 19.8 26.8 19.8 29.8 21 L27.5 31.8 L22.8 34 L18.1 31.8 Z"
              fill={hairFill}
              {...outline}
            />
            {/* Peaked Philosopher Hood with Gold Star Clasp */}
            <path d="M13.2 15.6 C14 9.5 18 6.2 22.8 5.2 C27.6 6.2 31.6 9.5 32.4 15.6 Z" fill={baseFill} {...outline} />
            <polygon points="22.8,7.6 24.4,10.6 22.8,13.4 21.2,10.6" fill={accentFill} {...outline} strokeWidth={0.85} />
          </g>
        )}

        {/* 62. ARCHMAGE (Архімаг): Supreme Sorcerer with Triple-Orb Staff, Arcane Halo & 3-Spire Diadem */}
        {type === 'archmage' && (
          <g>
            {/* Radiant Arcane Halo */}
            <path
              d="M11 11 C13 4.2 32.6 4.2 34.6 11"
              fill="none"
              stroke={magicFill}
              strokeWidth={1.35}
              strokeDasharray="2.2 1.8"
              strokeLinecap="round"
            />
            {/* Grand Triple-Orb Rune Staff on Left */}
            <path d="M9 13 L9 36.5" stroke={stroke} strokeWidth={2} strokeLinecap="round" />
            <circle cx="9" cy="8.5" r="2.7" fill={magicFill} {...outline} strokeWidth={0.9} />
            <circle cx="6.2" cy="11.5" r="1.4" fill={accentFill} {...outline} strokeWidth={0.8} />
            <circle cx="11.8" cy="11.5" r="1.4" fill={accentFill} {...outline} strokeWidth={0.8} />
            {renderPedestal(true)}
            {/* Ornate Grand Mantle & Twin Arcane Sigils */}
            <path d="M12.2 35 C13.2 27.2 16.2 23.6 22.8 23.6 C29.4 23.6 32.4 27.2 33.4 35 Z" fill={bodyFill} {...outline} />
            <polygon points="22.8,25 26.8,29.5 22.8,34 18.8,29.5" fill={magicFill} {...outline} strokeWidth={0.95} />
            <circle cx="22.8" cy="29.5" r="1.3" fill={accentFill} />
            {/* Face & Majestic Wizard Beard */}
            <path d="M16 14.8 L29.6 14.8 L29.6 22.6 L16 22.6 Z" fill={faceFill} {...outline} />
            {renderEyes(22.8, 18.1, 2.8, true)}
            <path
              d="M15.6 20.8 C18.8 19.6 26.8 19.6 30 20.8 L27.6 32.5 L22.8 34.5 L18 32.5 Z"
              fill={hairFill}
              {...outline}
            />
            {/* Tall 3-Spire Archmage Crown */}
            <path
              d="M13.6 15.2 L12.2 7.8 L18.4 11.4 L22.8 4.4 L27.2 11.4 L33.4 7.8 L32 15.2 Z"
              fill={accentFill}
              {...outline}
            />
            <circle cx="22.8" cy="9.6" r="1.9" fill={magicFill} {...outline} strokeWidth={0.8} />
          </g>
        )}

        {/* 63. ALCHEMIST (Алхімік): Master of Transmutation with Alembic Flask & Gold Ingot */}
        {type === 'alchemist' && (
          <g>
            {/* Golden Alembic Flask on Left */}
            <path d="M7.5 14 L10.5 14 L10.5 18.8 C12.5 20.2 12.8 23.2 11.2 24.6 L6.8 24.6 C5.2 23.2 5.5 20.2 7.5 18.8 Z" fill={accentFill} {...outline} strokeWidth={0.95} />
            <circle cx="9" cy="11.6" r="1.4" fill={magicFill} {...outline} strokeWidth={0.75} />
            {renderPedestal(true)}
            {/* Leather Apron & Philosopher's Gold Triangle Medallion */}
            <path d="M12.5 35 C13.5 27.8 16.4 24 22.8 24 C29.2 24 32.1 27.8 33.1 35 Z" fill={bodyFill} {...outline} />
            <polygon points="22.8,25.6 26.8,32.2 18.8,32.2" fill={accentFill} {...outline} strokeWidth={0.95} />
            <circle cx="22.8" cy="29.8" r="1.35" fill={faceFill} />
            {/* Face & Goggled Brow */}
            <path d="M16 15 L29.6 15 L29.6 23 L16 23 Z" fill={faceFill} {...outline} />
            {renderEyes(22.8, 18.3, 2.8, false)}
            <path
              d="M16.2 21.2 C19 20 26.6 20 29.4 21.2 L27 29.5 L22.8 31.2 L18.6 29.5 Z"
              fill={hairFill}
              {...outline}
            />
            {/* Brimmed Alchemist Hat with Twin Brass Lenses */}
            <path d="M12 15.2 L33.6 15.2 L31.2 12.8 L14.4 12.8 Z" fill={baseFill} {...outline} />
            <path d="M15.2 13 L17.6 6.8 L28 6.8 L30.4 13 Z" fill={baseFill} {...outline} />
            <circle cx="19.8" cy="12" r="2.1" fill={accentFill} {...outline} strokeWidth={0.85} />
            <circle cx="25.8" cy="12" r="2.1" fill={accentFill} {...outline} strokeWidth={0.85} />
          </g>
        )}

        {/* 64. PYROMANCER (Піромант): Flame-Crowned Fire Mage with Ember Brazier Staff */}
        {type === 'pyromancer' && (
          <g>
            {/* Flame Brazier Staff on Left */}
            <path d="M9.2 15 L9.2 36.5" stroke={stroke} strokeWidth={1.9} strokeLinecap="round" />
            <path d="M6.4 15.4 L12 15.4 L10.6 17.8 L7.8 17.8 Z" fill={accentFill} {...outline} strokeWidth={0.9} />
            <path
              d="M9.2 6.6 C11.4 9 12.4 11.8 11.3 14.2 C10.6 15.4 7.8 15.4 7.1 14.2 C6 11.8 7 9 9.2 6.6 Z"
              fill={magicFill}
              {...outline}
              strokeWidth={0.9}
            />
            <path d="M9.2 9.4 C10.2 11 10.4 12.7 9.2 13.7 C8 12.7 8.2 11 9.2 9.4 Z" fill={accentFill} />
            {renderPedestal(true)}
            {/* Mantle with Fire Diamond Sigil */}
            <path d="M12.4 35 C13.4 27.6 16.4 24 22.8 24 C29.2 24 32.2 27.6 33.2 35 Z" fill={bodyFill} {...outline} />
            <polygon points="22.8,25.5 26.2,29.6 22.8,33.7 19.4,29.6" fill={magicFill} {...outline} strokeWidth={0.9} />
            <circle cx="22.8" cy="29.6" r="1.2" fill={accentFill} />
            {/* Face & Beard */}
            <path d="M16 15 L29.6 15 L29.6 22.8 L16 22.8 Z" fill={faceFill} {...outline} />
            {renderEyes(22.8, 18.2, 2.8, true)}
            <path d="M16.2 21.2 C19 20 26.6 20 29.4 21.2 L27 31 L22.8 33.2 L18.6 31 Z" fill={hairFill} {...outline} />
            {/* Flame-Tongue Circlet & Hood */}
            <path d="M13.5 15.4 C14.5 9.6 18.2 6.6 22.8 5.4 C27.4 6.6 31.1 9.6 32.1 15.4 Z" fill={baseFill} {...outline} />
            <path
              d="M17.2 14 L18.8 8.6 L21.1 11.4 L22.8 6.4 L24.5 11.4 L26.8 8.6 L28.4 14 Z"
              fill={accentFill}
              {...outline}
              strokeWidth={0.85}
            />
          </g>
        )}

        {/* 65. STORM MAGE (Маг бурі): Tempest Caller with Lightning Spear & Storm Crest */}
        {type === 'storm_mage' && (
          <g>
            {/* Lightning Bolt Staff on Left */}
            <path d="M9.4 16 L9.4 36.5" stroke={stroke} strokeWidth={1.9} strokeLinecap="round" />
            <polygon
              points="10.8,5.8 6.4,12.2 9.4,12.2 7.6,17.8 12.6,11 9.6,11"
              fill={magicFill}
              {...outline}
              strokeWidth={0.9}
            />
            {renderPedestal(true)}
            {/* Cloak & Tempest Rune */}
            <path d="M12.4 35 C13.4 27.6 16.4 24 22.8 24 C29.2 24 32.2 27.6 33.2 35 Z" fill={bodyFill} {...outline} />
            <polygon
              points="23.8,25.5 20.2,30 22.6,30 21.6,34 25.4,29.3 23,29.3"
              fill={accentFill}
              {...outline}
              strokeWidth={0.85}
            />
            {/* Face & Wind-Swept Beard */}
            <path d="M16 15 L29.6 15 L29.6 22.8 L16 22.8 Z" fill={faceFill} {...outline} />
            {renderEyes(22.8, 18.2, 2.8, true)}
            <path d="M16.2 21.2 C19 20 26.6 20 29.4 21.2 L26.8 30.8 L22.8 33 L18.8 30.8 Z" fill={hairFill} {...outline} />
            {/* Winged Storm Helm */}
            <path d="M13.6 15.4 C14.6 9.8 18 7.2 22.8 6.8 C27.6 7.2 31 9.8 32 15.4 Z" fill={baseFill} {...outline} />
            <path d="M13.6 13.8 L9.8 8.4 L15.8 10.6 Z" fill={accentFill} {...outline} strokeWidth={0.85} />
            <path d="M32 13.8 L35.8 8.4 L29.8 10.6 Z" fill={accentFill} {...outline} strokeWidth={0.85} />
            <circle cx="22.8" cy="11.2" r="1.7" fill={magicFill} {...outline} strokeWidth={0.8} />
          </g>
        )}

        {/* 66. DRUID (Друїд): Antlered Grove Keeper with Briar-Web Staff */}
        {type === 'druid' && (
          <g>
            {/* Gnarled Briar Staff on Left */}
            <path d="M9.4 13.5 C8.6 20 10.2 28 9.2 36.5" fill="none" stroke={stroke} strokeWidth={2} strokeLinecap="round" />
            <circle cx="9.4" cy="10.2" r="3" fill={baseFill} {...outline} strokeWidth={0.95} />
            <circle cx="9.4" cy="10.2" r="1.4" fill={magicFill} />
            {renderPedestal(true)}
            {/* Forest Robe & Leaf Rune */}
            <path d="M12.4 35 C13.4 27.6 16.4 24 22.8 24 C29.2 24 32.2 27.6 33.2 35 Z" fill={bodyFill} {...outline} />
            <path
              d="M22.8 25.4 C25.4 27.5 25.8 31.2 22.8 33.6 C19.8 31.2 20.2 27.5 22.8 25.4 Z"
              fill={accentFill}
              {...outline}
              strokeWidth={0.9}
            />
            <path d="M22.8 26.6 L22.8 32.6" stroke={stroke} strokeWidth={0.85} />
            {/* Face & Beard */}
            <path d="M16 15 L29.6 15 L29.6 22.8 L16 22.8 Z" fill={faceFill} {...outline} />
            {renderEyes(22.8, 18.2, 2.8, false)}
            <path d="M16.2 21.2 C19 20 26.6 20 29.4 21.2 L27 30.8 L22.8 32.8 L18.6 30.8 Z" fill={hairFill} {...outline} />
            {/* Hood with Stag Antlers */}
            <path d="M14 15.4 C15 10.2 18.4 7.6 22.8 7.2 C27.2 7.6 30.6 10.2 31.6 15.4 Z" fill={baseFill} {...outline} />
            <path d="M16.4 10.6 C14.6 7.8 14.2 5.4 15.6 4.2 M15.2 7.6 L12.8 6.4" fill="none" stroke={accentFill} strokeWidth={1.6} strokeLinecap="round" />
            <path d="M29.2 10.6 C31 7.8 31.4 5.4 30 4.2 M30.4 7.6 L32.8 6.4" fill="none" stroke={accentFill} strokeWidth={1.6} strokeLinecap="round" />
          </g>
        )}

        {/* 67. SPELLBREAKER (Руйнівник чар): Anti-Magic Templar with Runed Blade & Shattered Sigil */}
        {type === 'spellbreaker' && (
          <g>
            {/* Runebreaker Broadsword on Left */}
            <path d="M9.4 8.2 L9.4 32.5" stroke={stroke} strokeWidth={2.2} strokeLinecap="round" />
            <polygon points="9.4,5.6 7.8,9.2 11,9.2" fill={accentFill} {...outline} strokeWidth={0.85} />
            <path d="M6.4 24.5 L12.4 24.5" stroke={accentFill} strokeWidth={2.1} strokeLinecap="round" />
            {renderPedestal(true)}
            {/* Armored Tabard & Shattered Rune Ward */}
            <path d="M12.2 35 C13.2 27.6 16.2 24 22.8 24 C29.4 24 32.4 27.6 33.4 35 Z" fill={bodyFill} {...outline} />
            <polygon points="22.8,25.2 27,32.6 18.6,32.6" fill={accentFill} {...outline} strokeWidth={0.95} />
            <path d="M20.2 27.4 L25.4 31.6" stroke={magicFill} strokeWidth={1.4} strokeLinecap="round" />
            {/* Visored Face */}
            <path d="M16.2 15.2 L29.4 15.2 L29.4 22.8 L16.2 22.8 Z" fill={faceFill} {...outline} />
            {renderEyes(22.8, 18.4, 2.8, true)}
            <path d="M16.6 21.4 L29 21.4 L26.4 27.4 L22.8 29 L19.2 27.4 Z" fill={hairFill} {...outline} />
            {/* Templar Spangenhelm with Anti-Magic Crest */}
            <path d="M13.8 15.4 C14.6 9.4 18.2 6.6 22.8 6 C27.4 6.6 31 9.4 31.8 15.4 Z" fill={baseFill} {...outline} />
            <path d="M22.8 6.2 L22.8 15.2" stroke={accentFill} strokeWidth={1.8} />
            <path d="M14 14.4 L31.6 14.4" stroke={accentFill} strokeWidth={1.6} />
          </g>
        )}

        {/* 68. RIFT MAGE (Маг простору): Astral Sorcerer with Double-Ring Portal Orb */}
        {type === 'rift_mage' && (
          <g>
            {/* Astral Rift Orb Staff on Left */}
            <path d="M9.4 14.5 L9.4 36.5" stroke={stroke} strokeWidth={1.9} strokeLinecap="round" />
            <circle cx="9.4" cy="10.4" r="3.4" fill="none" stroke={accentFill} strokeWidth={1.2} />
            <ellipse cx="9.4" cy="10.4" rx="4.4" ry="1.8" fill="none" stroke={magicFill} strokeWidth={1.05} />
            <circle cx="9.4" cy="10.4" r="1.4" fill={magicFill} />
            {renderPedestal(true)}
            {/* Mantle with Spatial Hourglass Sigil */}
            <path d="M12.4 35 C13.4 27.6 16.4 24 22.8 24 C29.2 24 32.2 27.6 33.2 35 Z" fill={bodyFill} {...outline} />
            <polygon points="19.6,26 26,26 19.6,33 26,33" fill={magicFill} {...outline} strokeWidth={0.9} />
            {/* Face & Beard */}
            <path d="M16 15 L29.6 15 L29.6 22.8 L16 22.8 Z" fill={faceFill} {...outline} />
            {renderEyes(22.8, 18.2, 2.8, false)}
            <path d="M16.2 21.2 C19 20 26.6 20 29.4 21.2 L26.8 30.8 L22.8 32.8 L18.8 30.8 Z" fill={hairFill} {...outline} />
            {/* Astral Hood & Double Crescent Crown */}
            <path d="M13.8 15.4 C14.8 9.6 18.4 6.6 22.8 5.6 C27.2 6.6 30.8 9.6 31.8 15.4 Z" fill={baseFill} {...outline} />
            <ellipse cx="22.8" cy="9.2" rx="6.8" ry="2.2" fill="none" stroke={accentFill} strokeWidth={1.2} />
            <circle cx="22.8" cy="9.2" r="1.6" fill={magicFill} {...outline} strokeWidth={0.8} />
          </g>
        )}

        {/* 69. CHRONOMANCER (Хрономант): Time-Keeper with Hourglass Staff & Sun-Dial Astrolabe Halo */}
        {type === 'chronomancer' && (
          <g>
            {/* Hourglass Staff on Left */}
            <path d="M9.4 15.5 L9.4 36.5" stroke={stroke} strokeWidth={1.9} strokeLinecap="round" />
            <polygon points="6.6,6.8 12.2,6.8 9.4,11.2" fill={magicFill} {...outline} strokeWidth={0.9} />
            <polygon points="6.6,15.4 12.2,15.4 9.4,11.2" fill={accentFill} {...outline} strokeWidth={0.9} />
            {renderPedestal(true)}
            {/* Mantle with Hourglass Chest Sigil */}
            <path d="M12.4 35 C13.4 27.6 16.4 24 22.8 24 C29.2 24 32.2 27.6 33.2 35 Z" fill={bodyFill} {...outline} />
            <polygon points="19.6,25.8 26,25.8 22.8,29.6" fill={magicFill} {...outline} strokeWidth={0.85} />
            <polygon points="19.6,33.4 26,33.4 22.8,29.6" fill={accentFill} {...outline} strokeWidth={0.85} />
            {/* Face & Beard */}
            <path d="M16 15 L29.6 15 L29.6 22.8 L16 22.8 Z" fill={faceFill} {...outline} />
            {renderEyes(22.8, 18.2, 2.8, false)}
            <path d="M16.2 21.2 C19 20 26.6 20 29.4 21.2 L26.8 30.8 L22.8 32.8 L18.8 30.8 Z" fill={hairFill} {...outline} />
            {/* Astral Sun-Dial Hood & Halo Ring */}
            <circle cx="22.8" cy="10.2" r="5.6" fill="none" stroke={accentFill} strokeWidth={1.1} strokeDasharray="2 1.6" />
            <path d="M13.8 15.4 C14.8 9.6 18.4 6.6 22.8 5.6 C27.2 6.6 30.8 9.6 31.8 15.4 Z" fill={baseFill} {...outline} />
            <circle cx="22.8" cy="10.6" r="1.7" fill={magicFill} {...outline} strokeWidth={0.8} />
          </g>
        )}

        {/* 70. GEOMANCER (Геомант): Stone-Shaper with Runic Hammer-Staff & Monolith Crown */}
        {type === 'geomancer' && (
          <g>
            {/* Monolith Earth Staff on Left */}
            <path d="M9.4 15 L9.4 36.5" stroke={stroke} strokeWidth={2} strokeLinecap="round" />
            <polygon points="9.4,5.8 13,9.8 11.4,15 7.4,15 5.8,9.8" fill={accentFill} {...outline} strokeWidth={0.95} />
            <path d="M8.2 10.6 L10.6 10.6" stroke={faceFill} strokeWidth={1.2} strokeLinecap="round" />
            {renderPedestal(true)}
            {/* Heavy Stone-Plates Robe & Bastion Crest */}
            <path d="M12.2 35 C13.2 27.6 16.2 24 22.8 24 C29.4 24 32.4 27.6 33.4 35 Z" fill={bodyFill} {...outline} />
            <path d="M18.6 33.5 L18.6 26.8 L20.8 26.8 L20.8 28.4 L22.2 28.4 L22.2 26.8 L24.2 26.8 L24.2 28.4 L25.6 28.4 L25.6 26.8 L27 26.8 L27 33.5 Z" fill={accentFill} {...outline} strokeWidth={0.85} />
            {/* Face & Broad Beard */}
            <path d="M16 15 L29.6 15 L29.6 22.8 L16 22.8 Z" fill={faceFill} {...outline} />
            {renderEyes(22.8, 18.2, 2.8, true)}
            <path d="M15.8 21 C18.8 19.8 26.8 19.8 29.8 21 L27.2 30.5 L22.8 32.5 L18.4 30.5 Z" fill={hairFill} {...outline} />
            {/* Battlement Stone Helm */}
            <path d="M13.6 15.4 L14.4 9.2 L18.4 9.2 L18.4 11.4 L21 11.4 L21 8.2 L24.6 8.2 L24.6 11.4 L27.2 11.4 L27.2 9.2 L31.2 9.2 L32 15.4 Z" fill={baseFill} {...outline} />
          </g>
        )}

        {/* 71. BLOOD MAGE (Чаклун крові): Crimson Hemomancer with Chalice Scepter & Twin Horned Hood */}
        {type === 'blood_mage' && (
          <g>
            {/* Blood Chalice Staff on Left */}
            <path d="M9.4 15.5 L9.4 36.5" stroke={stroke} strokeWidth={1.9} strokeLinecap="round" />
            <path d="M6.4 9.6 L12.4 9.6 C12.4 13.4 10.8 15.2 9.4 15.4 C8 15.2 6.4 13.4 6.4 9.6 Z" fill={accentFill} {...outline} strokeWidth={0.95} />
            <circle cx="9.4" cy="7.2" r="1.5" fill={magicFill} {...outline} strokeWidth={0.75} />
            {renderPedestal(true)}
            {/* Dark Crimson Mantle & Drop Sigil */}
            <path d="M12.4 35 C13.4 27.6 16.4 24 22.8 24 C29.2 24 32.2 27.6 33.2 35 Z" fill={bodyFill} {...outline} />
            <path d="M22.8 25.4 C25.2 28.4 25.8 31.6 22.8 33.6 C19.8 31.6 20.4 28.4 22.8 25.4 Z" fill={accentFill} {...outline} strokeWidth={0.9} />
            {/* Face & Beard */}
            <path d="M16 15 L29.6 15 L29.6 22.8 L16 22.8 Z" fill={faceFill} {...outline} />
            {renderEyes(22.8, 18.2, 2.8, true)}
            <path d="M16.2 21.2 C19 20 26.6 20 29.4 21.2 L26.6 30.8 L22.8 33 L19 30.8 Z" fill={hairFill} {...outline} />
            {/* Horned Blood-Cowl */}
            <path d="M13.8 15.4 C14.6 9.6 18.4 6.8 22.8 6.4 C27.2 6.8 31 9.6 31.8 15.4 Z" fill={baseFill} {...outline} />
            <path d="M14.2 12.6 C11.4 10 11.4 6.6 13.6 4.8 C14.2 7.2 15.4 9.2 17.2 10.6 Z" fill={accentFill} {...outline} strokeWidth={0.85} />
            <path d="M31.4 12.6 C34.2 10 34.2 6.6 32 4.8 C31.4 7.2 30.2 9.2 28.4 10.6 Z" fill={accentFill} {...outline} strokeWidth={0.85} />
          </g>
        )}

        {/* 72. INQUISITOR (Інквізитор): Banishing Templar-Confessor with Sanctified Sun-Cross Crosier */}
        {type === 'inquisitor' && (
          <g>
            {/* Sun-Cross Banishment Crosier on Left */}
            <path d="M9.4 14.8 L9.4 36.5" stroke={stroke} strokeWidth={2} strokeLinecap="round" />
            <circle cx="9.4" cy="9.6" r="3.4" fill="none" stroke={accentFill} strokeWidth={1.4} />
            <path d="M9.4 5 L9.4 14.2 M5 9.6 L13.8 9.6" stroke={magicFill} strokeWidth={1.5} strokeLinecap="round" />
            {renderPedestal(true)}
            {/* High-Collar Coat & Cross Medallion */}
            <path d="M12.2 35 C13.2 27.6 16.2 24 22.8 24 C29.4 24 32.4 27.6 33.4 35 Z" fill={bodyFill} {...outline} />
            <path d="M21.4 25.5 L24.2 25.5 L24.2 28.4 L26.8 28.4 L26.8 31 L24.2 31 L24.2 33.8 L21.4 33.8 L21.4 31 L18.8 31 L18.8 28.4 L21.4 28.4 Z" fill={accentFill} {...outline} strokeWidth={0.85} />
            {/* Face & Trim Beard */}
            <path d="M16 15 L29.6 15 L29.6 22.8 L16 22.8 Z" fill={faceFill} {...outline} />
            {renderEyes(22.8, 18.2, 2.8, true)}
            <path d="M16.4 21.2 C19.2 20 26.4 20 29.2 21.2 L26.6 29.2 L22.8 30.8 L19 29.2 Z" fill={hairFill} {...outline} />
            {/* Brimmed Inquisitor Capotain Hat */}
            <path d="M10.8 15.4 L34.8 15.4 L31.6 13.4 L14 13.4 Z" fill={baseFill} {...outline} />
            <path d="M15.4 13.4 L17.6 6 L28 6 L30.2 13.4 Z" fill={baseFill} {...outline} />
            <rect x="16.4" y="11" width="12.8" height="2.2" rx="0.6" fill={accentFill} {...outline} strokeWidth={0.8} />
          </g>
        )}

        {/* 73. SKIRMISHER (Застрільник / Берлінський пішак): Agile Scout with Twin Short Sabers */}
        {type === 'skirmisher' && (
          <g>
            {/* Crossed Short Blades Behind */}
            <path d="M12 10 L33 31 M33 10 L12 31" stroke={accentFill} strokeWidth={1.6} strokeLinecap="round" opacity={0.75} />
            {renderPedestal()}
            {/* Light Scout Cloak */}
            <path d="M14.5 35 L16.8 24.5 L28.2 24.5 L30.5 35 Z" fill={bodyFill} {...outline} />
            <path d="M18 24.5 L22.5 31 L27 24.5 Z" fill={accentFill} {...outline} strokeWidth={0.85} />
            {/* Face & Angled Feather Cap */}
            <path d="M17.2 15.8 L27.8 15.8 L27.8 23.2 L17.2 23.2 Z" fill={faceFill} {...outline} />
            {renderEyes(22.5, 19.2, 2.3, false)}
            <path d="M14.6 16.2 L18.5 10.2 L29.2 11.4 L30.4 16.2 Z" fill={baseFill} {...outline} />
            <path d="M27.5 11.2 L33.5 5.2 L31 12.2 Z" fill={magicFill} {...outline} strokeWidth={0.85} />
          </g>
        )}

        {/* 74. GRENADIER (Гренадер): Tall Elite Infantryman with Bearskin Cap & Bomb Emblem */}
        {type === 'grenadier' && (
          <g>
            {/* Flaming Grenade Emblem Staff on Right */}
            <circle cx="36.2" cy="14" r="3" fill={baseFill} {...outline} strokeWidth={0.95} />
            <path d="M36.2 10.6 C34.8 8.4 36.2 6.8 36.8 5.6 C37.8 7.2 38.6 8.8 36.2 10.6 Z" fill={accentFill} {...outline} strokeWidth={0.8} />
            {renderPedestal()}
            {/* Crossed Strap Tunic */}
            <path d="M12.5 35 L14.5 24 L30.5 24 L32.5 35 Z" fill={bodyFill} {...outline} />
            <path d="M14.5 24.5 L30.5 34.5 M30.5 24.5 L14.5 34.5" stroke={accentFill} strokeWidth={1.6} />
            <circle cx="22.5" cy="29.5" r="2.2" fill={accentFill} {...outline} strokeWidth={0.85} />
            {/* Face & Mustache */}
            <path d="M16.2 15.8 L28.8 15.8 L28.8 23.2 L16.2 23.2 Z" fill={faceFill} {...outline} />
            {renderEyes(22.5, 18.8, 2.5, true)}
            <path d="M18.2 21.8 Q22.5 20.5 26.8 21.8" stroke={hairFill} strokeWidth={1.8} strokeLinecap="round" fill="none" />
            {/* Tall Bearskin Shako Cap */}
            <path d="M14.6 16 C14.4 7.6 17.5 4.2 22.5 4.2 C27.5 4.2 30.6 7.6 30.4 16 Z" fill={baseFill} {...outline} />
            <rect x="16.5" y="12.6" width="12" height="2.2" rx="0.6" fill={accentFill} {...outline} strokeWidth={0.8} />
          </g>
        )}

        {/* 75. DRAGOON (Драгун): Mounted Infantryman with Brass Helmet & Carbine */}
        {type === 'dragoon' && (
          <g>
            {/* Carbine Barrel Across Back */}
            <path d="M7.5 30 L13.5 11.5" stroke={stroke} strokeWidth={2.2} strokeLinecap="round" />
            <rect x="11.2" y="10.2" width="3.8" height="3" rx="0.6" fill={accentFill} {...outline} strokeWidth={0.8} />
            {renderPedestal(true)}
            {/* Horse Neck & Bust */}
            <path
              d="M15.5 35 L17 22.5 L20.5 12 L25 9 L34 12.8 L32.8 17.8 L26.8 18 L28.6 27.5 L29.6 35 Z"
              fill={baseFill}
              {...outline}
            />
            {/* Crested Brass Dragoon Plume */}
            <path d="M21 11.2 C16 8.5 13 11.8 13.8 16.8 C15.8 14.5 18 13.5 21 13.5 Z" fill={accentFill} {...outline} strokeWidth={0.9} />
            <circle cx="26.5" cy="13.8" r="1.2" fill={stroke} />
            <path d="M17.2 26.8 L28.4 26.8" stroke={accentFill} strokeWidth={2} strokeLinecap="round" />
            <circle cx="22.8" cy="26.8" r="1.8" fill={magicFill} {...outline} strokeWidth={0.8} />
          </g>
        )}

        {/* 76. HUSSAR (Гусар): Agile Light Cavalryman with Plumed Shako, Back Wing & Saber */}
        {type === 'camel_rider' && (
          <g>
            {/* Feathered Hussar Back-Wing */}
            <path
              d="M12 24 C8 16 8.5 9.5 14 5.5 L16 14 L18.5 8 L18.2 19 Z"
              fill={accentFill}
              {...outline}
              strokeWidth={0.95}
            />
            {renderPedestal()}
            {/* Braided Dolman Shoulders */}
            <path d="M13 35 L15 24.2 L30 24.2 L32 35 Z" fill={bodyFill} {...outline} />
            <path d="M17 25.5 L28 25.5 M17.5 29 L27.5 29 M18 32.5 L27 32.5" stroke={accentFill} strokeWidth={1.6} strokeLinecap="round" />
            {/* Face & Fierce Mustache */}
            <path d="M16.4 15.8 L28.6 15.8 L28.6 23.4 L16.4 23.4 Z" fill={faceFill} {...outline} />
            {renderEyes(22.5, 18.8, 2.5, true)}
            <path d="M18 21.8 Q22.5 20.4 27 21.8" stroke={hairFill} strokeWidth={1.7} strokeLinecap="round" fill="none" />
            {/* Tall Hussar Shako with Flowing Side Plume */}
            <path d="M15.2 16 L16.8 8 L28.2 8 L29.8 16 Z" fill={baseFill} {...outline} />
            <path d="M26.5 8.2 C29.5 4.2 33.8 5.2 34.6 10.6 C32 8.8 29.8 8.8 27.6 10.4 Z" fill={magicFill} {...outline} strokeWidth={0.85} />
            <rect x="16.5" y="13.2" width="12" height="2" rx="0.5" fill={accentFill} {...outline} strokeWidth={0.8} />
          </g>
        )}

        {/* 77. JAEGER RIDER (Єгер-вершник / Зебра 3×2): Agile Horned Raider Steed with Stripes */}
        {type === 'jaeger_rider' && (
          <g>
            {renderPedestal()}
            {/* Agile Steed Silhouette */}
            <path
              d="M15 35 L16.2 21.8 L19.8 11.2 L23.5 7 L26.5 10 L35 13 L33.5 17.5 L26.5 18 L28.5 27.2 L30 35 Z"
              fill={baseFill}
              {...outline}
            />
            {/* Striped Mane & Shoulder Slash */}
            <path d="M16.5 23 L22 25 M16.8 27.5 L23.5 29.5 M17.5 31.5 L25 33" stroke={accentFill} strokeWidth={1.8} strokeLinecap="round" />
            <path d="M22.5 8.5 L19 5 L21.2 11.5 Z" fill={magicFill} {...outline} strokeWidth={0.85} />
            <circle cx="26.8" cy="13.5" r="1.2" fill={stroke} />
          </g>
        )}

        {/* 78. NIGHTRIDER (Кірасир): Armored Charging Warhorse with Lance & Flowing Crest */}
        {type === 'nightrider' && (
          <g>
            {/* Long Diagonal Charging Lance */}
            <path d="M6.5 35 L12.5 5.5" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" />
            <polygon points="12.5,3.5 15.2,10.5 9.8,10.5" fill={magicFill} {...outline} strokeWidth={0.85} />
            {renderPedestal(true)}
            {/* Heavy Armored Cuirassier Steed */}
            <path
              d="M14.5 35 L16.2 22 L19.5 11.8 L24 7.5 L27 10.5 L35.2 14 L33.4 19.2 L27 19.2 L29.5 27.5 L31 35 Z"
              fill={baseFill}
              {...outline}
            />
            {/* Twin Speed Rays / Iron Barding */}
            <path d="M16.6 25.5 L29 25.5 M15.6 30 L30 30" stroke={accentFill} strokeWidth={1.9} strokeLinecap="round" />
            <path d="M23 9.5 L30.8 14.2" stroke={magicFill} strokeWidth={1.5} strokeLinecap="round" />
            <circle cx="27.2" cy="14.5" r="1.25" fill={stroke} />
          </g>
        )}

        {/* 79. MAMELUKE (Мамелюк): Crescent-Crowned Twin-Scimitar Eastern Cavalry */}
        {type === 'mameluke' && (
          <g>
            {/* Twin Crossed Curved Scimitars */}
            <path d="M8 22 C6 13 10.5 7 16 5.5" fill="none" stroke={accentFill} strokeWidth={1.8} strokeLinecap="round" />
            <path d="M37 22 C39 13 34.5 7 29 5.5" fill="none" stroke={accentFill} strokeWidth={1.8} strokeLinecap="round" />
            {renderPedestal()}
            {/* Robed Bust */}
            <path d="M12.5 35 C13.5 27.5 16.2 24 22.5 24 C28.8 24 31.5 27.5 32.5 35 Z" fill={bodyFill} {...outline} />
            <path d="M16 25.5 L22.5 31.8 L29 25.5" fill="none" stroke={accentFill} strokeWidth={1.8} strokeLinecap="round" />
            {/* Face & Turban */}
            <path d="M16 15.6 L29 15.6 L29 23.2 L16 23.2 Z" fill={faceFill} {...outline} />
            {renderEyes(22.5, 19, 2.6, true)}
            <path d="M13 16.2 C12.5 9.2 16.8 6.5 22.5 6.5 C28.2 6.5 32.5 9.2 32 16.2 Z" fill={baseFill} {...outline} />
            {/* Crescent Gem */}
            <path d="M22.5 7.5 A3 3 0 1 0 25 11.8 A2.2 2.2 0 1 1 22.5 7.5 Z" fill={magicFill} {...outline} strokeWidth={0.75} />
          </g>
        )}

        {/* 80. FOOT GUARD (Гвардієць піхоти): Shielded 2-Range Guard with Tall Crested Helm */}
        {type === 'foot_guard' && (
          <g>
            {renderPedestal()}
            {/* Broad Armored Shoulders */}
            <path d="M11.5 35 L13.5 24 L31.5 24 L33.5 35 Z" fill={bodyFill} {...outline} />
            {/* Twin-Chevrons Guard Shield */}
            <path d="M16.5 25 L28.5 25 L28.5 30.5 C28.5 33.2 25.5 35 22.5 35.8 C19.5 35 16.5 33.2 16.5 30.5 Z" fill={accentFill} {...outline} strokeWidth={0.95} />
            <path d="M22.5 26.8 L22.5 33.8 M19 29.8 L26 29.8" stroke={carveLine} strokeWidth={1.3} strokeLinecap="round" />
            {/* Face & Tall Guard Helm */}
            <path d="M16 15.6 L29 15.6 L29 23.2 L16 23.2 Z" fill={faceFill} {...outline} />
            {renderEyes(22.5, 19, 2.6, true)}
            <path d="M14 16 L16.2 7.5 L22.5 4.8 L28.8 7.5 L31 16 Z" fill={baseFill} {...outline} />
            <circle cx="22.5" cy="10.2" r="1.8" fill={accentFill} {...outline} strokeWidth={0.85} />
          </g>
        )}

        {/* 81. MARSHAL (Маршал): Supreme Commander with Star Baton & Wide Plumed Bicorne */}
        {type === 'marshal' && (
          <g>
            {/* Marshal Baton on Left */}
            <path d="M8.5 14 L8.5 36.2" stroke={accentFill} strokeWidth={2.8} strokeLinecap="round" />
            <circle cx="8.5" cy="12" r="2" fill={magicFill} {...outline} strokeWidth={0.85} />
            <circle cx="8.5" cy="24" r="1.4" fill={baseFill} {...outline} strokeWidth={0.75} />
            {renderPedestal(true)}
            {/* Braided Marshal Coat */}
            <path d="M12 35 C13 27.4 16 24 22.8 24 C29.6 24 32.6 27.4 33.6 35 Z" fill={bodyFill} {...outline} />
            <path d="M17.5 25 L28 25 M18.5 28.6 L27 28.6 M19.5 32.2 L26 32.2" stroke={accentFill} strokeWidth={1.6} strokeLinecap="round" />
            {/* Face */}
            <path d="M16.2 15.5 L29.4 15.5 L29.4 23.2 L16.2 23.2 Z" fill={faceFill} {...outline} />
            {renderEyes(22.8, 18.8, 2.7, true)}
            {/* Wide Napoleonic Bicorne Hat */}
            <path d="M9.5 16 C12.5 8 18.5 6.8 22.8 6.8 C27.1 6.8 33.1 8 36.1 16 L32.2 14.8 L13.4 14.8 Z" fill={baseFill} {...outline} />
            <circle cx="22.8" cy="11.2" r="2.2" fill={accentFill} {...outline} strokeWidth={0.85} />
          </g>
        )}

        {/* 82. ARCHBISHOP (Імперський драгун / Слон+Кінь): Winged Mitre War-Steed */}
        {type === 'archbishop' && (
          <g>
            {renderPedestal()}
            {/* Steed Neck & Mitre Crest */}
            <path
              d="M14.8 35 L16.5 22.2 L19.8 12.2 L23.8 5.2 L27.5 10.5 L35.2 14 L33.5 19 L26.8 19 L29 27.5 L30.2 35 Z"
              fill={baseFill}
              {...outline}
            />
            {/* Diagonal Bishop Sash & Mitre Cross */}
            <path d="M16.8 33 L27.5 21.5" stroke={accentFill} strokeWidth={2.5} strokeLinecap="round" />
            <path d="M23.5 8.5 L23.5 13 M21.5 10.6 L25.5 10.6" stroke={magicFill} strokeWidth={1.4} strokeLinecap="round" />
            <circle cx="27.2" cy="14.5" r="1.2" fill={stroke} />
          </g>
        )}

        {/* 83. CHANCELLOR (Летюча гармата / Тура+Кінь): Battlement-Crowned War-Steed */}
        {type === 'chancellor' && (
          <g>
            {renderPedestal()}
            {/* Armored Steed Body */}
            <path
              d="M14 35 L15.5 22.5 L19 12.5 L26.5 11.5 L35 14.2 L33.5 19.2 L26.5 19.2 L28.8 27.5 L30.2 35 Z"
              fill={baseFill}
              {...outline}
            />
            {/* Rook Battlement Crown on Crest */}
            <path
              d="M16.8 12.8 L16.8 6.5 L19.4 6.5 L19.4 9 L21.8 9 L21.8 6.5 L24.4 6.5 L24.4 9 L26.8 9 L26.8 6.5 L29.2 6.5 L29.2 12.8 Z"
              fill={accentFill}
              {...outline}
              strokeWidth={0.95}
            />
            <path d="M15.8 26.2 L28.5 26.2" stroke={magicFill} strokeWidth={2} strokeLinecap="round" />
            <circle cx="27.2" cy="15" r="1.2" fill={stroke} />
          </g>
        )}

        {/* 84. AMAZON (Верховний генерал / Ферзь+Кінь): Winged Sovereign Steed with 3-Point Crown */}
        {type === 'amazon' && (
          <g>
            {/* Radiant Imperial Wing */}
            <path d="M12.5 24 L5.5 13 L13.8 15.8 L9.8 9.2 L18 14.8 Z" fill={accentFill} {...outline} />
            {renderPedestal()}
            {/* Sovereign Steed Silhouette */}
            <path
              d="M15.2 35 L16.8 22.2 L19.8 12.2 L27.5 11.2 L35.5 14.5 L33.8 19.5 L27 19.5 L29.2 27.5 L30.6 35 Z"
              fill={baseFill}
              {...outline}
            />
            {/* Tall Sovereign 3-Spire Queen Crown */}
            <path
              d="M16.5 12.4 L16 5.2 L20.4 9.2 L23.5 3.6 L26.6 9.2 L31 5.2 L30.5 12.4 Z"
              fill={accentFill}
              {...outline}
              strokeWidth={0.95}
            />
            <circle cx="23.5" cy="8.2" r="1.5" fill={magicFill} />
            <path d="M16.8 26.5 L29 26.5" stroke={accentFill} strokeWidth={2.2} strokeLinecap="round" />
            <circle cx="27.5" cy="15" r="1.2" fill={stroke} />
          </g>
        )}

        {/* 85. ENGINEER (Інженер / Сапер): Pioneer Helmet, Shovel & Fortification Trowel */}
        {type === 'engineer' && (
          <g>
            {renderPedestal()}
            {/* Leather Apron & Tunic */}
            <path
              d="M15.5 35 L17.5 18.5 L30.5 18.5 L32.5 35 Z"
              fill={baseFill}
              {...outline}
            />
            <path d="M20 20 L28 20 L29 34 L19 34 Z" fill={accentFill} opacity={0.85} {...outline} strokeWidth={0.95} />
            {/* Pioneer Brim Helmet */}
            <path d="M17.5 17.5 Q24 8.5 30.5 17.5 Z" fill={baseFill} {...outline} />
            <path d="M15.2 17.5 L32.8 17.5" stroke={accentFill} strokeWidth={2.2} strokeLinecap="round" />
            {/* Crossed Spade & Wrench-Pick */}
            <path d="M13 29 L33.5 10.5" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" />
            <path d="M31.5 8.5 L36.5 10 L35 14.5 Z" fill={accentFill} {...outline} strokeWidth={0.9} />
            <path d="M12.5 13.5 L15.5 10.5 L18.5 13.5 L15.5 16.5 Z" fill={magicFill} {...outline} strokeWidth={0.9} />
          </g>
        )}

        {/* 86. CHARIOT (Колісниця / Ратха): Spoked War Chariot & Battle Standard */}
        {type === 'chariot' && (
          <g>
            {renderPedestal()}
            {/* Chariot Armored Carriage & Lance */}
            <path d="M15 28 L17.5 14.5 L31 16.5 L32.5 28 Z" fill={baseFill} {...outline} />
            <path d="M24 15.5 L24 6.5" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" />
            <path d="M24 7 L33.5 9.8 L24 12.6 Z" fill={accentFill} {...outline} strokeWidth={0.9} />
            {/* Twin Spoked War Wheel */}
            <circle cx="24" cy="27.5" r="7.5" fill={accentFill} {...outline} strokeWidth={1.2} />
            <circle cx="24" cy="27.5" r="4.8" fill={baseFill} {...outline} strokeWidth={0.95} />
            <path d="M24 20.5 L24 34.5 M17 27.5 L31 27.5 M19 22.5 L29 32.5 M29 22.5 L19 32.5" stroke={stroke} strokeWidth={1} />
            <circle cx="24" cy="27.5" r="1.8" fill={magicFill} {...outline} strokeWidth={0.8} />
          </g>
        )}

        {/* 87. GRIFFON (Грифон): Winged Eagle-Lion Crest */}
        {type === 'griffon' && (
          <g>
            {/* Spread Feathered Wings */}
            <path d="M16 24 L6.5 11.5 L15.5 14.5 L11.5 7 L19.5 13.5 Z" fill={accentFill} {...outline} />
            <path d="M32 24 L41.5 11.5 L32.5 14.5 L36.5 7 L28.5 13.5 Z" fill={accentFill} {...outline} />
            {renderPedestal()}
            {/* Lion Chest & Eagle Head */}
            <path
              d="M17 35 L18.5 21.5 L20.5 12 L25 7.5 L31.5 11.5 L27.5 14 L29.5 22 L31 35 Z"
              fill={baseFill}
              {...outline}
            />
            {/* Hooked Eagle Beak & Eye */}
            <path d="M27.5 11 L35 12.2 L32.5 15.8 L27.2 14.2 Z" fill={magicFill} {...outline} strokeWidth={0.95} />
            <circle cx="26.2" cy="11.8" r="1.2" fill={stroke} />
            {/* Talon Guard */}
            <path d="M20 25 L28 25" stroke={accentFill} strokeWidth={2} strokeLinecap="round" />
          </g>
        )}

        {/* 88. SIEGE_GOLEM (Осадний голем): Monolithic Cracked Stone Colossus */}
        {type === 'siege_golem' && (
          <g>
            {renderPedestal()}
            {/* Massive Shoulders & Battering Fists */}
            <path
              d="M11.5 34.5 L12.5 18 L17.5 11.5 L20 6.8 L28 6.8 L30.5 11.5 L35.5 18 L36.5 34.5 L30.5 34.5 L29 25 L19 25 L17.5 34.5 Z"
              fill={baseFill}
              {...outline}
            />
            {/* Glowing Magma Core & Eye Slit */}
            <path d="M20 11.5 L28 11.5" stroke={magicFill} strokeWidth={2} strokeLinecap="round" />
            <polygon points="24,15.5 28.5,20.5 24,25.5 19.5,20.5" fill={magicFill} {...outline} strokeWidth={0.9} />
            {/* Stone Armor Cracks */}
            <path d="M14.5 21 L18.5 22.5 M33.5 21 L29.5 22.5 M24 25.5 L24 33" stroke={accentFill} strokeWidth={1.3} strokeLinecap="round" />
          </g>
        )}

        {/* 89. EXECUTIONER (Королівський кат): Hooded Headsman with Great-Axe */}
        {type === 'executioner' && (
          <g>
            {renderPedestal()}
            {/* Broad Cloaked Torso & Pointed Hood */}
            <path
              d="M15 35 L17.5 18.5 L20 12 L24 5.8 L28 12 L30.5 18.5 L33 35 Z"
              fill={baseFill}
              {...outline}
            />
            {/* Mask Eye Slit */}
            <path d="M21 13.5 L27 13.5" stroke={magicFill} strokeWidth={1.6} strokeLinecap="round" />
            {/* Giant Double-Bitted Great-Axe */}
            <path d="M13 33 L32.5 8.5" stroke={stroke} strokeWidth={2} strokeLinecap="round" />
            <path
              d="M25.5 8.5 Q31.5 6 35.5 10.5 Q32.5 15.5 27 14.5 Z"
              fill={accentFill}
              {...outline}
              strokeWidth={1.05}
            />
            <path
              d="M25.5 12 Q20 10.5 19.5 6.5 Q24.5 6.2 27.5 9.5 Z"
              fill={accentFill}
              {...outline}
              strokeWidth={0.95}
            />
          </g>
        )}

        {/* 90. SHADOW_ASSASSIN (Тіньовий ассасин): Veiled Shadow-Dancer with Twin Curved Daggers */}
        {type === 'shadow_assassin' && (
          <g>
            {renderPedestal()}
            {/* Twin Curved Shadow Blades */}
            <path d="M18 23 Q9.5 17 11 9.5 Q14.5 14 20.5 19 Z" fill={accentFill} {...outline} strokeWidth={0.95} />
            <path d="M30 23 Q38.5 17 37 9.5 Q33.5 14 27.5 19 Z" fill={accentFill} {...outline} strokeWidth={0.95} />
            {/* Sleek Hooded Silhouette */}
            <path
              d="M16.5 35 L19 20.5 L19.5 12 L24 6.2 L28.5 12 L29 20.5 L31.5 35 Z"
              fill={baseFill}
              {...outline}
            />
            {/* Veil Scarf & Glowing Eyes */}
            <path d="M19.8 15.5 L28.2 15.5 L27.5 20 L20.5 20 Z" fill={accentFill} {...outline} strokeWidth={0.9} />
            <circle cx="22" cy="13.2" r="1" fill={magicFill} />
            <circle cx="26" cy="13.2" r="1" fill={magicFill} />
          </g>
        )}
        {/* 91. MORTAR (Мортира): Heavy Siege Carriage with Elevated Mortar Tube */}
        {type === 'mortar' && (
          <g>
            {renderPedestal()}
            {/* Elevated Cast-Iron Mortar Barrel */}
            <path
              d="M19 25 L27.5 10.5 L34.5 14.5 L26 29 Z"
              fill={baseFill}
              {...outline}
            />
            <path d="M26 11 L35.5 16.5" stroke={accentFill} strokeWidth={2.2} strokeLinecap="round" />
            <circle cx="32.5" cy="9.5" r="2.2" fill={magicFill} {...outline} strokeWidth={0.85} />
            {/* Timber Carriage & Heavy Siege Wheel */}
            <path d="M13.5 31.5 L16 23.5 L30.5 23.5 L33.5 31.5 Z" fill={accentFill} {...outline} strokeWidth={1.1} />
            <circle cx="20.5" cy="29.5" r="5.5" fill={baseFill} {...outline} strokeWidth={1.2} />
            <circle cx="20.5" cy="29.5" r="2" fill={accentFill} {...outline} strokeWidth={0.9} />
            <path d="M20.5 24 L20.5 35 M15 29.5 L26 29.5" stroke={stroke} strokeWidth={0.95} />
          </g>
        )}

        {/* 92. BATTERING_RAM (Облоговий таран): Wheeled Siege Shed & Iron Ram-Head Beam */}
        {type === 'battering_ram' && (
          <g>
            {renderPedestal()}
            {/* Timber Siege Frame */}
            <path
              d="M13 31.5 L15.5 16.5 L24 12 L32.5 16.5 L35 31.5 Z"
              fill={baseFill}
              {...outline}
            />
            {/* Heavy Suspended Ramming Beam & Iron Ram Head */}
            <path d="M11 22.5 L33 22.5 L33 26.5 L11 26.5 Z" fill={accentFill} {...outline} strokeWidth={1.1} />
            <path d="M31.5 20.5 L38.5 24.5 L31.5 28.5 Z" fill={magicFill} {...outline} strokeWidth={1.1} />
            {/* Twin Armored Siege Wheels */}
            <circle cx="17.5" cy="31" r="4" fill={accentFill} {...outline} strokeWidth={1.1} />
            <circle cx="30.5" cy="31" r="4" fill={accentFill} {...outline} strokeWidth={1.1} />
            <circle cx="17.5" cy="31" r="1.4" fill={stroke} />
            <circle cx="30.5" cy="31" r="1.4" fill={stroke} />
          </g>
        )}

        {/* 93. BANNER_BEARER (Прапороносець): Armored Herald with High Fluttering War Standard */}
        {type === 'banner_bearer' && (
          <g>
            {renderPedestal()}
            {/* Standard Pole & Spear Finial */}
            <path d="M29.5 35 L29.5 6.5" stroke={stroke} strokeWidth={1.9} strokeLinecap="round" />
            <polygon points="29.5,4.2 31.6,7.8 27.4,7.8" fill={magicFill} {...outline} strokeWidth={0.85} />
            {/* Swallowtail Battle Banner */}
            <path
              d="M29.5 8 L41.5 10.5 L38 14 L41.5 17.5 L29.5 19.5 Z"
              fill={accentFill}
              {...outline}
              strokeWidth={1.05}
            />
            <circle cx="34" cy="13.8" r="1.6" fill={magicFill} />
            {/* Armored Bearer Silhouette */}
            <path
              d="M14.5 35 L16.5 21 L26 21 L28 35 Z"
              fill={baseFill}
              {...outline}
            />
            <circle cx="21.2" cy="15.5" r="4.2" fill={baseFill} {...outline} />
            <path d="M18 15.2 L24.4 15.2" stroke={accentFill} strokeWidth={1.6} strokeLinecap="round" />
          </g>
        )}

        {/* 94. HORNBLOWER (Горніст): Cloaked Signaler with Raised Warhorn */}
        {type === 'hornblower' && (
          <g>
            {renderPedestal()}
            {/* Cloaked Signaler Body */}
            <path
              d="M14 35 L16.5 20.5 L25.5 20.5 L28 35 Z"
              fill={baseFill}
              {...outline}
            />
            <circle cx="20.5" cy="15" r="4.2" fill={baseFill} {...outline} />
            <path d="M17.5 11.8 Q20.5 8.5 23.8 11.8" fill={accentFill} {...outline} strokeWidth={0.95} />
            {/* Curved Brass Warhorn */}
            <path
              d="M23.5 16.5 Q31 15 35.5 9.5 L38.5 13.5 Q32 20 24.5 19 Z"
              fill={accentFill}
              {...outline}
              strokeWidth={1.05}
            />
            {/* Acoustic Signal Arcs */}
            <path d="M38.5 8.5 Q41 11 39.5 14.5" fill="none" stroke={magicFill} strokeWidth={1.4} strokeLinecap="round" />
            <path d="M41.5 7 Q44.5 11 42.5 16.5" fill="none" stroke={magicFill} strokeWidth={1.2} strokeLinecap="round" />
          </g>
        )}
      </svg>
    );
  }
);

PieceIcon.displayName = 'PieceIcon';

export const WoundPips: React.FC<{ wounds: number; max?: number; compact?: boolean }> = ({
  wounds,
  max = 3,
  compact = false,
}) => {
  return (
    <span
      className={`inline-flex items-center ${compact ? 'gap-0.5' : 'gap-1'}`}
      aria-label={`Поранення: ${wounds} з ${max}`}
    >
      {Array.from({ length: max }).map((_, i) => {
        const filled = i < wounds;
        return (
          <span
            key={i}
            className={`${compact ? 'w-1.5 h-1.5' : 'w-2 h-2'} rounded-full border ${
              filled ? 'bg-[#D64545] border-[#2A0A0A]' : 'bg-transparent border-[#635648]'
            }`}
          />
        );
      })}
    </span>
  );
};
