import { useEffect, useRef } from 'react';
import gsap from 'gsap';

const assets = import.meta.env.BASE_URL + 'assets/';

// Trace in the original 1122 × 1402 coordinate space. Two separate layers allow
// the back earcup to disappear naturally behind the curls of the statue.
const marble = `M0 1146 41 1129 Q41 1117 99 1101 Q110 1081 153 1079
 Q142 1050 168 1043 Q210 1013 287 1023 Q320 990 348 993 L405 990 409 903
 Q396 900 381 870 Q358 829 346 792 C338 751 313 731 321 668 Q309 658 310 628
 Q286 617 291 579 Q262 564 283 525 Q258 467 290 427 Q307 369 343 359
 C344 321 372 302 416 302 Q442 273 484 285 L514 275 Q542 266 567 281
 Q610 261 641 295 Q663 292 684 312 Q702 310 720 326 Q749 330 782 378
 Q811 390 820 424 Q837 443 839 468 Q876 501 865 553 Q872 582 865 609
 Q866 652 846 669 L837 697 Q833 746 805 762 Q813 781 794 806
 Q791 835 770 847 Q766 875 748 882 L752 954 799 964 Q843 956 869 986
 C940 978 967 981 990 1028 Q1041 1006 1050 1049 Q1072 1040 1082 1063
 L1122 1075 V1402 H0Z`;
const cable = 'M794 792 C780 860 833 897 927 917 C1078 950 1085 833 1019 862 C935 900 945 1055 1125 1084 S1336 1220 1224 1334';

export function Portrait({ playing, onToggle }: { playing: boolean; onToggle: () => void }) {
  const frame = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = frame.current!;
    const media = gsap.matchMedia();
    media.add('(hover: hover) and (pointer: fine)', () => {
      const sun = el.querySelector('.portrait-sun');
      const notes = el.querySelector('.portrait-notes');
      const shift = (node: Element | null, axis: string) => gsap.quickTo(node, axis, { duration: .7, ease: 'power3.out' });
      const sx = shift(sun, 'x'), sy = shift(sun, 'y');
      const nx = shift(notes, 'x'), ny = shift(notes, 'y');
      function move(event: PointerEvent) {
        if (hero.querySelector('.opening')) return;
        const x = event.clientX / innerWidth - .5;
        const y = event.clientY / innerHeight - .5;
        sx(x * 32); sy(y * 28); nx(-x * 44); ny(-y * 42);
      }
      const hero = el.closest('.home-masthead')!;
      const reset = () => { sx(0); sy(0); nx(0); ny(0); };
      hero.addEventListener('pointermove', move as EventListener);
      hero.addEventListener('pointerleave', reset);
      return () => {
        hero.removeEventListener('pointermove', move as EventListener);
        hero.removeEventListener('pointerleave', reset);
      };
    });
    return () => media.revert();
  }, []);

  return (
    <div className="portrait" ref={frame} data-playing={playing}>
      <svg className="portrait-scene" viewBox="-110 120 1370 1110" role="img" aria-label="Un buste romain en marbre blanc porte un casque audio rouge.">
        <defs>
          <path id="marble-outline" d={marble} />
          <clipPath id="marble"><use href="#marble-outline" /></clipPath>
          <clipPath id="band"><path d="M200 140H1030V890H565V368L459 318H200Z" /></clipPath>
          <clipPath id="bust"><path d="M-20 90H1150V1098L1035 1340H45L-4 1110Z" /></clipPath>
          <filter id="shadow" x="-40%" y="-30%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="15" />
          </filter>
          <path id="spark" d="M0-46C5-8 9-5 37 0 9 5 5 8 0 46-5 8-9 5-37 0-9-5-5-8 0-46Z" />
        </defs>
        <g className="portrait-sun">
          <circle className="portrait-disc" cx="605" cy="731" r="467" />
        </g>
        <g className="portrait-model">
          <image className="headset" href={assets + 'headphones.webp'} x="191" y="146" width="840" height="760" />
          <g clipPath="url(#bust)">
            <g clipPath="url(#marble)">
              <image className="portrait-photo" href={assets + 'roman-portrait.webp'} width="1122" height="1402" />
              <g className="cast-shadow" filter="url(#shadow)" fill="#170602" opacity=".65">
                <ellipse cx="781" cy="657" rx="114" ry="153" />
                <path d="M516 243Q722 270 753 579L860 532Q767 290 516 243Z" />
              </g>
            </g>
          </g>
          <g className="headset" clipPath="url(#band)">
            <image href={assets + 'headphones.webp'} x="191" y="146" width="840" height="760" />
          </g>
          <g className="cord" fill="none" strokeLinecap="round">
            <path d={cable} stroke="#8f160e" strokeWidth="12" pathLength="1" />
            <path d={cable} stroke="#f13a20" strokeWidth="8" transform="translate(-1 -2)" pathLength="1" />
          </g>
        </g>
        <g className="portrait-notes" fill="currentColor">
          <g className="sparks">
            <use href="#spark" transform="translate(959 291) rotate(10) scale(1.3)" />
            <use href="#spark" transform="translate(1040 240) rotate(10) scale(.5)" />
            <use href="#spark" transform="translate(52 866) rotate(-12) scale(.91)" />
          </g>
          <g className="sound-rays" stroke="currentColor" fill="none" strokeLinecap="round" strokeWidth="11">
            <path d="M964 537q30-32 59-48" />
            <path d="M982 582q51-17 107-22" />
            <path d="M985 631q38 3 73 17" />
          </g>
          <g className="salute" transform="translate(-18 398) rotate(-13)">
            <text lang="la" y="-15">Ave !</text>
            <path d="M4 11Q66-11 167 1M48 7C19 82 135 166 173 92Q190 57 155 62C110 69 127 145 209 161M179 133Q200 153 215 161L177 177" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" pathLength="1" />
          </g>
        </g>
      </svg>
      <button className="listen-area" type="button" aria-label="Musique du casque" aria-pressed={playing} title={playing ? 'Couper la musique' : 'Écouter la musique'} onClick={onToggle} />
    </div>
  );
}
