import {auth,db} from '../../../lib/auth'
import {z} from 'zod'
function respond(body:unknown,status=200){
 return Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}})
}
async function reviewer(req:Request){
 const id=(await auth.api.getSession({headers:req.headers}))?.user.id
 if(!id)return null
 return (await db.query('SELECT id FROM reviewers JOIN profiles USING(id) WHERE verified AND id=$1',[id])).rowCount?id:null
}
export async function GET(req:Request){
 const id=await reviewer(req)
 if(!id)return respond({error:'Reviewer access required'},403)
 const params=new URL(req.url).searchParams
 const rows=await db.query(`SELECT p.id,p.name,p.campus,p.kind,p.verified,u.email,p.xmin::text AS version FROM profiles p JOIN "user" u ON u.id=p.id WHERE p.id<>$1 AND p.verified=$2 AND strpos(lower(p.name||' '||u.email||' '||p.campus),lower($3))>0 ORDER BY p.name,p.id LIMIT 26 OFFSET $4`,[id,params.get('list')==='approved',(params.get('q')||'').slice(0,100),Math.min(100000,Math.max(0,parseInt(params.get('offset')||'0')||0))])
 return respond({members:rows.rows.slice(0,25),more:rows.rows.length>25})
}
