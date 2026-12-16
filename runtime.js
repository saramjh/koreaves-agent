// KoreAves Agent Network browser runtime — deterministic default, no LLM key required.
// Parses + validates the published manifest/network (MVP Profile 0.3 data model) before answering.
const DATA={regions:{Seoul:327,Incheon:421,Jeju:375},species:{"Black-faced Spoonbill":{regions:10,of:17},"Crested Shelduck":{regions:1,of:17,note:"GBIF record from 1916; a record is not a living bird."}}};
const LIMIT="Evidence limit: KoreAves lists only species with GBIF/EcoBank records. Missing records do not prove absence, and record counts do not prove abundance.";
function validate(manifest,network){
  const errs=[];const net=(manifest.networks||[])[0];
  if(!net)errs.push("manifest has no networks");
  if(net&&!net.front_man)errs.push("network missing front_man");
  if(net&&!net.hocon)errs.push("network missing hocon definition location");
  const agents=network.tools||[];const names=agents.map(a=>a.name);
  if(new Set(names).size!==names.length)errs.push("duplicate agent names");
  if(net&&!names.includes(net.front_man))errs.push("front_man not in network tools");
  for(const a of agents){if(!a.function||!a.function.description)errs.push(a.name+": missing function.description");
    for(const t of a.tools||[])if(typeof t==="string"&&!names.includes(t)&&!t.startsWith("http"))errs.push(a.name+": unknown tool "+t);}
  return errs;}
async function loadNetwork(base=""){const m=await(await fetch(base+"agent-manifest.json")).json();
  const n=await(await fetch(base+m.networks[0].hocon)).json();
  const errs=validate(m,n);if(errs.length)throw new Error("Invalid agent network: "+errs.join("; "));
  return{manifest:m,network:n};}
function route(q){q=q.toLowerCase();
  if(/absence|prove|limit|abundan/.test(q))return"EvidenceAgent";
  if(Object.keys(DATA.species).some(s=>q.includes(s.toLowerCase().split(" ").pop())))return"SpeciesAgent";
  return"RegionAgent";}
async function runAgent(question){const agent=route(question);let answer;
  if(agent==="EvidenceAgent")answer="Records reflect observation and reporting effort as well as birds. Treat counts as evidence about records, not as range maps or population estimates.";
  else if(agent==="SpeciesAgent"){const s=Object.keys(DATA.species).find(s=>question.toLowerCase().includes(s.toLowerCase().split(" ").pop()));const d=DATA.species[s];
    answer=`${s}: qualifying records in ${d.regions} of ${d.of} administrative regions.${d.note?" "+d.note:""}`;}
  else{const r=Object.keys(DATA.regions).find(r=>question.toLowerCase().includes(r.toLowerCase()));
    answer=r?`${r}: ${DATA.regions[r]} species have qualifying GBIF/EcoBank records in KoreAves. Full list at koreaves.com.`
            :"Ask about Seoul, Incheon or Jeju here, or see all 17 regions at koreaves.com.";}
  return{agent,answer:answer+" "+LIMIT};}
if(typeof window!=="undefined")window.KoreAvesAgentNetwork={loadNetwork,runAgent,validate,DATA};
if(typeof module!=="undefined")module.exports={loadNetwork,runAgent,validate,DATA};
