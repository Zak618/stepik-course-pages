// Only sanitizer transformations already observed in Stepik are normalized.
export function canonical(html) {
  return html.replace(/\b(?:line-height|border-collapse|border-bottom|vertical-align|table-layout|word-break|overflow-wrap|max-width):[^;"<>]*;/g,'').replaceAll('&#39;',"'").replaceAll('&#x27;',"'")
    .replace(/<([a-z][\w-]*)([^<>]*?)>/gi,(_,tag,attributes) => {
      const attrs = [...attributes.matchAll(/([\w-]+)="([^"]*)"/g)]
        .filter(m => !(tag.toLowerCase() === 'iframe' && m[1] === 'title'))
        .map(m => [m[1],m[1] === 'rel' ? m[2].split(/\s+/).filter(v=>v!=='nofollow').sort().join(' ') : m[2]]);
      // Stepik adds its standard safety rel to external links even without target.
      if(tag.toLowerCase()==='a' && !attrs.some(([key])=>key==='rel')) attrs.push(['rel','noopener noreferrer']);
      attrs.sort((a,b)=>a[0].localeCompare(b[0]));
      return '<' + tag.toLowerCase() + attrs.map(([k,v])=>' '+k+'="'+v+'"').join('') + '>';
    });
}
