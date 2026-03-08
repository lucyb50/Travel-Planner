import { useState, useRef } from "react";

const API  = "https://corsproxy.io/?https://api.anthropic.com/v1/messages";
const API_KEY = "YOUR_API_KEY_HERE"; // ← paste your sk-ant-... key here
const FONT = "'Inter', system-ui, sans-serif";

const C = {
  bg:"#F8FAFC", white:"#ffffff", border:"#dde3ec",
  ink:"#1a1e26", inkMid:"#4a5568", inkLight:"#8896a9",
  blue:"#2563EB", blueBg:"#EFF6FF", blueBorder:"#BFDBFE",
  teal:"#0EA5A4", tealBg:"#E6F7F7", tealBorder:"#7DD8D7",
  coral:"#ff6b6b", coralBg:"#fff0f0", coralBorder:"#ffc5c5",
  orange:"#e67e22", orangeBg:"#fef5ec",
  gold:"#92700a", goldBg:"#fffbec", goldBorder:"#f5d87a",
  red:"#c0392b", shadow:"0 2px 12px rgba(0,0,0,.07),0 1px 3px rgba(0,0,0,.04)",
};

const DAY_COLORS = [
  {bar:"#2563EB",bg:"#EFF6FF",border:"#BFDBFE"},
  {bar:"#0EA5A4",bg:"#E6F7F7",border:"#7DD8D7"},
  {bar:"#ff6b6b",bg:"#fff0f0",border:"#ffc5c5"},
  {bar:"#f39c12",bg:"#fef9e7",border:"#f8d898"},
  {bar:"#8e44ad",bg:"#f5eef8",border:"#d2b4de"},
  {bar:"#e67e22",bg:"#fdf2e9",border:"#f5cba7"},
];

const TYPE_META = {
  breakfast:{label:"Breakfast",icon:"☕",color:"#c0622a",bg:"#fef5ec"},
  lunch:    {label:"Lunch",    icon:"🍽",color:"#2e7d52",bg:"#e8f5ee"},
  dinner:   {label:"Dinner",  icon:"🍷",color:"#7c3aed",bg:"#f0ebff"},
  activity: {label:"Activity",icon:"🗺",color:"#2563EB",bg:"#EFF6FF"},
  evening:  {label:"Evening", icon:"🌙",color:"#4a5568",bg:"#f0f2f5"},
};

const FALLBACK = [
  {name:"City Museum",       emoji:"🏛",description:"History, art and cultural exhibits."},
  {name:"Old Town",          emoji:"🏘",description:"Historic streets, cafés and architecture."},
  {name:"Central Park",      emoji:"🌿",description:"Popular green space loved by locals."},
  {name:"Art Gallery",       emoji:"🎨",description:"Rotating local and international exhibitions."},
  {name:"Central Market",    emoji:"🛒",description:"Fresh produce, street food and local crafts."},
  {name:"Scenic Viewpoint",  emoji:"⛰",description:"Panoramic views across the city."},
  {name:"Botanical Gardens", emoji:"🌺",description:"Beautifully landscaped gardens."},
  {name:"Waterfront",        emoji:"🌊",description:"Scenic waterfront promenade and eateries."},
];

async function callClaude(messages, system, max_tokens) {
  const res = await fetch(API, {
    method:"POST",
    headers:{
      "Content-Type":"application/json",
      "x-api-key": API_KEY,
      "anthropic-version":"2023-06-01",
      "anthropic-dangerous-direct-browser-access":"true",
    },
    body:JSON.stringify({model:"claude-sonnet-4-20250514", max_tokens:max_tokens||1000, system, messages}),
  });
  const data = await res.json();
  if (data.error) throw new Error(data.error.message);
  return (data.content||[]).map(b=>b.text||"").join("");
}

function parseJSON(text) {
  if (!text) return null;
  const t = text.replace(/```json\s*/g,"").replace(/```\s*/g,"").trim();
  try { return JSON.parse(t); } catch {}
  const a1=t.indexOf("["), a2=t.lastIndexOf("]");
  if (a1!==-1&&a2>a1) { try { return JSON.parse(t.slice(a1,a2+1)); } catch {} }
  const o1=t.indexOf("{"), o2=t.lastIndexOf("}");
  if (o1!==-1&&o2>o1) { try { return JSON.parse(t.slice(o1,o2+1)); } catch {} }
  return null;
}

function daysBetween(s,e) {
  const out=[];
  for (let d=new Date(s+"T12:00:00"); d<=new Date(e+"T12:00:00"); d.setDate(d.getDate()+1))
    out.push(new Date(d).toISOString().slice(0,10));
  return out;
}

function fmtDate(ds, opts) {
  return new Date(ds+"T12:00:00").toLocaleDateString("en-US", opts||{weekday:"long",month:"long",day:"numeric"});
}

function Label({children}) {
  return <div style={{fontSize:12,fontWeight:600,color:C.inkMid,marginBottom:6,fontFamily:FONT}}>{children}</div>;
}
function Inp({style,...p}) {
  return <input {...p} style={{width:"100%",padding:"11px 14px",borderRadius:8,border:"1.5px solid "+C.border,fontSize:14,fontFamily:FONT,background:C.white,color:C.ink,boxSizing:"border-box",...style}} />;
}
function Txa({style,...p}) {
  return <textarea {...p} style={{width:"100%",padding:"10px 13px",borderRadius:8,border:"1.5px solid "+C.border,fontSize:13,fontFamily:FONT,color:C.ink,background:C.white,boxSizing:"border-box",resize:"vertical",lineHeight:1.6,...style}} />;
}
function Sel({style,children,...p}) {
  return <select {...p} style={{width:"100%",padding:"11px 14px",borderRadius:8,border:"1.5px solid "+C.border,fontSize:14,fontFamily:FONT,background:C.white,color:C.ink,boxSizing:"border-box",cursor:"pointer",...style}}>{children}</select>;
}
function Btn({variant,style,children,...p}) {
  const v=variant||"primary";
  const base={fontFamily:FONT,border:"none",cursor:"pointer",display:"inline-flex",alignItems:"center",justifyContent:"center",lineHeight:1,transition:"opacity .15s"};
  const vars={
    primary:{...base,background:C.blue,color:"#fff",padding:"12px 20px",borderRadius:8,fontWeight:600,fontSize:14},
    block:  {...base,background:C.blue,color:"#fff",padding:"14px 20px",borderRadius:12,fontWeight:600,fontSize:15,width:"100%"},
    ghost:  {...base,background:"transparent",color:C.blue,border:"1.5px solid "+C.border,padding:"9px 16px",borderRadius:8,fontWeight:600,fontSize:13},
    danger: {...base,background:"transparent",color:C.red,border:"1.5px solid "+C.border,padding:"6px 12px",borderRadius:8,fontWeight:600,fontSize:12},
  };
  return <button {...p} style={{...vars[v],...style}}>{children}</button>;
}
function Badge({color,bg,border,children}) {
  return <span style={{display:"inline-flex",alignItems:"center",gap:4,padding:"3px 9px",borderRadius:20,fontSize:11,fontWeight:600,fontFamily:FONT,color:color||C.inkMid,background:bg||C.bg,border:border?"1px solid "+border:"none"}}>{children}</span>;
}
function Card({style,children}) {
  return <div style={{background:C.white,borderRadius:14,border:"1px solid "+C.border,boxShadow:C.shadow,...style}}>{children}</div>;
}

function Steps({current}) {
  const list=[{k:"setup",l:"Your stay"},{k:"highlights",l:"Highlights"},{k:"itinerary",l:"Itinerary"}];
  const idx=list.findIndex(s=>s.k===current);
  return (
    <div style={{display:"flex",alignItems:"center"}}>
      {list.map((s,i)=>(
        <div key={s.k} style={{display:"flex",alignItems:"center"}}>
          <div style={{display:"flex",alignItems:"center",gap:7}}>
            <div style={{width:24,height:24,borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:700,fontFamily:FONT,background:idx>=i?"#fff":"transparent",border:"2px solid "+(idx>=i?"#fff":"rgba(255,255,255,.4)"),color:idx>=i?"#2563EB":"rgba(255,255,255,.5)"}}>
              {idx>i?"✓":i+1}
            </div>
            <span style={{fontSize:12,fontWeight:idx===i?600:400,color:idx===i?"#fff":"rgba(255,255,255,.55)",fontFamily:FONT}}>{s.l}</span>
          </div>
          {i<2&&<div style={{width:28,height:2,margin:"0 6px",borderRadius:1,background:idx>i?"#fff":"rgba(255,255,255,.3)"}} />}
        </div>
      ))}
    </div>
  );
}

function AttrCard({a,selected,onToggle}) {
  const sel=selected.includes(a.name);
  return (
    <div onClick={onToggle} style={{padding:"12px 13px",borderRadius:10,cursor:"pointer",userSelect:"none",border:"1.5px solid "+(sel?C.blue:C.border),background:sel?C.blueBg:C.white,transition:"all .15s",display:"flex",gap:10,alignItems:"flex-start"}}>
      <span style={{fontSize:20,lineHeight:1,marginTop:1,flexShrink:0}}>{a.emoji||"📍"}</span>
      <div style={{flex:1,minWidth:0}}>
        <div style={{fontSize:13,fontWeight:600,color:sel?C.blue:C.ink,marginBottom:2}}>{a.name}</div>
        <div style={{fontSize:11,color:C.inkLight,lineHeight:1.5}}>{a.description}</div>
      </div>
      <div style={{width:18,height:18,borderRadius:"50%",flexShrink:0,marginTop:2,border:"2px solid "+(sel?C.blue:C.border),background:sel?C.blue:"transparent",display:"flex",alignItems:"center",justifyContent:"center"}}>
        {sel&&<span style={{color:"#fff",fontSize:10,fontWeight:900}}>✓</span>}
      </div>
    </div>
  );
}

function SlotCard({slot,dayIdx,feedback,setFeedback,regen,onSwap}) {
  const key=dayIdx+"-"+slot.id;
  const fb=feedback[key]||{};
  const busy=!!regen[key];
  const meta=TYPE_META[slot.type]||TYPE_META.activity;
  const special=slot.isPriority||slot.isReservation;
  return (
    <div style={{display:"flex",opacity:busy?0.5:1}}>
      <div style={{width:76,flexShrink:0,paddingTop:17,textAlign:"right",position:"relative"}}>
        <span style={{fontSize:11,fontWeight:700,color:special?meta.color:C.inkMid,fontFamily:FONT,whiteSpace:"nowrap"}}>{slot.time}</span>
        <div style={{position:"absolute",right:0,top:0,bottom:0,width:1,background:C.border}} />
      </div>
      <div style={{width:24,flexShrink:0,paddingTop:18,display:"flex",justifyContent:"center"}}>
        <div style={{width:10,height:10,borderRadius:"50%",background:special?meta.color:"#d0d8e4",border:"2px solid "+(special?meta.color:"#b0bac8"),position:"relative",zIndex:1}} />
      </div>
      <div style={{flex:1,paddingLeft:14,paddingBottom:18,paddingTop:10}}>
        <div style={{borderRadius:12,overflow:"hidden",border:"1px solid "+(special?meta.color+"33":C.border),borderLeft:"2px solid "+(special?meta.color:C.border),background:C.white,boxShadow:C.shadow}}>
          <div style={{padding:"13px 16px 10px",display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:8,borderBottom:"1px solid "+C.border}}>
            <div style={{flex:1,minWidth:0}}>
              <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:6,flexWrap:"wrap"}}>
                <Badge color={meta.color} bg={meta.bg}>{meta.icon} {meta.label}</Badge>
                {slot.isPriority&&<Badge color={C.blue} bg={C.blueBg} border={C.blueBorder}>★ Highlight</Badge>}
                {slot.isReservation&&<Badge color={C.orange} bg={C.orangeBg}>📅 Reserved</Badge>}
              </div>
              <div style={{fontSize:16,fontWeight:700,color:C.ink,lineHeight:1.3}}>{slot.title}</div>
            </div>
            {!special&&(
              <div style={{display:"flex",gap:5,flexShrink:0,marginTop:2}}>
                <button onClick={()=>setFeedback(f=>({...f,[key]:{...fb,liked:!fb.liked,disliked:false,showInput:false}}))} style={{border:"1.5px solid "+(fb.liked?C.blue:C.border),borderRadius:7,padding:"5px 9px",cursor:"pointer",fontSize:13,background:fb.liked?C.blueBg:C.white,color:fb.liked?C.blue:C.inkLight,fontFamily:FONT}}>👍</button>
                <button onClick={()=>setFeedback(f=>({...f,[key]:{...fb,disliked:!fb.disliked,liked:false,showInput:!fb.disliked}}))} style={{border:"1.5px solid "+(fb.disliked?C.coral+"88":C.border),borderRadius:7,padding:"5px 9px",cursor:"pointer",fontSize:13,background:fb.disliked?C.coralBg:C.white,color:fb.disliked?C.coral:C.inkLight,fontFamily:FONT}}>👎</button>
              </div>
            )}
          </div>
          <div style={{padding:"11px 16px",fontSize:13,color:C.inkMid,lineHeight:1.7}}>{slot.description}</div>
          {slot.transport&&slot.transport.mode&&(
            <div style={{padding:"10px 16px",borderTop:"1px solid "+C.border,background:"#f8fafc",display:"flex",flexWrap:"wrap",gap:8,alignItems:"center"}}>
              <span style={{fontSize:13,fontWeight:600,color:C.ink}}>
                {slot.transport.mode}
                {slot.transport.from&&slot.transport.to&&<span style={{fontWeight:400,color:C.inkMid}}> from <b style={{color:C.ink}}>{slot.transport.from}</b> to <b style={{color:C.ink}}>{slot.transport.to}</b></span>}
              </span>
              {slot.transport.duration&&<Badge>⏱ {slot.transport.duration}</Badge>}
              {slot.transport.distance&&<Badge>↔ {slot.transport.distance}</Badge>}
              {slot.transport.tip&&<span style={{fontSize:11,color:C.inkLight,fontStyle:"italic"}}>{slot.transport.tip}</span>}
            </div>
          )}
          {fb.showInput&&!special&&(
            <div style={{padding:"14px 16px",borderTop:"1px solid "+C.border,background:"#f8fafc"}}>
              <div style={{fontSize:13,fontWeight:600,color:C.inkMid,marginBottom:4}}>{fb.swapped?"Keep refining:":"What would you prefer?"}</div>
              <div style={{fontSize:11,color:C.inkLight,marginBottom:8}}>We'll rebuild the full day around this.</div>
              <Inp style={{marginBottom:10,fontSize:13}} placeholder="e.g. more outdoors, Italian food, later dinner…" value={fb.reason||""} onChange={e=>setFeedback(f=>({...f,[key]:{...fb,reason:e.target.value}}))} />
              <Btn variant="ghost" disabled={busy} onClick={()=>onSwap(slot.id,fb.reason||"Find a better alternative")} style={{fontSize:13}}>
                {busy?"Rebuilding…":fb.swapped?"Update again":"Rebuild schedule"}
              </Btn>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function DayFeedback({dayIdx,day,address,priorities,reservations,regen,setRegen,setItinerary,apiKey}) {
  const [open,setOpen]=useState(false);
  const [note,setNote]=useState("");
  const busy=!!regen["dayfb-"+dayIdx];
  async function submit() {
    if (!note.trim()) return;
    setRegen(r=>({...r,["dayfb-"+dayIdx]:true}));
    const picks=priorities[day.date]||[];
    const dayRes=reservations.filter(r=>r.date===day.date);
    try {
      const raw=await callClaude(
        [{role:"user",content:
          "Revise this day's itinerary.\nHotel: \""+address+"\". "+day.dayLabel+".\n"+
          "Current slots: "+(day.slots||[]).map(s=>'"'+s.title+'" at '+s.time).join("; ")+".\n"+
          "FEEDBACK: \""+note+"\"\n"+
          (picks.length?"Keep highlights: "+picks.join(", ")+"\n":"")+
          (dayRes.length?"Fixed reservations: "+dayRes.map(r=>'"'+r.name+'" at '+r.time).join("; ")+"\n":"")+
          'Return ONLY JSON: {"date":"'+day.date+'","dayLabel":"'+day.dayLabel+'","priorityAttraction":"'+(day.priorityAttraction||"")+'","slots":[{"id":"s1","time":"9:00 AM","title":"Place","description":"Sentence.","type":"breakfast","isPriority":false,"isReservation":false,"transport":{"mode":"Walking","from":"Hotel","to":"Place","duration":"8 min","distance":"600 m","tip":""}}]}'
        }],
        "Output ONLY raw JSON. No markdown.",2500,apiKey
      );
      const p=parseJSON(raw);
      if (p&&p.slots&&p.slots.length) { setItinerary(prev=>prev.map((d,i)=>i===dayIdx?p:d)); setNote(""); setOpen(false); }
    } catch {}
    setRegen(r=>{const x={...r};delete x["dayfb-"+dayIdx];return x;});
  }
  return (
    <div style={{margin:"4px 16px 12px",padding:"10px 14px",background:"#f8fafc",borderRadius:10,border:"1px solid "+C.border}}>
      {!open
        ? <button onClick={()=>setOpen(true)} style={{background:"none",border:"none",color:C.blue,fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:FONT,padding:0}}>✏️ Request Changes for this day</button>
        : <div>
            <div style={{fontSize:12,fontWeight:600,color:C.inkMid,marginBottom:6}}>What would you like to change?</div>
            <Txa autoFocus placeholder="e.g. dinner too early, more outdoors…" value={note} onChange={e=>setNote(e.target.value)} style={{minHeight:56,marginBottom:8}} />
            <div style={{display:"flex",gap:8}}>
              <Btn variant="primary" style={{padding:"8px 16px",fontSize:12}} disabled={!note.trim()||busy} onClick={submit}>{busy?"Rebuilding…":"Update this day"}</Btn>
              <Btn variant="ghost"   style={{padding:"8px 14px",fontSize:12}} onClick={()=>{setOpen(false);setNote("");}}>Cancel</Btn>
            </div>
          </div>
      }
    </div>
  );
}

export default function App() {
  const [step,        setStep]        = useState("setup");
  const [address,     setAddress]     = useState("");
  const [startDate,   setStartDate]   = useState("");
  const [endDate,     setEndDate]     = useState("");
  const [arrivalTime, setArrivalTime] = useState("");
  const [departTime,  setDepartTime]  = useState("");
  const [days,        setDays]        = useState([]);
  const [attractions, setAttractions] = useState([]);
  const [loadingAttr, setLoadingAttr] = useState(false);
  const [priorities,  setPriorities]  = useState({});
  const [dayNotes,    setDayNotes]    = useState({});
  const [reservations,setReservations]= useState([]);
  const [newRes,      setNewRes]      = useState({date:"",time:"",name:"",notes:""});
  const [itinerary,   setItinerary]   = useState([]);
  const [loadingItin, setLoadingItin] = useState(false);
  const [feedback,    setFeedback]    = useState({});
  const [regen,       setRegen]       = useState({});
  const [expanded,    setExpanded]    = useState(null);
  const [destName,    setDestName]    = useState("");
  const dayRefs = useRef({});

  function togglePick(day,name) {
    setPriorities(p=>{
      const cur=p[day]||[];
      return {...p,[day]:cur.includes(name)?cur.filter(n=>n!==name):[...cur,name]};
    });
  }

  async function submitSetup() {
    if (!address||!startDate||!endDate) return;
    const dl=daysBetween(startDate,endDate);
    setDays(dl); setAttractions([]); setPriorities({}); setDayNotes({}); setLoadingAttr(true); setStep("highlights");
    const parts=address.split(",").map(s=>s.trim()).filter(Boolean);
    setDestName(parts.length>=2?parts[parts.length-2]:parts[0]);
    try {
      const raw=await callClaude(
        [{role:"user",content:'List the 8 best tourist attractions near "'+address+'". Return ONLY a JSON array: [{"name":"...","emoji":"...","description":"One sentence."}]'}],
        "Output ONLY a JSON array. No markdown.",700
      ,API_KEY);
      const a=parseJSON(raw);
      setAttractions(Array.isArray(a)&&a.length>0?a:FALLBACK);
    } catch { setAttractions(FALLBACK); }
    setLoadingAttr(false);
  }

  async function generateItinerary() {
    setLoadingItin(true); setItinerary([]); setExpanded(null); setStep("itinerary");
    const dl=daysBetween(startDate,endDate);
    const results=[];
    const usedPlaces=[];

    for (let i=0;i<dl.length;i++) {
      const date=dl[i];
      const picks=priorities[date]||[];
      const dayRes=reservations.filter(r=>r.date===date);
      const note=dayNotes[date]||"";

      const locked=dayRes.map(r=>JSON.stringify({
        id:"res_"+r.id,time:r.time,title:r.name,
        description:"Reservation at "+r.name+(r.notes?" — "+r.notes:"")+". Confirmed.",
        type:"dinner",isPriority:false,isReservation:true,
        transport:{mode:"Walking",from:"Previous stop",to:r.name,duration:"",distance:"",tip:""}
      })).join(",");

      const lines=[
        'Plan Day '+(i+1)+' of '+dl.length+' in '+(destName||address)+'.',
        'Hotel: "'+address+'"',
        'Date: '+fmtDate(date,{weekday:"long",month:"long",day:"numeric"}),
      ];
      if (i===0&&arrivalTime)         lines.push("Arrival: "+arrivalTime+" — nothing before this.");
      if (i===dl.length-1&&departTime) lines.push("Departure: "+departTime+" — end before this.");
      if (picks.length)               lines.push("Must include: "+picks.join(", "));
      if (note)                       lines.push("Preferences: "+note);
      if (dayRes.length)              lines.push("Fixed reservations (keep exact): "+dayRes.map(r=>'"'+r.name+'" at '+r.time).join("; "));
      if (usedPlaces.length)          lines.push("ALREADY USED — do not repeat: "+usedPlaces.slice(-20).join(", "));
      lines.push(
        'Return ONLY valid JSON:',
        '{"date":"'+date+'","dayLabel":"Day '+(i+1)+'","priorityAttraction":"'+(picks[0]||"")+'","slots":['+(locked?locked+',':'')+'{"id":"d'+(i+1)+'s1","time":"9:00 AM","title":"Café","description":"Sentence.","type":"breakfast","isPriority":false,"isReservation":false,"transport":{"mode":"Walking","from":"Hotel","to":"Café","duration":"8 min","distance":"600 m","tip":""}}]}',
        'Rules: 5-7 slots sorted by time. isPriority:true for highlights. isReservation:true ONLY for pre-filled slots. Types: breakfast|lunch|dinner|activity|evening.'
      );

      try {
        const raw=await callClaude([{role:"user",content:lines.join("\n")}],"Output ONLY raw JSON starting { ending }. No markdown.",2000,API_KEY);
        let p=parseJSON(raw);
        if (!p||!p.slots||!p.slots.length) {
          const r2=await callClaude(
            [{role:"user",content:'Day '+(i+1)+' itinerary in '+(destName||address)+'. Date: '+date+'.\n'+(picks.length?'Include: '+picks.join(", ")+'.\n':'')+'JSON: {"date":"'+date+'","dayLabel":"Day '+(i+1)+'","priorityAttraction":"","slots":[{"id":"s1","time":"9:00 AM","title":"Breakfast","description":"Start the day.","type":"breakfast","isPriority":false,"isReservation":false,"transport":{"mode":"Walking","from":"Hotel","to":"Cafe","duration":"5 min","distance":"400 m","tip":""}}]}'}],
            "Output ONLY raw JSON. No markdown.",1500,apiKey
          );
          p=parseJSON(r2);
        }
        if (p&&p.slots&&p.slots.length) {
          p.slots.forEach(s=>{if(s.title)usedPlaces.push(s.title);});
          results.push(p);
        } else {
          results.push({date,dayLabel:"Day "+(i+1),slots:[],error:"Couldn't plan this day — tap Retry"});
        }
      } catch(e) {
        results.push({date,dayLabel:"Day "+(i+1),slots:[],error:e.message});
      }
      setItinerary([...results]);
    }
    setLoadingItin(false); setExpanded(0);
  }

  async function retryDay(di) {
    const day=itinerary[di]; const date=day.date; const picks=priorities[date]||[];
    setRegen(r=>({...r,["day-"+di]:true}));
    try {
      const raw=await callClaude(
        [{role:"user",content:'Day '+(di+1)+' itinerary in '+(destName||address)+'. Hotel: "'+address+'". Date: '+date+'.\n'+(picks.length?'Highlights: '+picks.join(", ")+'.\n':'')+'JSON: {"date":"'+date+'","dayLabel":"Day '+(di+1)+'","priorityAttraction":"'+(picks[0]||"")+'","slots":[{"id":"s1","time":"9:00 AM","title":"...","description":"...","type":"breakfast","isPriority":false,"isReservation":false,"transport":{"mode":"Walking","from":"Hotel","to":"Place","duration":"8 min","distance":"600 m","tip":""}}]}'}],
        "Output ONLY raw JSON. No markdown.",2000,apiKey
      );
      const p=parseJSON(raw);
      if (p&&p.slots&&p.slots.length) setItinerary(prev=>prev.map((d,i)=>i===di?p:d));
    } catch {}
    setRegen(r=>{const x={...r};delete x["day-"+di];return x;});
  }

  async function swapSlot(dayIdx,slotId,reason) {
    const key=dayIdx+"-"+slotId;
    const day=itinerary[dayIdx]; const slot=day.slots.find(s=>s.id===slotId); const others=day.slots.filter(s=>s.id!==slotId);
    setRegen(r=>({...r,[key]:true}));
    try {
      const raw=await callClaude(
        [{role:"user",content:
          "Revise this day's schedule. Hotel: \""+address+"\". "+day.dayLabel+".\n"+
          "Other slots: "+others.map(s=>'"'+s.title+'" at '+s.time).join("; ")+".\n"+
          "Replace \""+slot.title+"\" at "+slot.time+". Reason: \""+reason+"\".\n"+
          'Return ONLY JSON: {"date":"'+day.date+'","dayLabel":"'+day.dayLabel+'","priorityAttraction":"'+(day.priorityAttraction||"")+'","slots":[{id,time,title,description,type,isPriority,isReservation,transport:{mode,from,to,duration,distance,tip}}]}\nSort by time.'
        }],
        "Output ONLY raw JSON. No markdown.",2200,apiKey
      );
      const updated=parseJSON(raw);
      if (updated&&updated.slots&&updated.slots.length) {
        setItinerary(prev=>prev.map((d,i)=>i!==dayIdx?d:updated));
        setFeedback(f=>({...f,[key]:{...f[key],reason:"",disliked:true,showInput:true,swapped:true}}));
      }
    } catch {}
    setRegen(r=>{const x={...r};delete x[key];return x;});
  }

  return (
    <div style={{minHeight:"100vh",background:C.bg,fontFamily:FONT,color:C.ink}}>
      <style>{
        "@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');"+
        "@keyframes fadeUp{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}"+
        "@keyframes spin{to{transform:rotate(360deg)}}"+
        "*{box-sizing:border-box;margin:0;padding:0;}"+
        "input,textarea,select{outline:none;}"+
        "input:focus,textarea:focus,select:focus{border-color:"+C.blue+"!important;box-shadow:0 0 0 3px rgba(37,99,235,.12)!important;}"+
        "button:disabled{opacity:.4!important;cursor:not-allowed;}"+
        "button:not(:disabled):hover{opacity:.85;}"+
        "button:not(:disabled):active{transform:scale(.98);}"
      }</style>

      <header style={{background:"#2563EB",padding:"0 24px",position:"sticky",top:0,zIndex:100,boxShadow:"0 2px 8px rgba(37,99,235,.3)"}}>
        <div style={{maxWidth:860,margin:"0 auto",height:56,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <span style={{fontSize:20}}>🗺️</span>
            <span style={{fontSize:17,fontWeight:700,color:"#fff"}}>Trip Planner</span>
            {destName&&<span style={{fontSize:13,color:"rgba(255,255,255,.7)"}}>· {destName}</span>}
          </div>
          <Steps current={step} />
        </div>
      </header>

      <div style={{maxWidth:700,margin:"0 auto",padding:"32px 20px 80px"}}>

        {step==="setup"&&(
          <div style={{animation:"fadeUp .4s ease"}}>
            <div style={{marginBottom:28}}>
              <h1 style={{fontSize:28,fontWeight:700,color:C.ink,marginBottom:6}}>Plan your trip</h1>
              <p style={{fontSize:15,color:C.inkMid}}>Enter your hotel and dates — we'll build a personalised itinerary.</p>
            </div>
            <Card style={{padding:28}}>
              <div style={{marginBottom:20}}>
                <Label>Hotel or accommodation address</Label>
                <Inp placeholder="e.g. 123 Rue de Rivoli, Paris, France" value={address} onChange={e=>setAddress(e.target.value)} />
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:20}}>
                <div>
                  <Label>Check-in date</Label>
                  <Inp type="date" value={startDate} onChange={e=>{setStartDate(e.target.value);if(endDate&&e.target.value>endDate)setEndDate("");}} />
                </div>
                <div>
                  <Label>Check-out date</Label>
                  <Inp type="date" value={endDate} min={startDate||undefined} disabled={!startDate} style={{opacity:startDate?1:0.5}} onChange={e=>setEndDate(e.target.value)} />
                </div>
              </div>
              {startDate&&endDate&&(
                <div style={{padding:"16px 18px",borderRadius:10,border:"1px solid "+C.blueBorder,background:C.blueBg,marginBottom:20}}>
                  <div style={{fontSize:12,fontWeight:600,color:C.blue,marginBottom:12}}>🕐 Arrival &amp; departure times <span style={{fontWeight:400,color:C.inkMid}}>(optional)</span></div>
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
                    <div>
                      <Label>Arrival · {fmtDate(startDate,{month:"short",day:"numeric"})}</Label>
                      <Inp placeholder="e.g. 2:30 PM" value={arrivalTime} onChange={e=>setArrivalTime(e.target.value)} />
                    </div>
                    <div>
                      <Label>Departure · {fmtDate(endDate,{month:"short",day:"numeric"})}</Label>
                      <Inp placeholder="e.g. 11:00 AM" value={departTime} onChange={e=>setDepartTime(e.target.value)} />
                    </div>
                  </div>
                </div>
              )}
              <Btn variant="block" disabled={!address||!startDate||!endDate} onClick={submitSetup}>Continue to highlights →</Btn>
            </Card>
          </div>
        )}

        {step==="highlights"&&(
          <div style={{animation:"fadeUp .4s ease"}}>
            <button onClick={()=>setStep("setup")} style={{background:"none",border:"none",color:C.blue,fontSize:13,cursor:"pointer",fontFamily:FONT,fontWeight:600,marginBottom:24,padding:0}}>← Back</button>
            <div style={{marginBottom:24}}>
              <h2 style={{fontSize:24,fontWeight:700,color:C.ink,marginBottom:4}}>Choose your highlights</h2>
              <p style={{fontSize:14,color:C.inkMid}}>Select attractions for each day — pick as many as you like.</p>
            </div>

            {days.map((day,i)=>{
              const dc=DAY_COLORS[i%DAY_COLORS.length];
              return (
                <Card key={day} style={{padding:22,marginBottom:16,borderLeft:"4px solid "+dc.bar}}>
                  <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:16,flexWrap:"wrap"}}>
                    <div style={{background:dc.bar,color:"#fff",borderRadius:8,padding:"4px 10px",fontSize:12,fontWeight:700}}>Day {i+1}</div>
                    <div style={{fontSize:15,fontWeight:600,color:C.ink}}>{fmtDate(day)}</div>
                    {i===0&&arrivalTime&&<Badge color={C.blue} bg={C.blueBg} border={C.blueBorder}>🕐 Arrives {arrivalTime}</Badge>}
                    {i===days.length-1&&departTime&&<Badge color={C.orange} bg={C.orangeBg}>🕐 Departs {departTime}</Badge>}
                  </div>
                  {loadingAttr&&attractions.length===0
                    ? <div style={{fontSize:13,color:C.inkLight,padding:"16px 0",textAlign:"center"}}>
                        <span style={{display:"inline-block",width:14,height:14,borderRadius:"50%",border:"2px solid "+C.blue,borderTopColor:"transparent",animation:"spin 1s linear infinite",verticalAlign:"middle",marginRight:8}} />
                        Loading attractions…
                      </div>
                    : <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))",gap:8}}>
                        {attractions.map(a=><AttrCard key={a.name} a={a} selected={priorities[day]||[]} onToggle={()=>togglePick(day,a.name)} />)}
                      </div>
                  }
                  {(priorities[day]||[]).length>0&&(
                    <div style={{marginTop:12,padding:"8px 12px",background:dc.bg,borderRadius:8,border:"1px solid "+dc.border,display:"flex",flexWrap:"wrap",gap:6}}>
                      {(priorities[day]||[]).map(n=><span key={n} style={{fontSize:11,fontWeight:600,color:dc.bar}}>★ {n}</span>)}
                    </div>
                  )}
                  <div style={{marginTop:14}}>
                    <Label>Notes for this day <span style={{fontWeight:400,color:C.inkLight}}>(optional)</span></Label>
                    <Txa placeholder="e.g. relaxed pace, end early, avoid tourist traps…" value={dayNotes[day]||""} onChange={e=>setDayNotes(n=>({...n,[day]:e.target.value}))} style={{minHeight:56}} />
                  </div>
                </Card>
              );
            })}

            <Card style={{padding:22,marginBottom:20}}>
              <div style={{fontSize:15,fontWeight:700,color:C.ink,marginBottom:4}}>🍽 Restaurant reservations</div>
              <div style={{fontSize:13,color:C.inkMid,marginBottom:10}}>Add existing bookings and we'll lock them in.</div>
              <div style={{padding:"9px 12px",background:C.coralBg,borderRadius:8,border:"1px solid "+C.coralBorder,fontSize:12,color:C.coral,display:"flex",gap:7,marginBottom:16}}>
                <span>⚠️</span><span>We can't verify restaurant hours. Always confirm your reservation directly.</span>
              </div>
              {reservations.length>0&&(
                <div style={{display:"flex",flexDirection:"column",gap:8,marginBottom:16}}>
                  {reservations.map(r=>(
                    <div key={r.id} style={{display:"flex",alignItems:"center",gap:12,padding:"11px 14px",background:C.bg,borderRadius:10,border:"1px solid "+C.border}}>
                      <div style={{flex:1}}>
                        <div style={{fontSize:13,fontWeight:600,color:C.ink}}>{r.name}</div>
                        <div style={{fontSize:11,color:C.inkMid,marginTop:2}}>{fmtDate(r.date,{month:"short",day:"numeric"})} · {r.time}{r.notes?" · "+r.notes:""}</div>
                      </div>
                      <Btn variant="danger" onClick={()=>setReservations(rs=>rs.filter(x=>x.id!==r.id))}>Remove</Btn>
                    </div>
                  ))}
                </div>
              )}
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:12}}>
                <div>
                  <Label>Date</Label>
                  <Sel value={newRes.date} onChange={e=>setNewRes(r=>({...r,date:e.target.value}))}>
                    <option value="">Select day</option>
                    {days.map((d,i)=><option key={d} value={d}>Day {i+1} — {fmtDate(d,{month:"short",day:"numeric"})}</option>)}
                  </Sel>
                </div>
                <div>
                  <Label>Time</Label>
                  <Inp placeholder="e.g. 7:30 PM" value={newRes.time} onChange={e=>setNewRes(r=>({...r,time:e.target.value}))} />
                </div>
              </div>
              <div style={{marginBottom:12}}>
                <Label>Restaurant name</Label>
                <Inp placeholder="e.g. Le Jules Verne" value={newRes.name} onChange={e=>setNewRes(r=>({...r,name:e.target.value}))} />
              </div>
              <div style={{marginBottom:16}}>
                <Label>Notes <span style={{fontWeight:400,color:C.inkLight}}>(optional)</span></Label>
                <Inp placeholder="e.g. dress code, 2 people" value={newRes.notes} onChange={e=>setNewRes(r=>({...r,notes:e.target.value}))} />
              </div>
              <Btn variant="ghost" disabled={!newRes.name||!newRes.date||!newRes.time} onClick={()=>{setReservations(rs=>[...rs,{...newRes,id:Date.now()}]);setNewRes({date:newRes.date,time:"",name:"",notes:""});}}>+ Add reservation</Btn>
            </Card>

            <Btn variant="block" onClick={generateItinerary}>Build my itinerary →</Btn>
          </div>
        )}

        {step==="itinerary"&&(
          <div style={{animation:"fadeUp .4s ease"}}>
            <button onClick={()=>setStep("highlights")} style={{background:"none",border:"none",color:C.blue,fontSize:13,cursor:"pointer",fontFamily:FONT,fontWeight:600,marginBottom:24,padding:0}}>← Back</button>
            <div style={{marginBottom:28}}>
              <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:2,color:C.inkLight,marginBottom:8}}>Your itinerary</div>
              <h2 style={{fontSize:28,fontWeight:700,color:C.ink,marginBottom:6}}>{destName||"Your trip"}</h2>
              <div style={{fontSize:14,color:C.inkMid,marginBottom:2}}>{address}</div>
              <div style={{fontSize:13,color:C.inkLight}}>{fmtDate(startDate,{month:"long",day:"numeric"})} – {fmtDate(endDate,{month:"long",day:"numeric",year:"numeric"})}</div>
            </div>

            {(loadingItin?[...itinerary,{_loading:true,_idx:itinerary.length}]:itinerary).map((day,di)=>{
              if (day._loading) return (
                <Card key="loading" style={{padding:"20px 24px",marginBottom:10,display:"flex",alignItems:"center",gap:12}}>
                  <div style={{width:16,height:16,borderRadius:"50%",border:"2.5px solid "+C.blue,borderTopColor:"transparent",animation:"spin 1s linear infinite",flexShrink:0}} />
                  <span style={{fontSize:14,color:C.inkMid}}>Planning day {day._idx+1}…</span>
                </Card>
              );
              const isOpen=expanded===di;
              const dc=DAY_COLORS[di%DAY_COLORS.length];
              return (
                <div key={day.date} ref={el=>{dayRefs.current[di]=el;}} style={{marginBottom:10,borderRadius:14,overflow:"hidden",border:"1.5px solid "+(isOpen?dc.bar:C.border),background:C.white,boxShadow:isOpen?"0 4px 20px "+dc.bar+"22":C.shadow,display:"flex",transition:"border .2s,box-shadow .2s"}}>
                  <div style={{width:5,flexShrink:0,background:dc.bar}} />
                  <div style={{flex:1,minWidth:0}}>
                    <div onClick={()=>{const o=expanded!==di;setExpanded(o?di:null);if(o)setTimeout(()=>dayRefs.current[di]?.scrollIntoView({behavior:"smooth",block:"start"}),60);}} style={{padding:"16px 20px",cursor:"pointer",userSelect:"none",display:"flex",justifyContent:"space-between",alignItems:"center",background:isOpen?dc.bg:"transparent",transition:"background .2s"}}>
                      <div style={{display:"flex",alignItems:"center",gap:12}}>
                        <div style={{width:32,height:32,borderRadius:8,background:dc.bar,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                          <span style={{fontSize:13,fontWeight:800,color:"#fff"}}>{di+1}</span>
                        </div>
                        <div>
                          <div style={{fontSize:11,fontWeight:700,color:isOpen?dc.bar:C.inkLight,textTransform:"uppercase",letterSpacing:1,marginBottom:2}}>{fmtDate(day.date,{weekday:"long"})}</div>
                          <div style={{fontSize:16,fontWeight:700,color:C.ink}}>{fmtDate(day.date,{month:"long",day:"numeric"})}</div>
                          {(priorities[day.date]||[]).length>0&&<div style={{fontSize:11,color:C.inkMid,marginTop:2}}>{(priorities[day.date]||[]).join("  ·  ")}</div>}
                        </div>
                      </div>
                      <div style={{display:"flex",alignItems:"center",gap:8}}>
                        {day.error&&<Btn variant="ghost" style={{fontSize:11,padding:"5px 10px"}} onClick={e=>{e.stopPropagation();retryDay(di);}}>{regen["day-"+di]?"…":"Retry"}</Btn>}
                        <span style={{fontSize:13,color:isOpen?dc.bar:C.inkLight,fontWeight:600}}>{isOpen?"▲":"▼"}</span>
                      </div>
                    </div>
                    {isOpen&&(
                      <div style={{borderTop:"1px solid "+C.border}}>
                        {day.error&&<div style={{padding:"12px 20px",fontSize:13,color:C.red}}>⚠ {day.error}</div>}
                        {(day.slots||[]).map(slot=>(
                          <SlotCard key={slot.id} slot={slot} dayIdx={di} feedback={feedback} setFeedback={setFeedback} regen={regen} onSwap={(id,r)=>swapSlot(di,id,r)} />
                        ))}
                        <DayFeedback dayIdx={di} day={day} address={address} priorities={priorities} reservations={reservations} regen={regen} setRegen={setRegen} setItinerary={setItinerary} apiKey={apiKey} />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
