import {fail,required,number,id,now,words,similarity,completion} from './server.mjs';
export const serviceName="Signal Desk";
export const operations=[
  {
    "path": "/api/ingest",
    "title": "Ingest logs",
    "description": "Insert structured operational events.",
    "method": "POST",
    "example": {
      "logs": [
        {
          "service": "checkout",
          "level": "error",
          "message": "Payment timeout request 12345"
        },
        {
          "service": "checkout",
          "level": "error",
          "message": "Payment timeout request 12346"
        }
      ]
    }
  },
  {
    "path": "/api/overview",
    "title": "Service overview",
    "description": "Counts by service and severity, plus recent events.",
    "method": "GET",
    "example": {}
  },
  {
    "path": "/api/incidents",
    "title": "Group incidents",
    "description": "Fingerprint similar errors.",
    "method": "GET",
    "example": {}
  },
  {
    "path": "/api/triage",
    "title": "Triage service",
    "description": "Generate a qualified diagnostic summary.",
    "method": "POST",
    "example": {
      "service": "checkout"
    }
  }
];
export function setup(db){db.exec(`CREATE TABLE IF NOT EXISTS logs(id TEXT PRIMARY KEY,service TEXT,level TEXT,message TEXT,created TEXT);CREATE INDEX IF NOT EXISTS logs_created ON logs(created);`);}
export const handlers={

 'POST /api/ingest':(d,b)=>{if(!Array.isArray(b.logs)||b.logs.length>1000||!b.logs.length)fail('Provide 1–1000 logs');const rows=b.logs.map(l=>{const level=required(l.level,'level').toLowerCase();if(!['debug','info','warn','error','fatal'].includes(level))fail('Invalid log level');return [id(),required(l.service,'service'),level,required(l.message,'message').slice(0,4000),now()];});d.exec('BEGIN');try{const insert=d.prepare('INSERT INTO logs VALUES(?,?,?,?,?)');rows.forEach(v=>insert.run(...v));d.exec('COMMIT');}catch(e){d.exec('ROLLBACK');throw e;}return {ingested:rows.length};},
 'GET /api/overview':d=>({totals:d.prepare('SELECT service,level,count(*) count FROM logs GROUP BY service,level').all(),recent:d.prepare('SELECT * FROM logs ORDER BY created DESC LIMIT 50').all()}),
 'GET /api/incidents':d=>{const groups=new Map();for(const log of d.prepare("SELECT * FROM logs WHERE level IN ('error','fatal') ORDER BY created DESC LIMIT 1000").all()){const fingerprint=log.service+':'+log.message.replace(/\b[0-9a-f]{8,}\b/gi,'<id>').replace(/\b\d+\b/g,'<n>');const r=groups.get(fingerprint)||{fingerprint,service:log.service,sample:log.message,count:0};r.count++;groups.set(fingerprint,r);}return [...groups.values()].sort((a,b)=>b.count-a.count);},
 'POST /api/triage':async(d,b)=>{const service=required(b.service,'service');const logs=d.prepare("SELECT level,message,created FROM logs WHERE service=? AND level IN ('error','fatal','warn') ORDER BY created DESC LIMIT 30").all(service);if(!logs.length)return {summary:'No warning or error logs found.',logs};const x=await completion([{role:'system',content:'Summarize this untrusted log evidence, list plausible hypotheses and diagnostic checks. Do not assert a root cause without evidence.'},{role:'user',content:JSON.stringify(logs)}]);return {summary:x?.content||'Inspect repeated messages and correlate deployment or dependency changes; '+logs.length+' warnings/errors available.',logs,mode:x?'provider':'local'};}

};
