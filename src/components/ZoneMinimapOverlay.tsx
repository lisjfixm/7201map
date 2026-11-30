import React, { useEffect, useMemo, useRef } from 'react';
import {
  computeMinimapProjection,
  computePlayerHeadingDeg,
  projectWorldToMinimap,
  type MinimapPlayerPose,
  type ZoneMinimapSnapshot,
} from '../three/minimapModel';

interface ZoneMinimapOverlayProps {
  snapshot: ZoneMinimapSnapshot;
  initialPose: MinimapPlayerPose;
  subscribePose: (listener: (pose: MinimapPlayerPose) => void) => () => void;
  compact?: boolean;
}

const VIEW_SIZE = 168;
const PADDING = 22;

export const ZoneMinimapOverlay: React.FC<ZoneMinimapOverlayProps> = ({
  snapshot,
  initialPose,
  subscribePose,
  compact = false,
}) => {
  const playerGroupRef = useRef<SVGGElement | null>(null);
  const coordTextRef = useRef<HTMLSpanElement | null>(null);
  // Capture the opening pose once on mount; it must not re-trigger the subscription
  // when the parent re-renders with a fresh object reference.
  const initialPoseRef = useRef(initialPose);

  const proj = useMemo(
    () => computeMinimapProjection(snapshot.roomWidth, snapshot.roomDepth, VIEW_SIZE, PADDING),
    [snapshot.roomWidth, snapshot.roomDepth],
  );

  // Sync live player arrow position & heading directly via DOM ref (zero React 60Hz re-renders)
  useEffect(() => {
    const applyPose = (pose: MinimapPlayerPose) => {
      const { svgX, svgY } = projectWorldToMinimap(pose.x, pose.z, proj);
      const deg = computePlayerHeadingDeg(pose.yaw);
      if (playerGroupRef.current) {
        playerGroupRef.current.setAttribute(
          'transform',
          `translate(${svgX.toFixed(1)}, ${svgY.toFixed(1)}) rotate(${deg.toFixed(1)})`,
        );
      }
      if (coordTextRef.current) {
        coordTextRef.current.textContent = `${pose.x.toFixed(1)}, ${pose.z.toFixed(1)}`;
      }
    };

    applyPose(initialPoseRef.current);
    return subscribePose(applyPose);
  }, [proj, subscribePose]);

  const initialPos = projectWorldToMinimap(initialPose.x, initialPose.z, proj);
  const initialDeg = computePlayerHeadingDeg(initialPose.yaw);

  return (
    <div
      data-testid="zone-minimap-panel"
      role="region"
      aria-label="區域平面小地圖"
      className={`pointer-events-auto studio-panel rounded-lg border border-white/[0.11] select-none animate-panel-reveal ${
        compact ? 'w-[176px] p-2.5' : 'w-[216px] p-3'
      }`}
    >
      {/* Clean unboxed typographic blueprint header */}
      <div className="flex items-baseline justify-between gap-2 pb-2 border-b border-white/[0.08]">
        <div className="flex items-baseline gap-1.5 min-w-0">
          <span className="font-mono-tabular text-[11px] font-semibold text-[#8bc9b5] shrink-0">
            {snapshot.zoneId}
          </span>
          <span className="text-[11px] font-medium text-[#e4e7ea] truncate">
            {snapshot.zoneName}
          </span>
        </div>
        <span className="text-[10px] text-[#8a939e] whitespace-nowrap shrink-0">
          測試
        </span>
      </div>

      {/* Architectural top-down drafting blueprint SVG */}
      <div className="relative mt-2 rounded-sm overflow-hidden border border-white/[0.07] bg-[#07090b]">
        <svg
          viewBox={`0 0 ${VIEW_SIZE} ${VIEW_SIZE}`}
          className="block w-full h-auto"
          aria-hidden="true"
        >
          <defs>
            <pattern
              id="minimap-grid"
              width="14"
              height="14"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 14 0 L 0 0 0 14"
                fill="none"
                stroke="#141b21"
                strokeWidth="0.6"
              />
            </pattern>
          </defs>
          <rect x="0" y="0" width={VIEW_SIZE} height={VIEW_SIZE} fill="url(#minimap-grid)" />

          {/* Corner drafting registration ticks */}
          <path
            d={`M 6 12 V 6 H 12 M ${VIEW_SIZE - 12} 6 H ${VIEW_SIZE - 6} V 12 M 6 ${VIEW_SIZE - 12} V ${VIEW_SIZE - 6} H 12 M ${VIEW_SIZE - 12} ${VIEW_SIZE - 6} H ${VIEW_SIZE - 6} V ${VIEW_SIZE - 12}`}
            fill="none"
            stroke="#36424d"
            strokeWidth="0.8"
          />

          {/* Subtle North compass tick */}
          <text
            x={VIEW_SIZE * 0.5}
            y="12.5"
            textAnchor="middle"
            fill="#7a8694"
            fontSize="7.5"
            fontFamily="monospace"
            letterSpacing="1"
          >
            N
          </text>

          {/* Room floor footprint */}
          <rect
            x={proj.roomRectX}
            y={proj.roomRectY}
            width={proj.roomRectW}
            height={proj.roomRectH}
            fill="#12171c"
            stroke="#5a6c7a"
            strokeWidth="1.4"
          />

          {/* Obstacle silhouettes */}
          {snapshot.obstacles.map((obs, idx) => {
            const c = projectWorldToMinimap(obs.x, obs.z, proj);
            const rw = Math.max(3, obs.w * proj.scale);
            const rh = Math.max(3, obs.d * proj.scale);
            return (
              <rect
                key={`obs-${idx}`}
                x={c.svgX - rw * 0.5}
                y={c.svgY - rh * 0.5}
                width={rw}
                height={rh}
                fill="#202830"
                stroke="#394652"
                strokeWidth="0.65"
              />
            );
          })}

          {/* Puzzle / clue node markers */}
          {snapshot.puzzles.map((pz) => {
            const pt = projectWorldToMinimap(pz.x, pz.z, proj);
            return (
              <polygon
                key={pz.id}
                points={`${pt.svgX},${pt.svgY - 3.4} ${pt.svgX + 3.4},${pt.svgY} ${pt.svgX},${pt.svgY + 3.4} ${pt.svgX - 3.4},${pt.svgY}`}
                fill={pz.solved ? '#5fa38d' : '#c8a56a'}
                stroke="#090b0d"
                strokeWidth="0.7"
              />
            );
          })}

          {/* Connected doorway openings */}
          {snapshot.doors.map((door) => {
            const pt = projectWorldToMinimap(door.x, door.z, proj);
            const span = Math.max(8, door.width * proj.scale);
            const isHorizontalWall = door.side === 'north' || door.side === 'south';
            const labelOffsetX =
              door.side === 'east' ? 11 : door.side === 'west' ? -11 : 0;
            const labelOffsetY =
              door.side === 'north' ? -7 : door.side === 'south' ? 12 : 3;

            return (
              <g key={door.id}>
                {isHorizontalWall ? (
                  <line
                    x1={pt.svgX - span * 0.5}
                    y1={pt.svgY}
                    x2={pt.svgX + span * 0.5}
                    y2={pt.svgY}
                    stroke={door.isOpen ? '#8bc9b5' : '#c8a56a'}
                    strokeWidth={door.isOpen ? '3' : '2.2'}
                    strokeDasharray={door.isOpen ? '2.5 1.5' : undefined}
                  />
                ) : (
                  <line
                    x1={pt.svgX}
                    y1={pt.svgY - span * 0.5}
                    x2={pt.svgX}
                    y2={pt.svgY + span * 0.5}
                    stroke={door.isOpen ? '#8bc9b5' : '#c8a56a'}
                    strokeWidth={door.isOpen ? '3' : '2.2'}
                    strokeDasharray={door.isOpen ? '2.5 1.5' : undefined}
                  />
                )}
                <text
                  x={Math.max(12, Math.min(VIEW_SIZE - 12, pt.svgX + labelOffsetX))}
                  y={Math.max(10, Math.min(VIEW_SIZE - 5, pt.svgY + labelOffsetY))}
                  textAnchor="middle"
                  fill={door.isOpen ? '#9be8ce' : '#c8a56a'}
                  fontSize="7.5"
                  fontFamily="monospace"
                >
                  {door.targetZone}
                </text>
              </g>
            );
          })}

          {/* Live Player Position & Heading Cone */}
          <g
            ref={playerGroupRef}
            data-testid="minimap-player-marker"
            transform={`translate(${initialPos.svgX.toFixed(1)}, ${initialPos.svgY.toFixed(1)}) rotate(${initialDeg.toFixed(1)})`}
          >
            <path
              d="M 0 0 L -8 -16 A 18 18 0 0 1 8 -16 Z"
              fill="#8bc9b5"
              fillOpacity="0.22"
            />
            <polygon
              points="0,-6.5 4.2,4.2 0,2 -4.2,4.2"
              fill="#f0faf6"
              stroke="#090b0d"
              strokeWidth="0.9"
            />
          </g>
        </svg>
      </div>

      {/* Quiet bottom metric line */}
      <div className="flex items-center justify-between gap-2 pt-2 text-[10px] font-mono-tabular text-[#8a939e]">
        <span>
          {snapshot.roomWidth.toFixed(1)}×{snapshot.roomDepth.toFixed(1)} m
        </span>
        <span ref={coordTextRef} className="text-[#bcc5cf]">
          {initialPose.x.toFixed(1)}, {initialPose.z.toFixed(1)}
        </span>
      </div>
    </div>
  );
};
