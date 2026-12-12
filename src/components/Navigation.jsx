import { sections } from '../sections.js';

const glyphMap = { A:[1397,29,86,112],C:[555,195,133,121],D:[964,212,106,91],E:[984,399,68,76],F:[833,198,85,105],I:[913,212,47,94],J:[16,546,43,179,7],K:[158,32,65,105],L:[364,36,85,96],M:[1052,385,119,98],N:[1324,53,84,94],O:[1254,49,81,91],P:[967,24,112,117],Q:[217,382,92,105],R:[1115,45,93,105],S:[1200,65,66,69],T:[1240,210,116,102],U:[304,411,64,74],X:[559,539,169,177],Y:[763,397,78,98] };

function Lettering({ label }) {
  const letters = [...label.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()];
  return letters.map((letter, index) => {
    if(letter===' ')return <span className="glyph-space" key={index} style={{width:22,flex:'none'}}/>;
    if(letter==='5')return <svg className="glyph" key={index} width="44" height="59" viewBox="0 0 44 59"><path fill="white" d="M5 3 41 0 40 12 15 14 14 23Q43 17 43 39Q43 60 4 58L1 46Q30 53 30 39Q30 29 3 35Z"/></svg>;
    // Complete the new labels from the same cutout atlas, without a system-font fallback.
    if(letter==='H')return <span className="glyph ink-h" key={index}><Lettering label="I"/><Lettering label="I"/><i/></span>;
    const glyph = glyphMap[letter==='W'?'M':letter==='G'?'C':letter];
    if (!glyph) return <span className="fallback-letter" key={index}>{letter}</span>;
    const [x,y,w,h,atlas=5] = glyph;
    const sy = 59/h, sx = atlas===7 ? .52 : letter==='X' ? .36 : .55;
    return <span className={`glyph${letter==='W'?' ink-w':letter==='G'?' ink-g':''}`} key={index} style={{
      width:w*sx, height:h*sy, backgroundImage:`url(assets/native/menu-atlas-${atlas}.png)`,
      backgroundSize:`${1536*sx}px ${(atlas===5?768:1536)*sy}px`,
      backgroundPosition:`${-x*sx}px ${-y*sy}px`,
    }} />;
  });
}

export function Navigation({ selected, buttons, onSelect, onOpen, canHover }) {
  return <main id="menu">
    <div className="command-caption" aria-hidden="true">SELECT A COMMAND</div>
    <nav id="commands" aria-label="Portfolio sections">
      {sections.map(({ label }, index) => <button
        key={label} className={`command${index>=6?' collection-command':''}`} data-section={index} aria-label={label}
        aria-current={selected===index ? 'true' : 'false'}
        ref={node => { buttons.current[index] = node; }}
        onPointerEnter={() => { if (canHover()) onSelect(index); }}
        onFocus={() => onSelect(index)} onClick={() => onOpen(index)}
      ><span className="menu-no" aria-hidden="true">0{index+1}</span>
        <span className="glyphs" aria-hidden="true"><Lettering label={label} /></span>
      </button>)}
    </nav>
    <div id="menu-caption"><span id="selection-number">0{selected+1} / {String(sections.length).padStart(2,'0')}</span><p id="selection-description">{sections[selected].description}</p></div>
  </main>;
}

export function MenuHeading({ selected }) {
  return <><aside className="menu-heading" aria-hidden="true">
    <div className="look-at-me"><span>Don’t Look at Me</span><span>Like That</span></div>
    <div className="owner">ETHAN PACHECO</div>
    <div className="menu-main">MeNu: MaiN<small>SELECT A COMMAND</small></div>
    <div className="section-counter">{String(selected+1).padStart(2,'0')}</div>
  </aside><div className="command-mark" aria-hidden="true" /></>;
}
