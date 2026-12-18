import { useId } from 'react';
import { PlaqueSurface } from './PlaqueSurface';

// The metal face, lettering, and floral mounts share a lit procedural relief.
// The vector relief supplies a complete fallback when WebGL is unavailable.
export function Insignia() {
  const id=useId().replace(/:/g,'');
  const gold=`${id}-gold`, relief=`${id}-relief`, rose=`${id}-rose`, wing=`${id}-wing`;
  const face=`${id}-face`, rim=`${id}-rim`, grain=`${id}-grain`, shadow=`${id}-shadow`, faceClip=`${id}-face-clip`;
  const outerPath='M100 19H460C472 19 477 27 477 37L493 44C502 50 502 69 493 75L477 82C477 94 470 102 459 102H101C89 102 83 94 83 82L67 75C58 69 58 50 67 44L83 37C83 27 89 19 100 19Z';
  const facePath='M103 29H457L468 44L484 51Q492 60 484 69L468 77L457 92H103L92 77L76 69Q68 60 76 51L92 44Z';
  return <span className="gold-insignia"><PlaqueSurface/><svg viewBox="0 0 560 118" aria-hidden="true">
    <defs>
      <linearGradient id={gold} x1="0" y1="0" x2=".15" y2="1" gradientUnits="objectBoundingBox">
        <stop offset="0" stopColor="#f1d99d"/><stop offset=".26" stopColor="#b28b47"/>
        <stop offset=".46" stopColor="#dfbf7b"/><stop offset=".59" stopColor="#966d32"/>
        <stop offset=".8" stopColor="#c5a05e"/><stop offset="1" stopColor="#a0783b"/>
      </linearGradient>
      <linearGradient id={rim} x1="0" y1="0" x2=".1" y2="1">
        <stop offset="0" stopColor="#f6e1ab"/><stop offset=".12" stopColor="#a8803f"/>
        <stop offset=".24" stopColor="#ddbd78"/><stop offset=".55" stopColor="#c4a05e"/>
        <stop offset=".83" stopColor="#eed49a"/><stop offset="1" stopColor="#8a622d"/>
      </linearGradient>
      <linearGradient id={face} x1="0" y1="0" x2=".35" y2="1">
        <stop offset="0" stopColor="#c4a05e"/><stop offset=".28" stopColor="#e1c184"/>
        <stop offset=".53" stopColor="#d2b073"/><stop offset="1" stopColor="#b18a4d"/>
      </linearGradient>
      <pattern id={grain} width="5.4" height="5.4" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)">
        <path d="M0 .4H5.4M0 3.1H2.4" stroke="#754f1c" strokeOpacity=".07" strokeWidth=".22"/>
        <path d="M0 1.1H5.4" stroke="#fff4cb" strokeOpacity=".16" strokeWidth=".3"/>
      </pattern>
      <clipPath id={faceClip}><path d={facePath}/></clipPath>
      <filter id={shadow} x="-12%" y="-25%" width="124%" height="160%" colorInterpolationFilters="sRGB">
        <feDropShadow dx=".6" dy="2.3" stdDeviation="1.1" floodColor="#775028" floodOpacity=".37"/>
      </filter>
      <filter id={relief} x="-8%" y="-20%" width="116%" height="150%" colorInterpolationFilters="sRGB">
        <feGaussianBlur in="SourceAlpha" stdDeviation=".6" result="bump"/>
        <feDiffuseLighting in="bump" surfaceScale="3.4" diffuseConstant="1.08" lightingColor="#fff7df" result="diffuse">
          <feDistantLight azimuth="225" elevation="48"/>
        </feDiffuseLighting>
        <feComposite in="diffuse" in2="SourceAlpha" operator="in" result="litShape"/>
        <feComposite in="SourceGraphic" in2="litShape" operator="arithmetic" k1="1" result="litGold"/>
        <feSpecularLighting in="bump" surfaceScale="3.4" specularConstant=".85" specularExponent="22" lightingColor="#fff9de" result="specular">
          <feDistantLight azimuth="225" elevation="48"/>
        </feSpecularLighting>
        <feComposite in="specular" in2="SourceAlpha" operator="in" result="highlights"/>
        <feComposite in="litGold" in2="highlights" operator="arithmetic" k2="1" k3=".8" result="metal"/>
        <feDropShadow in="metal" dx=".4" dy="1.4" stdDeviation=".6" floodColor="#76501c" floodOpacity=".55"/>
      </filter>
      <g id={rose} fill={`url(#${gold})`} stroke="#9c7335" strokeWidth=".45">
        <path d="M0-12C7-15 11-9 9-5C17-2 13 6 8 6C7 15-2 15-5 9C-13 12-16 3-10-1C-14-8-5-14 0-12Z"/>
        <path d="M-6-5C-4-11 6-9 5-4C12-2 6 6 2 4C-3 11-9 3-5 0C-10-2-9-6-6-5Z"/>
        <path d="M-3-3C4-7 8 2 1 4C-6 4-6-2-1-2C3-2 4 2 0 2" fill="none" strokeWidth="1.2"/>
      </g>
      <g id={wing} fill="none" stroke={`url(#${gold})`} strokeLinecap="round" strokeLinejoin="round">
        <path d="M91 42C75 30 62 35 52 49C42 64 23 65 22 51C21 39 38 39 37 49C36 55 29 54 29 49M87 82C64 98 50 83 55 68M63 44C64 24 81 21 87 33" strokeWidth="2.0"/>
        <path d="M52 70C27 86 12 67 19 61M47 53C34 28 10 34 12 48M58 77C72 72 74 61 67 56M77 38C92 30 104 30 112 35" strokeWidth="1.15"/>
        <path d="M42 41Q27 19 23 29Q24 39 42 41ZM41 76Q28 96 24 83Q25 75 41 76ZM63 35Q57 16 51 24Q50 32 63 35ZM70 84Q81 102 86 90Q82 84 70 84Z" fill={`url(#${gold})`} strokeWidth=".55"/>
        <path d="M29 31L40 39M29 83L40 77M54 24L62 34M84 91L71 85" stroke="#a67b3b" strokeWidth=".65"/>
        <circle cx="17" cy="59" r="1.5" fill={`url(#${gold})`}/><circle cx="90" cy="34" r="1.4" fill={`url(#${gold})`}/>
      </g>
    </defs>
    <g className="plaque-fallback" filter={`url(#${shadow})`}>
      <path d={outerPath} transform="translate(0 1.5)" fill="#a17b3e" stroke="#8e642d" strokeWidth=".7"/>
      <path d={outerPath} fill={`url(#${rim})`} stroke="#a27c39" strokeWidth=".85"/>
      <path d="M101 20H459C470 20 475 28 475 38M84 38C84 27 90 21 101 21M84 82C85 94 91 100 102 100H458" fill="none" stroke="#fff0bd" strokeWidth=".9" opacity=".8"/>
      <path d={facePath} fill={`url(#${face})`} stroke="#a17b3f" strokeWidth="1.25"/>
      <path d="M104 30H456L467 45L483 52M77 70L93 78L104 91H456" fill="none" stroke="#fff0c1" strokeWidth=".85" opacity=".85"/>
      <path d={facePath} fill={`url(#${grain})`}/>
      <g clipPath={`url(#${faceClip})`} fill="none" stroke="#9c773b" strokeWidth=".42" opacity=".55">
        <path d="M105 35H455M105 86H455M105 42Q116 35 123 42Q117 49 111 43M455 42Q444 35 437 42Q443 49 449 43M105 79Q116 86 123 79M455 79Q444 86 437 79"/>
      </g>
      <g fill="#fae4ae" stroke="#9f793b" strokeWidth=".35">{Array.from({length:43},(_,i)=><g key={i}><circle cx={112+i*8} cy="24.5" r=".82"/><circle cx={112+i*8} cy="97.3" r=".82"/></g>)}</g>
    </g>
    <g filter={`url(#${relief})`}>
      <g fill="none" stroke={`url(#${gold})`} strokeLinecap="round">
        <path d="M241 19C251 8 264 10 269 17M319 19C309 8 296 10 291 17M249 102Q280 112 311 102" strokeWidth="1.6"/>
        <path d="M111 20C115 9 127 11 133 19M449 20C445 9 433 11 427 19" strokeWidth="1.15"/>
      </g>
      <use href={`#${wing}`}/><use href={`#${wing}`} transform="translate(560 0) scale(-1 1)"/>
      <use href={`#${rose}`} transform="translate(52 60) scale(.9)"/><use href={`#${rose}`} transform="translate(508 60) scale(.9)"/>
      <use href={`#${rose}`} transform="translate(280 16) scale(.52)"/>
      <g fill={`url(#${gold})`}><circle cx="280" cy="105" r="2.1"/><circle cx="268" cy="103" r="1.0"/><circle cx="292" cy="103" r="1.0"/></g>
    </g>
    <text x="280.2" y="77.15" textAnchor="middle" className="insignia-lettering plaque-fallback" fill="#f5dfa9" stroke="#f5dfa9" strokeWidth=".70">The Word Cabinet</text>
    <text x="280" y="76.5" textAnchor="middle" className="insignia-lettering plaque-fallback" fill="#4a301d" stroke="#4a301d" strokeWidth=".70" paintOrder="stroke">The Word Cabinet</text>
  </svg></span>;
}
