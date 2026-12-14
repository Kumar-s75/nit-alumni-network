import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {mayDecide} from '../modules/referrals/policy.ts'
import {socialUrl} from '../modules/profiles/social.ts'
test('only participants can take their own actions on pending requests',()=>{
 const r={sender:'s',recipient:'a',status:'pending'} as const
 assert.ok(mayDecide('a',r,'accepted'))
 assert.ok(mayDecide('s',r,'withdrawn'))
 assert.ok(!mayDecide('s',r,'accepted'))
 assert.ok(!mayDecide('x',r,'declined'))
 assert.ok(!mayDecide('a',{...r,status:'accepted'},'declined'))
})
test('profile links are platform specific',()=>{
 assert.ok(socialUrl('linkedin','https://www.linkedin.com/in/example'))
 assert.equal(socialUrl('github','https://github.com.example.org/user'),null)
})
test('directory visibility, blocks and duplicate pending requests',()=>{
 const db=new DatabaseSync(':memory:')
 db.exec(readFileSync('db/migrations/001_initial.sql','utf8'))
 db.exec(`INSERT INTO members VALUES ('s','one',0),('a','two',0);
 INSERT INTO institutes VALUES ('i','Demo','City');
 INSERT INTO affiliations VALUES ('a','i','alumnus','CS',2021,'verified'),('s','i','student','EE',2028,'verified');
 INSERT INTO profiles VALUES ('a','Example','Company','Designer',0,1);`)
 const query=db.prepare(readFileSync('modules/directory/list.sql','utf8'))
 const list=(viewer='s',campus='i')=>query.all({'?1':viewer,'?2':campus,'?3':0}).length
 assert.equal(list(),0)
 db.exec('UPDATE profiles SET listed=1')
 assert.equal(list(),1)
 assert.equal(list('unknown'),0)
 assert.equal(list('s','other'),0)
 const insert=db.prepare("INSERT INTO requests(id,sender,recipient,job_url,note) VALUES (?,'s','a','https://example.org','Hello')")
 insert.run('1')
 assert.throws(()=>insert.run('2'),/UNIQUE/)
 db.exec("INSERT INTO blocks VALUES ('a','s')")
 assert.equal(list(),0)
 db.close()
})
