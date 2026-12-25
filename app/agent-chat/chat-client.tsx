"use client";
import Link from "next/link";
import { useRef,useState,useEffect,type FormEvent } from "react";
import { ArrowLeft,Bot,Send,RotateCcw,FileText } from "lucide-react";
import { CHAT_MODEL,MAX_QUESTION,type ChatAgent,type Answer } from "../../lib/desk-mind-chat/common";

type Turn={question:string;result?:Answer;error?:string};
const examples=["What are the clinic's opening hours?","Is the clinic open on Sunday?","What is WordPress?"];
const primary="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#6750e8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#5942d5] disabled:opacity-50";
const secondary="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50";

export default function ChatClient({agents}:{agents:ChatAgent[]}){
  const [agentId,setAgentId]=useState(agents[0]?.id??"");
  const [question,setQuestion]=useState("");
  const [turns,setTurns]=useState<Turn[]>([]);
  const [loading,setLoading]=useState(false);
  const pending=useRef(false);
  const endRef=useRef<HTMLDivElement>(null);
  const agent=agents.find(a=>a.id===agentId);
  useEffect(()=>{endRef.current?.scrollIntoView({block:"nearest"});},[turns,loading]);
  function reset(){if(!pending.current){setTurns([]);setQuestion("");}}
  async function send(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    const value=question.trim();
    if(!agent||!value||value.length>MAX_QUESTION||pending.current)return;
    pending.current=true;setLoading(true);setQuestion("");
    setTurns(prev=>[...prev.slice(-19),{question:value}]);
    try{
      const response=await fetch("/api/desk-mind-chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({agentId,question:value})});
      const data=await response.json().catch(()=>null);
      if(!response.ok||!data||typeof data.answer!=="string"||!Array.isArray(data.sources))
        throw new Error(data?.error||"Chat request failed.");
      setTurns(prev=>prev.map((t,i)=>i===prev.length-1?{...t,result:data as Answer}:t));
    }catch(error){
      setTurns(prev=>prev.map((t,i)=>i===prev.length-1?{...t,error:error instanceof Error?error.message:"Chat failed."}:t));
    }finally{pending.current=false;setLoading(false);}
  }
  return <div className="mx-auto max-w-6xl space-y-6">
    <Link href="/agents" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600"><ArrowLeft size={17}/> Back to AI agents</Link>
    <header><h1 className="text-3xl font-bold tracking-tight">Agent playground</h1><p className="mt-2 text-sm text-slate-600">Test answers against your business documents before embedding the chat widget.</p></header>
    {!agent?<section className="rounded-xl border border-slate-200 bg-white p-8"><p>No active AI agents. Create or enable an agent first.</p><Link href="/agents" className={primary+" mt-4"}>Manage agents</Link></section>:
    <div className="grid items-start gap-5 lg:grid-cols-[310px_minmax(0,1fr)]">
      <aside className="space-y-5 rounded-xl border border-slate-200 bg-white p-5">
        <div><label htmlFor="agent" className="block text-sm font-semibold">AI agent</label><select id="agent" value={agentId} disabled={loading} onChange={e=>{setAgentId(e.target.value);reset();}} className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-3 text-sm">{agents.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
        <div className="rounded-lg bg-violet-50 p-3"><p className="text-xs font-semibold text-violet-800">Local model</p><p className="mt-1 break-all text-sm font-medium">{CHAT_MODEL}</p><p className="mt-2 text-xs text-slate-600">No paid AI API calls. This playground overrides the saved cloud provider.</p></div>
        <div><p className="mb-2 text-sm font-semibold">Dental demo questions</p><div className="space-y-2">{examples.map(q=><button key={q} type="button" disabled={loading} onClick={()=>setQuestion(q)} className="w-full rounded-lg border border-slate-200 p-3 text-left text-sm text-slate-700 hover:border-violet-400 disabled:opacity-50">{q}</button>)}</div></div>
        <Link href="/knowledge-index" className="inline-flex items-center gap-2 text-sm font-semibold text-[#6750e8]"><FileText size={16}/> Manage knowledge index</Link>
        <p className="text-xs leading-5 text-slate-500">Use fictional demo data only. Each question is searched independently. Test chats are not saved.</p>
      </aside>
      <section className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
        <header className="flex items-center gap-3 border-b border-slate-100 p-4 sm:p-5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white" style={{backgroundColor:/^#[0-9a-f]{6}$/i.test(agent.brand_color)?agent.brand_color:"#6750e8"}}><Bot size={23}/></div>
          <div className="min-w-0 flex-1"><h2 className="break-words font-bold">{agent.name}</h2><p className="text-xs text-slate-500">Private test chat</p></div>
          <button type="button" onClick={reset} disabled={loading} className={secondary} aria-label="Reset conversation"><RotateCcw size={16}/><span className="hidden sm:inline">Reset</span></button>
        </header>
        <div role="log" aria-label="Chat messages" aria-live="polite" className="h-[440px] space-y-5 overflow-y-auto bg-slate-50 p-4 sm:h-[480px] sm:p-6">
          <div className="max-w-[90%] whitespace-pre-wrap break-words rounded-2xl rounded-tl-sm border border-slate-200 bg-white p-4 text-sm leading-6">{agent.welcome_message}</div>
          {turns.map((turn,i)=><div key={i} className="space-y-3">
            <div className="ml-auto w-fit max-w-[90%] whitespace-pre-wrap break-words rounded-2xl rounded-tr-sm bg-[#6750e8] p-4 text-sm leading-6 text-white">{turn.question}</div>
            {turn.result&&<div className="max-w-[95%] rounded-2xl rounded-tl-sm border border-slate-200 bg-white p-4">
              <p className="whitespace-pre-wrap break-words text-sm leading-6">{turn.result.answer}</p>
              {turn.result.sources.length>0&&<details className="mt-4 border-t border-slate-100 pt-3"><summary className="cursor-pointer text-xs font-semibold text-[#6750e8]">View supporting excerpts ({turn.result.sources.length})</summary>
                {turn.result.sources.map((s,j)=><div key={j} className="mt-3 rounded-lg bg-slate-50 p-3 text-xs leading-5"><p className="break-all font-semibold">{s.name} · Chunk {s.chunk}</p><p className="mt-1 whitespace-pre-wrap break-words text-slate-600">{s.quote}</p></div>)}</details>}
            </div>}
            {turn.error&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{turn.error}</p>}
          </div>)}
          {loading&&<p role="status" className="text-sm text-slate-500">Searching knowledge and generating an answer…</p>}
          <div ref={endRef}/>
        </div>
        <form onSubmit={send} className="border-t border-slate-100 p-4">
          <label htmlFor="question" className="sr-only">Your question</label>
          <div className="flex flex-wrap items-end gap-2">
            <textarea id="question" value={question} onChange={e=>setQuestion(e.target.value)} maxLength={MAX_QUESTION} rows={2} disabled={loading} placeholder="Ask a question about your business…" className="min-w-0 flex-1 resize-y rounded-lg border border-slate-200 p-3 text-sm outline-none focus:ring-2 focus:ring-violet-400"/>
            <button type="submit" disabled={loading||!question.trim()} className={primary}><Send size={16}/> Send</button>
          </div><p className="mt-2 text-right text-xs text-slate-500">{question.length}/{MAX_QUESTION}</p>
        </form>
      </section>
    </div>}
  </div>;
}
