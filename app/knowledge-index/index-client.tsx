"use client";

import Link from "next/link";
import { useRef,useState,type FormEvent } from "react";
import { ArrowLeft,CheckCircle2,Database,FileText,Search,X } from "lucide-react";
import { MAX_QUERY_CHARS,type Agent,type IndexedDocument,type SearchMatch } from "../../lib/desk-mind-index/common";
const btn="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#6750e8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#5942d5] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6750e8]";
const secondary="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6750e8]";
const input="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-[#6750e8]";
type Notice={error:boolean;text:string};

async function post(body:Record<string,unknown>) {
  const response=await fetch("/api/desk-mind-index",{
    method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),
  });
  const data=await response.json().catch(()=>null);
  if(!response.ok || !data) throw new Error(data?.error||"Request failed. Check the API route and server.");
  return data;
}

export default function IndexClient({agents,initialDocuments}:{agents:Agent[];initialDocuments:IndexedDocument[]}) {
  const [agentId,setAgentId]=useState(agents[0]?.id??"");
  const [documents,setDocuments]=useState(initialDocuments);
  const [query,setQuery]=useState("");
  const [matches,setMatches]=useState<SearchMatch[]|null>(null);
  const [preview,setPreview]=useState<{id:string;name:string;count:number;chunks:string[]}|null>(null);
  const [notice,setNotice]=useState<Notice|null>(null);
  const [busy,setBusy]=useState<{action:string;id:string}|null>(null);
  const pending=useRef(false);
  const scoped=documents.filter((doc)=>doc.agent_id===agentId);
  const indexed=scoped.filter((doc)=>doc.chunk_count>0);
  const chunkCount=indexed.reduce((sum,doc)=>sum+doc.chunk_count,0);

  function start(action:string,id:string) {
    if(pending.current) return false;
    pending.current=true;setBusy({action,id});setNotice(null);
    return true;
  }
  function end(){pending.current=false;setBusy(null);}
  function failure(error:unknown){setNotice({error:true,text:error instanceof Error?error.message:"Request failed."});}
  async function inspect(doc:IndexedDocument) {
    if(!start("preview",doc.id))return;
    setPreview(null);
    try {
      const data=await post({action:"preview",documentId:doc.id});
      setPreview({id:doc.id,name:doc.file_name,count:data.count,chunks:data.chunks});
    }catch(error){failure(error);}finally{end();}
  }
  async function index(doc:IndexedDocument) {
    if(!start("index",doc.id))return;
    setMatches(null);
    try {
      const data=await post({action:"index",documentId:doc.id});
      setDocuments((previous)=>previous.map((item)=>item.id===doc.id?{...item,chunk_count:data.count,indexed_at:data.indexedAt}:item));
      setNotice({error:false,text:"Document indexed successfully. "+data.count+" chunks saved."});
    }catch(error){failure(error);}finally{end();}
  }
  async function search(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(!query.trim()||!agentId||!start("search",agentId))return;
    setMatches(null);
    try {
      const data=await post({action:"search",agentId,query});
      setMatches(data.matches);
    }catch(error){failure(error);}finally{end();}
  }

  return <div className="mx-auto max-w-7xl space-y-6">
    <Link href="/knowledge-base" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#6750e8]"><ArrowLeft size={17} aria-hidden="true"/> Back to knowledge base</Link>
    <header>
      <h1 className="text-3xl font-bold tracking-tight">Knowledge indexing</h1>
      <p className="mt-1 text-sm text-slate-600">Turn extracted text into searchable vectors for each AI agent.</p>
    </header>
    {agents.length===0?<section className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
      <p className="font-bold">Create an AI agent first</p>
      <Link href="/agents" className={btn+" mt-4"}>Go to AI agents</Link>
    </section>:<>
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <label htmlFor="index-agent" className="mb-2 block text-sm font-semibold">AI agent</label>
        <select id="index-agent" className={input+" max-w-lg"} value={agentId} disabled={busy!==null} onChange={(e)=>{setAgentId(e.target.value);setMatches(null);setPreview(null);setNotice(null);setQuery("");}}>
          {agents.map((agent)=><option key={agent.id} value={agent.id}>{agent.name}</option>)}
        </select>
      </section>
      <div className="grid gap-3 sm:grid-cols-3">
        {[["Uploaded documents",scoped.length],["Indexed documents",indexed.length],["Vector chunks",chunkCount]].map(([label,count])=><div key={label} className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-600">{label}</p><p className="mt-2 text-3xl font-bold">{count}</p>
        </div>)}
      </div>
      {notice&&<div role={notice.error?"alert":"status"} className={"rounded-lg border p-4 text-sm "+(notice.error?"border-red-200 bg-red-50 text-red-800":"border-emerald-200 bg-emerald-50 text-emerald-800")}>
        {notice.text}
      </div>}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="p-5">
          <h2 className="font-bold">Documents to index</h2>
          <p className="mt-2 text-xs leading-5 text-slate-600">Generate searchable document embeddings locally using Ollama. No external embedding API key is required.</p>
        </div>
        {scoped.length===0?<div className="border-t border-slate-100 p-8 text-center">
          <p className="text-sm text-slate-600">No documents available for this agent.</p>
          <Link href="/knowledge-base" className={btn+" mt-4"}>Upload a document</Link>
        </div>:<ul className="divide-y divide-slate-100 border-t border-slate-100">
          {scoped.map((doc)=><li key={doc.id} className="flex flex-wrap items-center gap-4 p-5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#f0edff] text-[#6750e8]"><FileText size={22} aria-hidden="true"/></div>
            <div className="min-w-0 flex-1 basis-40">
              <p className="break-all text-sm font-semibold">{doc.file_name}</p>
              <p className="mt-1 text-xs text-slate-600">{doc.char_count} characters · {doc.chunk_count} chunks</p>
            </div>
            <span className={"rounded-full px-3 py-1 text-xs font-medium "+(doc.chunk_count>0?"bg-emerald-50 text-emerald-800":"bg-slate-100 text-slate-600")}>
              {doc.chunk_count>0?"Indexed":"Not indexed"}
            </span>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={secondary} disabled={busy!==null} onClick={()=>inspect(doc)}>{busy?.id===doc.id&&busy.action==="preview"?"Loading…":"Preview chunks"}</button>
              <button type="button" className={btn} disabled={busy!==null} onClick={()=>index(doc)}>
                <Database size={16} aria-hidden="true"/>{busy?.id===doc.id&&busy.action==="index"?"Indexing…":doc.chunk_count>0?"Re-index":"Index document"}
              </button>
            </div>
          </li>)}
        </ul>}
      </section>
      {preview&&<section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0"><h2 className="font-bold">Chunk preview</h2><p className="break-all text-xs text-slate-600">{preview.name} · Showing up to 3 of {preview.count} chunks</p></div>
          <button className={secondary} onClick={()=>setPreview(null)} aria-label="Close preview"><X size={16} aria-hidden="true"/></button>
        </div>
        <div className="mt-4 space-y-3">{preview.chunks.map((chunk,i)=><div key={i} className="rounded-lg bg-slate-50 p-4">
          <p className="mb-2 text-xs font-semibold text-slate-600">Chunk {i+1}</p>
          <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-800">{chunk}</p>
        </div>)}</div>
      </section>}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="flex items-center gap-2 font-bold"><Search size={19} className="text-[#6750e8]" aria-hidden="true"/> Test semantic search</h2>
        <p className="mt-2 text-sm text-slate-600">Retrieve relevant document excerpts for a question. This tests retrieval only; generated AI answers come next.</p>
        <form className="mt-4 flex flex-wrap items-end gap-3" onSubmit={search}>
          <div className="min-w-0 flex-1 basis-64">
            <label htmlFor="question" className="mb-2 block text-sm font-semibold">Question</label>
            <input id="question" className={input} value={query} onChange={(event)=>setQuery(event.target.value)} required maxLength={MAX_QUERY_CHARS} placeholder="What are the clinic's opening hours?" disabled={busy!==null}/>
          </div>
          <button type="submit" className={btn} disabled={busy!==null||!indexed.length||!query.trim()}>{busy?.action==="search"?"Searching…":"Search knowledge"}</button>
        </form>
        {!indexed.length&&<p className="mt-2 text-xs text-slate-600">Index at least one document before testing search.</p>}
        {matches!==null&&<div className="mt-5 space-y-3">
          {matches.length===0?<p role="status" className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">No relevant document excerpts found.</p>:matches.map((match)=><article key={match.document_id+":"+match.chunk_index} className="rounded-lg border border-slate-200 p-4">
            <div className="flex flex-wrap items-center gap-2"><CheckCircle2 size={16} className="text-emerald-700" aria-hidden="true"/><p className="min-w-0 flex-1 break-all text-sm font-semibold">{match.file_name} · Chunk {match.chunk_index+1}</p><span className="text-xs text-slate-600">Cosine similarity {Number(match.similarity).toFixed(2)}</span></div>
            <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{match.content}</p>
          </article>)}
        </div>}
      </section>
    </>}
  </div>;
}
