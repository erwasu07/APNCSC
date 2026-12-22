import React, {useState} from 'react';
import {ChevronDown, Search, X, type LucideIcon} from 'lucide-react';

export function staffLabel(name:string) {
  return name.replace(/(?:\s*\(Staff Admin\))+\s*$/i,'').trim() || 'Staff Admin';
}

export function ConsoleBrand(){
  return <svg className="ac-mark" viewBox="0 0 64 64" width="44" height="44" aria-hidden="true">
    <circle cx="32" cy="32" r="31" fill="none" stroke="#ffde96" strokeWidth="1.6"/>
    <path d="M19 28a13 13 0 0 1 26 0L32 33Z" fill="#ffda83"/>
    <path d="M11 26q13 0 21 8q8-8 21-8v15q-12 0-21 8q-9-8-21-8Z" fill="white"/>
    <path d="M32 34v15M10 45q14 1 22 8q8-7 22-8" stroke="#ffdb90" strokeWidth="2" fill="none"/>
  </svg>
}

export type MenuGroup<T extends string>={
  key:string;
  label:string;
  collapsible:boolean;
  items:{id:T;label:string;icon:LucideIcon;count?:number;badgeColor?:string}[];
};

export function filterMenu<T extends string>(groups:MenuGroup<T>[],query:string){
  const words=query.toLowerCase().trim().split(/\s+/);
  return groups.map(group=>({...group,items:group.items.filter(item=>{
    const label=(group.label+' '+item.label).toLowerCase();
    return words.every(word=>label.includes(word));
  })})).filter(group=>group.items.length);
}

export function AdminClassicMenu<T extends string>({groups,active,compact,select}:{
  groups:MenuGroup<T>[]; active:T; compact:boolean; select:(id:T)=>void;
}){
  const [query,setQuery]=useState('');
  const [closed,setClosed]=useState<Record<string,boolean>>({});
  const term=compact?'':query.trim();
  const visible=filterMenu(groups,term);
  const go=(id:T)=>{
    setQuery('');
    const parent=groups.find(g=>g.items.some(item=>item.id===id));
    if(parent)setClosed(prev=>({...prev,[parent.key]:false}));
    select(id);
  };
  return <nav aria-label="Staff sections" className="ac-menu">
    {!compact && <div className="ac-find">
      <Search size={17} aria-hidden="true"/>
      <input type="text" aria-label="Find a section" placeholder="Find a section" value={query}
        onChange={e=>setQuery(e.target.value)}
        onKeyDown={e=>{
          if(e.key==='Enter' && visible.length===1 && visible[0].items.length===1)go(visible[0].items[0].id);
          if(e.key==='Escape' && query){e.stopPropagation();setQuery('')}
        }}/>
      {query && <button type="button" aria-label="Clear section search" onClick={()=>setQuery('')}><X size={16}/></button>}
    </div>}
    <div className="ac-links" key={term}>
      {!visible.length && <p role="status">No matching section. Try a shorter name.</p>}
      {visible.map(group=>{
        const expanded=compact || !!term || !group.collapsible || !closed[group.key];
        return <div className="ac-group" key={group.key}>
          {!compact && group.collapsible && (term ? <div className="ac-label">{group.label}</div> :
            <button type="button" className="ac-label" aria-expanded={expanded}
              onClick={()=>setClosed(prev=>({...prev,[group.key]:!prev[group.key]}))}>
              {group.label}<ChevronDown size={15}/>
            </button>)}
          {expanded && group.items.map(({id,label,icon:Icon,count,badgeColor})=>
            <button key={id} type="button" className="ac-link" aria-current={id===active?'page':undefined}
              title={compact ? label+(count===undefined?'':' ('+count+')') : undefined}
              aria-label={compact?label:undefined} onClick={()=>go(id)}>
              <Icon size={18} aria-hidden="true"/>
              {!compact && <><span>{label}</span>{count!==undefined &&
                <b className={badgeColor||''}>{count}</b>}</>}
            </button>)}
        </div>
      })}
    </div>
  </nav>
}
