import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {campuses,resources} from './modules/directory/campuses.ts'
const files = new Map([['/',['index.html','text/html']],['/style.css',['style.css','text/css']],['/app.js',['app.js','text/javascript']],['/campus.svg',['campus.svg','image/svg+xml']]])
createServer((req,res)=>{
 const path = req.url?.split('?')[0] || '/'
 res.setHeader('Content-Security-Policy',"default-src 'self'; base-uri 'none'; frame-ancestors 'none'")
 if(path==='/api/campuses'){
   res.writeHead(200,{'Content-Type':'application/json'})
   return res.end(JSON.stringify({campuses,resources}))
 }
 const file=files.get(path)
 if(!file){res.writeHead(404);return res.end('Not found')}
 res.writeHead(200,{'Content-Type':file[1]+'; charset=utf-8'})
 res.end(readFileSync(new URL('./public/'+file[0],import.meta.url)))
}).listen(4173,'127.0.0.1',()=>console.log('http://127.0.0.1:4173'))
