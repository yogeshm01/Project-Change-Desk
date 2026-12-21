import {it,expect} from 'vitest'
import {db} from '../lib/db'
import {upload,versions} from '../lib/documents'
import {readFileSync} from 'node:fs'
import {chromium} from 'playwright'
it.skipIf(!process.env.DESK_TEST)('isolated project workflow',async()=>{
const designer=await db.user.findUniqueOrThrow({where:{email:'designer@alpha.test'}})
const read=(n:number)=>readFileSync('fixtures/alpha-project-a-v'+n+'.txt','utf8')
await upload(designer,'A',new File([read(1)],'first.txt'))
const browser=await chromium.launch()
try{
const page=await browser.newPage()
await page.setContent('<p>'+read(2)+'</p>')
const pdf=await page.pdf()
await upload(designer,'A',new File([new Uint8Array(pdf)],'next.pdf'))
}finally{await browser.close()}
await db.$disconnect()
expect((await versions(designer,'A')).map(v=>v.number)).toEqual([2,1])
// review
},30000)
