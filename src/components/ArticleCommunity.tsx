import React, {useState, useEffect} from 'react';
import {ArrowRight, MessageSquareText} from 'lucide-react';

const channels = [
  ['Connect with us on WhatsApp','https://whatsapp.com/channel/0029VbDgSe75a248qEZAbL3g','#16783a',
    'M12 0a11.9 11.9 0 0 0-10.3 17.85L0 24l6.3-1.65A11.94 11.94 0 1 0 12 0Zm0 2a9.94 9.94 0 1 1-5.4 18.2l-3.74.98 1-3.65A9.94 9.94 0 0 1 12 2ZM8 6.4c-.4 0-1.9 1.1-1.9 3.1 0 2.2 3.6 7.2 8.4 8.2 1.6.35 3.5-.75 3.5-2.5 0-.4-2.8-1.8-3.2-1.8-.5 0-1.3 1.6-1.7 1.6-1 0-4-2.6-4-3.5 0-.4 1.2-1.3 1.2-1.8 0-.35-1.1-3.3-1.5-3.3Z'],
  ['Subscribe on YouTube','https://youtube.com/@cscdostt?si=k9b2CPlk5Tt_31vi','#c91621',
    'M23.5 6.2a3 3 0 0 0-2.1-2.1C19.55 3.6 12 3.6 12 3.6s-7.55 0-9.4.5A3 3 0 0 0 .5 6.2a31 31 0 0 0 0 11.6 3 3 0 0 0 2.1 2.1c1.85.5 9.4.5 9.4.5s7.55 0 9.4-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 0-11.6ZM9.6 15.6V8.4l6.23 3.6Z'],
  ['Follow us on Instagram','https://www.instagram.com/cscdost?lqvp=MWl3NTF6ZzdldTJxYg%3D%3D&utm_source=qr','linear-gradient(110deg,#6935b5,#ba205b,#c53523)',
    'M7 0h10a7 7 0 0 1 7 7v10a7 7 0 0 1-7 7H7a7 7 0 0 1-7-7V7a7 7 0 0 1 7-7Zm0 2.2A4.8 4.8 0 0 0 2.2 7v10A4.8 4.8 0 0 0 7 21.8h10a4.8 4.8 0 0 0 4.8-4.8V7A4.8 4.8 0 0 0 17 2.2ZM12 5.84a6.16 6.16 0 1 1 0 12.32 6.16 6.16 0 0 1 0-12.32Zm0 2.16a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm6.4-3.84a1.44 1.44 0 1 0 0 2.88 1.44 1.44 0 0 0 0-2.88Z']
];

export function FollowBox(){
  return <div className="community-follow" aria-label="Follow CSC Dost" role="group">
    {channels.map(([title,href,background,d])=><a key={title} href={href} target="_blank" rel="noopener noreferrer" style={{background}}>
      <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24"><path fill="white" fillRule="evenodd" d={d}/></svg>{title}
    </a>)}
  </div>
}
export function Author(){
  return <span className="community-author"><img width="48" height="48" src="/er-wasu.webp" alt=""/>Er. Wasu</span>
}
export function ApplyButton({service}:{service:string}){
  return <div className="community-apply">
    <a href={'/apply?service='+encodeURIComponent(service)}>Apply Now by Your Digital CSC <ArrowRight size={21}/></a>
    <small>Optional paid assistance from CSC Dost. You can also apply through the official portal.</small>
  </div>
}

type Entry = {id:string,name:string,text:string,date:string};
export function Comments({topic}:{topic:string}){
  const url='/api/article-comments/'+encodeURIComponent(topic);
  const [rows,setRows]=useState<Entry[]>([]);
  const [busy,setBusy]=useState(true);
  const [message,setMessage]=useState('Loading comments…');
  const [version,refresh]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    setBusy(true);
    fetch(url,{signal:controller.signal,cache:'no-store'}).then(async res=>{
      if(!res.ok) throw Error();
      const data=await res.json();
      if(controller.signal.aborted)return;
      setRows(data.comments);setMessage('');
    }).catch(()=>{if(!controller.signal.aborted)setMessage('Could not load comments. Please refresh.')})
    .finally(()=>{if(!controller.signal.aborted)setBusy(false)});
    return ()=>controller.abort();
  },[url,version]);
  async function send(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(busy)return;
    const form=e.currentTarget;
    setBusy(true);setMessage('Posting…');
    try{
      const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(form)))});
      const data=await res.json();
      if(!res.ok){setMessage(data.error || 'Could not post. Try again.');return}
      setRows(data.comments);form.reset();setMessage('Your comment was posted.');
    }catch{setMessage('Connection failed. Refresh before retrying.')}
    finally{setBusy(false)}
  }
  return <section className="discussion" aria-label="Reader comments">
    <header><h2><MessageSquareText size={22}/> Comments</h2><button type="button" disabled={busy} onClick={()=>refresh(v=>v+1)}>Refresh</button></header>
    <form onSubmit={send}>
      <p>Comments are public. Keep personal details, phone numbers and ID numbers private.</p>
      <label>Display name<input name="name" required minLength={2} maxLength={48} autoComplete="nickname"/></label>
      <label>Comment<textarea name="text" required rows={3} minLength={2} maxLength={800} placeholder="Ask a question or share a helpful update"/></label>
      <button disabled={busy}>Post comment</button>
      <span role="status">{message || (!rows.length?'Be the first to comment.':'')}</span>
    </form>
    {rows.map(r=><div key={r.id}><strong>{r.name}</strong> <time dateTime={r.date}>{new Date(r.date).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'})}</time><p>{r.text}</p></div>)}
  </section>
}
