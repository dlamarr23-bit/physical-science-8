export function chapterDecks(read) {
  const glossary = read('glossary.html');
  const plain = html => html.replace(/<[^>]*>/g, ' ').replace(/&(?:amp|middot|rsquo|quot|nbsp|#x27|lt|gt);/g,
    token => ({'&amp;':'&','&middot;':'·','&rsquo;':"'",'&quot;':'"','&nbsp;':' ','&#x27;':"'",'&lt;':'<','&gt;':'>'})[token]).replace(/\s+/g, ' ').trim();
  const normalize = text => text.toLowerCase().replace(/[’‘]/g, "'").replace(/[‐‑–]/g, '-');
  const folders = [...glossary.matchAll(/class="unit-title"[^>]*>(Unit (\d+): [^<]+)<\/a>/g)]
    .map(([, title, unit]) => ({id:'f-glossary-u'+unit, name:plain(title), parent:null}));
  const entries = glossary.split(/<div class="gterm(?: [^"]*)?" data-term="/).slice(1).map(block => {
    const match = block.match(/<b>([\s\S]*?)<\/b>[\s\S]*?<\/button><\/div>([\s\S]*?)<div class="gunit">([\s\S]*?)<\/div>/);
    if (!match) throw Error('Unrecognized glossary entry: '+block.slice(0,60));
    const term = plain(match[1]), def = plain(match[2]);
    const escaped = normalize(term).replace(/[.*+?^$(){}|[\]\\]/g, '\\$&');
    return {term, def, links:match[3], pattern:new RegExp('(?<![a-z0-9])'+escaped+'(?![a-z0-9])')};
  });
  const sets = [], data = {};
  for (const [,file,chapter,unit,number,name] of glossary.matchAll(/href="\.\/([^"]+\.html)"><span class="check" data-chapter="(u(\d+)-t(\d+))"><\/span> ([^<]+)<\/a>/g)) {
    const main = read(file).match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1];
    const body = normalize(plain(main.replace(/<(script|style|nav)\b[^>]*>[\s\S]*?<\/\1>/g,' ')));
    const cards = entries.filter(e => e.links.includes('"./'+file+'"') || e.pattern.test(body)).map(({term,def})=>({term,def}));
    const id = 'glossary-'+chapter;
    if (!cards.length || data[id]) throw Error('Invalid chapter '+chapter);
    data[id] = {cards};
    sets.push({id, title:plain(name), unit:Number(unit), number:Number(number), chapter:id, folder:'f-glossary-u'+unit,
      path:'/flashcards/my/'+id+'/', book:true, count:cards.length, terms:cards.map(c=>c.term)});
  }
  if (folders.length !== 6 || sets.length !== 21) throw Error('Expected six units and 21 chapters');
  return {library:{v:3, folders, sets, removed:[]}, data};
}
