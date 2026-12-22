import { useRef } from 'react';
import { useTilt } from '../lib/tilt';

/*
 * Line-art barista scene (from the printed menu), redrawn as SVG strokes.
 * Each depth layer flies in from its own Z distance while its lines draw
 * themselves, so the pieces "join together" into the picture. Afterwards the
 * whole scene tilts in 3D with the pointer / phone tilt.
 */

// [layer depth (px), delay (s), paths]
const LAYERS = [
  {
    z: -60, from: 'translate3d(-40px, 30px, -420px) rotateY(35deg)', delay: 0, cls: 'bs-counter', paths: [
      'M27 216 C 110 213, 250 214, 343 212',
      'M27 225 L 60 226',
      'M75 225 C 150 223, 220 224, 280 223',
      'M290 223 L 340 222',
    ],
  },
  {
    z: 30, from: 'translate3d(-160px, 20px, 260px) rotateY(-40deg)', delay: 0.35, cls: 'bs-machine', paths: [
      // body
      'M47 135 C 80 133, 130 134, 161 135 L 160 172 C 120 173, 80 172, 48 172 Z',
      // lower section + feet
      'M50 172 L 55 195 L 152 195 L 157 172',
      'M55 196 L 152 197 L 151 201 L 56 200 Z',
      'M58 201 L 60 214 M146 201 L 144 214',
      'M66 178 L 145 178',
      // portafilter
      'M161 146 C 173 148, 175 160, 162 166',
      // cups on top
      'M54 105 L 72 105 L 71 133 L 55 133 Z',
      'M54 112 C 46 112, 47 122, 54 121',
      'M59 116 L 66 119 L 59 122',
      'M82 105 L 97 105 L 97 133 L 82 133 Z',
      'M86 114 L 93 117 L 86 121',
      // small cups on machine
      'M124 125 L 139 125 L 137 133 L 126 133 Z',
      'M145 126 L 156 126 L 155 133 L 146 133 Z',
    ],
  },
  {
    z: 0, from: 'translate3d(0, -40px, -520px) rotateX(30deg)', delay: 0.7, cls: 'bs-barista', paths: [
      // beanie
      'M207 90 C 204 72, 238 66, 240 90 C 232 87, 214 87, 207 90 Z',
      // face
      'M209 94 C 209 120, 236 122, 236 94',
      'M207 90 C 200 98, 205 106, 209 108 M240 90 C 246 98, 241 106, 237 108',
      // shoulders & torso
      'M214 116 C 200 120, 186 124, 182 140 C 180 150, 182 156, 190 158',
      'M231 116 C 246 120, 262 126, 266 142 C 268 156, 266 162, 258 164',
      'M216 117 L 221 132 L 228 117',
      'M196 158 L 200 210 M254 164 L 250 210',
      // arms reaching to the cup
      'M190 158 C 196 152, 204 148, 212 150',
      'M258 164 C 246 166, 236 164, 226 162',
      'M200 140 C 204 146, 210 148, 214 146',
      // cup / pitcher in hands
      'M211 148 L 226 148 L 224 166 L 213 166 Z',
      // apron
      'M206 178 L 240 178 L 241 212 L 206 212 Z',
      // watch
      'M241 160 L 244 167',
    ],
  },
  {
    z: 70, from: 'translate3d(-60px, 60px, 360px) rotateY(25deg)', delay: 1.05, cls: 'bs-sign', paths: [
      // menu board
      'M172 174 L 203 172 L 207 212 L 168 213 Z',
      'M178 180 L 196 179',
      'M176 186 L 194 186 M176 192 L 190 192 L 198 192 M176 198 L 186 198 L 198 198',
      // plant
      'M256 200 L 274 200 L 272 212 L 258 212 Z',
      'M265 200 C 262 192, 254 190, 252 196 C 256 198, 262 196, 265 200',
      'M265 200 C 268 190, 278 188, 281 195 C 276 198, 270 197, 265 200',
      'M265 199 C 264 190, 270 184, 274 190',
    ],
  },
  {
    z: -10, from: 'translate3d(160px, 10px, 300px) rotateY(45deg)', delay: 1.3, cls: 'bs-grinder', paths: [
      // lid
      'M286 103 L 327 103 L 326 110 L 287 110 Z',
      // hopper
      'M288 110 L 300 148 L 314 148 L 325 110',
      // body
      'M296 148 L 318 148 L 320 160 L 294 160 Z',
      'M290 162 L 330 162 L 329 180 L 291 180 Z',
      // stand
      'M302 180 L 302 210 M328 180 L 330 212',
      'M285 212 L 332 212',
      // spout
      'M296 182 C 289 186, 292 196, 289 205 C 288 209, 286 211, 285 212',
    ],
  },
  {
    z: 110, from: 'translate3d(0, 80px, 600px)', delay: 1.6, cls: 'bs-steam', paths: [
      // the big swirl of steam rising from the cup
      'M131 123 C 122 105, 150 92, 154 82 C 158 72, 140 74, 148 63 C 158 52, 196 56, 210 50 C 222 44, 186 40, 196 32 C 206 25, 246 24, 250 40 C 254 54, 236 64, 210 74',
      'M176 118 C 186 106, 200 110, 206 106',
    ],
  },
];

export default function BaristaScene({ className = '' }) {
  const stage = useRef(null);

  useTilt(stage);

  return (
    <div className={`barista-scene ${className}`} aria-hidden>
      <div className="bs-stage" ref={stage}>
        {LAYERS.map((layer) => (
          <svg
            key={layer.cls}
            className={`bs-layer ${layer.cls}`}
            viewBox="0 0 360 252"
            preserveAspectRatio="xMidYMid meet"
            style={{ '--z': `${layer.z}px`, '--from': layer.from, '--d': `${layer.delay}s` }}
          >
            {layer.paths.map((d, i) => (
              <path key={i} d={d} pathLength="1" style={{ '--i': i }} />
            ))}
          </svg>
        ))}
      </div>
    </div>
  );
}
